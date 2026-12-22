import { collectionSegment, toKebabCase } from "../naming/RestNames.js";

/** The conflicts a relationship can raise: a parent that still has active children, and a child whose parent is deleted. */
export type RelationshipConflictKind = "has-children" | "deleted-parent";

/** A conflict between a child and its parent (ADR-135). */
export interface RelationshipConflict {
  readonly kind: RelationshipConflictKind;
  /** The key of the Java Golden Path: `customer.has-orders`, `order.billing-customer-deleted`. */
  readonly key: string;
  /** The English text, which the exception carries as its default message. */
  readonly message: string;
  readonly childTypeName: string;
  readonly parentTypeName: string;
}

/** `Customer has active orders.`: the deletion of a parent that still has active children of one type. */
export function hasChildrenConflict(
  parentTypeName: string,
  childTypeName: string,
  childFeatureName: string,
): RelationshipConflict {
  return {
    kind: "has-children",
    key: `${parentTypeName.toLowerCase()}.has-${collectionSegment(childFeatureName, childFeatureName)}`,
    message: `${parentTypeName} has active ${words(childFeatureName)}.`,
    childTypeName,
    parentTypeName,
  };
}

/** `Order cannot be restored because its billing customer is deleted.`: `segment` is the relationship in Pascal case. */
export function deletedParentConflict(
  childTypeName: string,
  segment: string,
  parentTypeName: string,
): RelationshipConflict {
  return {
    kind: "deleted-parent",
    key: `${childTypeName.toLowerCase()}.${toKebabCase(segment)}-deleted`,
    message: `${childTypeName} cannot be restored because its ${words(segment)} is deleted.`,
    childTypeName,
    parentTypeName,
  };
}

/** What a relationship check is ordered by: the table it reads and the foreign key it follows. */
export interface RelationshipCheckOrder {
  readonly table: string;
  readonly foreignKey: string;
}

/** The order of the checks, that of the Java Golden Path: by table, then by foreign key. The first failure is reported. */
export function compareChecks(left: RelationshipCheckOrder, right: RelationshipCheckOrder): number {
  return compareOrdinal(left.table, right.table) || compareOrdinal(left.foreignKey, right.foreignKey);
}

function compareOrdinal(left: string, right: string): number {
  if (left < right) return -1;

  return left > right ? 1 : 0;
}

function words(typeName: string): string {
  return toKebabCase(typeName).replaceAll("-", " ");
}
