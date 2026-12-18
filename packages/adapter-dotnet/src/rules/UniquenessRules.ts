import type { PrimitiveType } from "@corporate-code-generator/core";

/**
 * The uniqueness decisions of the generated in-memory repository (ADR-114).
 * An attribute marked `unique` and every `uniqueGroups` tuple are checked on
 * create, replace and partial update against every OTHER stored entity; the
 * identifier is checked on create. A member that is absent (null) never
 * conflicts: an attribute is checked only when the candidate value is present,
 * and a group only when every one of its members is present, as the Java and
 * NestJS Golden Paths do.
 */

/** A member of a check: the model attribute name, the generated property and whether the value can be absent. */
export interface UniqueMember {
  readonly attribute: string;
  readonly property: string;
  readonly required: boolean;
}

/** One uniqueness check: a unique attribute (one member) or a composite group (two or more). */
export interface UniqueCheck {
  readonly members: readonly UniqueMember[];
}

/**
 * Whether two values of this type can be compared for equality with `==`.
 * Every primitive type can (text ordinally and case-sensitively, numbers by
 * value, dates by day or instant); the switch is exhaustive so a new
 * primitive type must decide.
 */
export function isUniqueComparable(type: PrimitiveType): boolean {
  switch (type) {
    case "string":
    case "boolean":
    case "int32":
    case "int64":
    case "decimal":
    case "uuid":
    case "date":
    case "datetime":
      return true;
  }
}

/**
 * The C# condition that holds when another entity carries the candidate's
 * values for every member. A member that can be absent adds a presence guard
 * on the candidate, so two absent values never conflict; a required member
 * adds none (a guard on a non-nullable value type would be dead code).
 */
export function conflictCondition(members: readonly UniqueMember[], collection = "others"): string {
  const guards = members.filter((member) => !member.required).map((member) => `candidate.${member.property} is not null`);
  const equality = members.map((member) => `other.${member.property} == candidate.${member.property}`).join(" && ");

  return [...guards, `${collection}.Any(other => ${equality})`].join(" && ");
}

/** The async EF Core form of a uniqueness condition. */
export function conflictQueryCondition(members: readonly UniqueMember[]): string {
  const guards = members.filter((member) => !member.required).map((member) => `candidate.${member.property} is not null`);
  const equality = members.map((member) => `other.${member.property} == candidate.${member.property}`).join(" && ");

  return [...guards, `await others.AnyAsync(other => ${equality}, cancellationToken)`].join(" && ");
}

/** The C# arguments of the report of a check: the model attribute names as string literals. */
export function fieldsLiteral(fields: readonly string[]): string {
  return fields.map((field) => `"${field}"`).join(", ");
}

/**
 * The fields a conflict reports, in the order the generated repository
 * reports them: the identifier, then every check in declaration order with
 * its members in declared order, each field once. `matching` holds the
 * attributes whose candidate value is present and equal to another stored
 * entity's. Used to derive the expected fields of the generated tests.
 */
export function reportedFields(
  identifier: string,
  checks: readonly UniqueCheck[],
  matching: ReadonlySet<string>,
): readonly string[] {
  const fields: string[] = [];
  const add = (field: string): void => {
    if (!fields.includes(field)) fields.push(field);
  };

  if (matching.has(identifier)) add(identifier);

  for (const check of checks) {
    if (check.members.every((member) => matching.has(member.attribute))) {
      check.members.forEach((member) => add(member.attribute));
    }
  }

  return fields;
}
