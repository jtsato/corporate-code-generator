import type { Attribute } from "./Attribute.js";

export interface Entity {
  readonly name: string;
  readonly attributes: readonly Attribute[];
  readonly uniqueGroups?: readonly (readonly string[])[];
  readonly audited?: boolean;
  readonly plural?: string;
  readonly relationships?: readonly Relationship[];
}

export interface Relationship {
  readonly name: string;
  readonly target: Entity;
  readonly cardinality: "many-to-one";
  readonly required: boolean;
  readonly onDelete: "restrict";
}
