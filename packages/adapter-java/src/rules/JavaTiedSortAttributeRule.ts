import type { Attribute, Entity } from "@corporate-code-generator/core";

/**
 * Decides which attribute of the generated page-order test has the same value in every record,
 * so that a sort on it leaves the order of the records to the identifier.
 *
 * It is the first attribute that no uniqueness rule covers. An entity without one has no such
 * test: `undefined`.
 */
export function selectTiedSortAttribute(entity: Entity): Attribute | undefined {
  return entity.attributes.find((attribute) =>
    attribute.identifier !== true
    && attribute.unique !== true
    && !(entity.uniqueGroups ?? []).some((group) => group.includes(attribute.name)));
}
