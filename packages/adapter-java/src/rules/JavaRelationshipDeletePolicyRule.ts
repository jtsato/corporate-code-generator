import { compareText } from "./compareText.js";

export interface JavaInboundRelationship {
  readonly childEntityName: string;
  readonly childTable: string;
  readonly property: string;
  readonly targetEntityName: string;
}

export interface JavaDeleteGuard<T extends JavaInboundRelationship> {
  readonly relationship: T;
}

/**
 * `restrict` is the only delete policy: deleting a parent is rejected while any
 * active child references it. Every inbound relationship is guarded, ordered by
 * child table then property so the generated checks are deterministic.
 */
export function planJavaDeleteGuards<T extends JavaInboundRelationship>(targetEntityName: string, relationships: readonly T[]): readonly JavaDeleteGuard<T>[] {
  return relationships
    .filter((relationship) => relationship.targetEntityName === targetEntityName)
    .sort((left, right) => compareText(left.childTable, right.childTable) || compareText(left.property, right.property))
    .map((relationship) => ({ relationship }));
}
