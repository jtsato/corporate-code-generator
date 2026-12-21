import type { Attribute, Entity } from "@corporate-code-generator/core";

/**
 * Decides which attributes of the generated filter and paging test fixtures take a
 * different value in every row.
 *
 * The driver attribute always varies, because the filter scenarios select rows by it.
 * Every other attribute repeats one value, which violates a database uniqueness constraint
 * on the second row. A single `unique` attribute therefore varies as well, and a composite
 * group varies through its first member unless one of its members already varies (the
 * tuple is distinct as soon as one member is).
 */
export function selectVaryingFixtureAttributes(entity: Entity, driver: Attribute): ReadonlySet<Attribute> {
  const varying = new Set<Attribute>([driver]);
  for (const attribute of entity.attributes) {
    if (attribute.unique === true) varying.add(attribute);
  }
  for (const group of entity.uniqueGroups ?? []) {
    const members = group
      .map((name) => entity.attributes.find((attribute) => attribute.name === name))
      .filter((attribute): attribute is Attribute => attribute !== undefined);
    const first = members[0];
    if (first !== undefined && !members.some((member) => varying.has(member))) varying.add(first);
  }
  return varying;
}
