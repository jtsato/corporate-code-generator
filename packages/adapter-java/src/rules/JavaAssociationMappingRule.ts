export type JavaAssociationCardinality = "many-to-one" | "many-to-many";

/**
 * Hibernate association mapping decided by the generator, never by a template.
 * Every association is lazy and uncascaded; reads that need the target fetch it
 * per query (see JavaRelationshipFetchPlanRule). Only the owning side is mapped:
 * no inverse collection and no unidirectional one-to-many.
 */
export interface JavaAssociationMapping {
  readonly annotation: "ManyToOne" | "ManyToMany";
  readonly fetch: "LAZY";
  /** Present for single-valued associations only. */
  readonly optional?: boolean;
  /** Present for collection-valued associations only; a Set avoids bag semantics. */
  readonly collectionType?: "Set";
  /** Always empty: no CascadeType.REMOVE or ALL, deletion is a domain decision. */
  readonly cascade: readonly never[];
}

export function resolveJavaAssociationMapping(cardinality: JavaAssociationCardinality, required: boolean): JavaAssociationMapping {
  switch (cardinality) {
    case "many-to-one":
      return { annotation: "ManyToOne", fetch: "LAZY", optional: !required, cascade: [] };
    case "many-to-many":
      return { annotation: "ManyToMany", fetch: "LAZY", collectionType: "Set", cascade: [] };
    default:
      throw new Error(`Unsupported association cardinality '${String(cardinality)}'.`);
  }
}
