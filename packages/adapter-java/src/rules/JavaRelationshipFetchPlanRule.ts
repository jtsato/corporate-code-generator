import { compareText } from "./compareText.js";

/** Spring Data read methods that materialise an entity for mapping to its domain object. */
export const JAVA_RELATIONSHIP_FETCH_READ_METHODS = ["findById", "findAll(Predicate)", "findAll(Predicate, Pageable)"] as const;

export interface JavaRelationshipFetchPlan {
  /** Association attributes loaded with `@EntityGraph` on every read method; empty means no override. */
  readonly entityGraphAttributePaths: readonly string[];
  readonly readMethods: readonly string[];
}

/**
 * A domain object holds its parent domain objects, so each read of an entity with
 * parents must fetch them in the same query; lazy loading stays the mapping default.
 */
export function planJavaRelationshipFetch(parentProperties: readonly string[]): JavaRelationshipFetchPlan {
  const paths = [...new Set(parentProperties)].sort(compareText);
  return { entityGraphAttributePaths: paths, readMethods: paths.length === 0 ? [] : JAVA_RELATIONSHIP_FETCH_READ_METHODS };
}
