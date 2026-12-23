import { toTableName } from "../naming/DatabaseNames.js";

/** An entity as the lock order sees it: its table and the entities it points to. */
export interface LockedEntity {
  readonly featureName: string;
  readonly relationships: readonly { readonly target: LockedEntity }[];
}

/**
 * The one order in which every transaction of an application locks its tables: a
 * child before its parents and, among the tables that are free to come next, the
 * first by name. It must be one list for the whole application: comparing tables
 * two by two, by relationship and then by name, is not transitive.
 */
export function lockOrder<TEntity extends LockedEntity>(entities: readonly TEntity[]): readonly TEntity[] {
  const remaining = [...entities].sort((left, right) => (toTableName(left.featureName) < toTableName(right.featureName) ? -1 : 1));
  const ordered: TEntity[] = [];

  while (remaining.length > 0) {
    const next = remaining.findIndex((candidate) =>
      !remaining.some((other) => other.relationships.some(({ target }) => target === candidate)));

    // Core rejects a cycle (MODEL014 and MODEL015).
    if (next < 0) throw new Error("The relationships form a cycle, so their tables have no lock order.");

    ordered.push(...remaining.splice(next, 1));
  }

  return ordered;
}
