import { compareText } from "./compareText.js";

export interface JavaLockableRelationship {
  readonly property: string;
  readonly targetTable: string;
}

export interface JavaRelationshipLockGroup<T extends JavaLockableRelationship> {
  readonly targetTable: string;
  readonly relationships: readonly T[];
  /**
   * `single`: one relationship to the table, lock one row by id.
   * `ordered-batch`: several relationships to the same table (for example billing and
   * shipping customer); equal ids are deduplicated and the rows are locked by one
   * query ordered by identifier, so concurrent transactions lock them in the same order.
   */
  readonly strategy: "single" | "ordered-batch";
}

/**
 * Deterministic parent lock order: groups are ordered by target table across
 * distinct tables, relationships by property inside a group. Together with the
 * runtime identifier order inside a batch this is a total order over rows.
 */
export function planJavaRelationshipLockOrder<T extends JavaLockableRelationship>(relationships: readonly T[]): readonly JavaRelationshipLockGroup<T>[] {
  const byTable = new Map<string, T[]>();
  for (const relationship of relationships) {
    byTable.set(relationship.targetTable, [...(byTable.get(relationship.targetTable) ?? []), relationship]);
  }
  return [...byTable.keys()].sort(compareText).map((targetTable) => {
    const grouped = [...byTable.get(targetTable)!].sort((left, right) => compareText(left.property, right.property));
    return { targetTable, relationships: grouped, strategy: grouped.length > 1 ? "ordered-batch" : "single" } as const;
  });
}
