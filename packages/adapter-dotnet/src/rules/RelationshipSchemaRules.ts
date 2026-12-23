/** A foreign key as the database stores it. */
export interface ForeignKeyColumn {
  readonly table: string;
  readonly tableKey: string;
  readonly column: string;
  /** The C# type of the identifier it points to. */
  readonly type: string;
  readonly required: boolean;
  readonly parentTable: string;
  readonly parentKey: string;
}

/** The PostgreSQL type EF Core gives each C# type an identifier can have. */
const COLUMN_TYPES: ReadonlyMap<string, string> = new Map([
  ["Guid", "uuid"],
  ["string", "text"],
  ["int", "integer"],
  ["long", "bigint"],
  ["decimal", "numeric"],
  ["bool", "boolean"],
  ["DateOnly", "date"],
  ["DateTimeOffset", "timestamp with time zone"],
]);

/**
 * The SQL that brings an existing PostgreSQL table to the schema a new database
 * gets, for the README: no migration is generated (ADR-120). The constraint is
 * added unchecked and validated afterwards, which does not block writes.
 */
export function foreignKeySteps(key: ForeignKeyColumn): readonly string[] {
  const type = COLUMN_TYPES.get(key.type);
  if (type === undefined) throw new Error(`The C# type '${key.type}' has no PostgreSQL column type.`);

  const constraint = `FK_${key.table}_${key.parentTable}_${key.column}`;
  const table = `ALTER TABLE "${key.table}"`;

  return [
    `-- ${key.table}.${key.column} -> ${key.parentTable}`,
    `${table} ADD COLUMN IF NOT EXISTS "${key.column}" ${type};`,
    `-- Fill "${key.column}" for the existing rows${key.required ? "" : " that have one"}.`,
    "-- Rows without their parent. Correct them until the query returns nothing.",
    `SELECT child."${key.tableKey}" FROM "${key.table}" AS child`,
    `  WHERE child."${key.column}" IS NOT NULL`,
    `  AND NOT EXISTS (SELECT 1 FROM "${key.parentTable}" AS parent WHERE parent."${key.parentKey}" = child."${key.column}");`,
    "-- Active rows of a deleted parent, which no constraint finds. Correct them too.",
    `SELECT child."${key.tableKey}" FROM "${key.table}" AS child`,
    `  JOIN "${key.parentTable}" AS parent ON parent."${key.parentKey}" = child."${key.column}"`,
    "  WHERE child.\"DeletedAt\" IS NULL AND parent.\"DeletedAt\" IS NOT NULL;",
    ...(key.required ? [`${table} ALTER COLUMN "${key.column}" SET NOT NULL;`] : []),
    `CREATE INDEX CONCURRENTLY IF NOT EXISTS "IX_${key.table}_${key.column}" ON "${key.table}" ("${key.column}");`,
    `${table} ADD CONSTRAINT "${constraint}" FOREIGN KEY ("${key.column}")`,
    `  REFERENCES "${key.parentTable}" ("${key.parentKey}") ON DELETE RESTRICT NOT VALID;`,
    `${table} VALIDATE CONSTRAINT "${constraint}";`,
  ];
}
