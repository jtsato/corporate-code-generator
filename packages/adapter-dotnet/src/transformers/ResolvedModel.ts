import type { Attribute, Entity } from "@corporate-code-generator/core";

import type { RelationshipNames } from "../naming/RelationshipNames.js";

/** An attribute with the facts every derived value needs, computed once. */
export interface ResolvedAttribute {
  readonly attribute: Attribute;
  readonly propertyName: string;
  /** How a required-value message names it: the property of an attribute, the JSON name of a foreign key. */
  readonly messageName: string;
  /** The identifier is always required, whatever its own flag says. */
  readonly required: boolean;
  readonly baseType: string;
  readonly valueType: boolean;
  readonly sampleValue: string;
  /** The sample's text in a JSON body. */
  readonly jsonValue: string;
  /** The second sample's text in a JSON body. */
  readonly secondJsonValue: string;
  /** The second sample's C# literal. */
  readonly secondSampleValue: string;
  /** The sample's text in a path or a query. */
  readonly routeText: string;
  /** The second sample's text in a path or a query. */
  readonly secondRouteText: string;
  /** The third sample: the parent a relationship test stores, deletes and restores on its own. */
  readonly thirdSampleValue: string;
  readonly thirdJsonValue: string;
  readonly thirdRouteText: string;
}

/** A relationship of an entity: its planned names, its foreign key as a member, and the entity it points to. */
export interface ResolvedRelationship {
  readonly names: RelationshipNames;
  readonly foreignKey: ResolvedAttribute;
  /** Whether the first sample of the foreign key is the second sample of the target. */
  readonly pointsToSecondSample: boolean;
  readonly target: ResolvedEntity;
}

/** An entity with what the models of other entities need of it, computed once. */
export interface ResolvedEntity {
  readonly entity: Entity;
  readonly typeName: string;
  readonly featureName: string;
  readonly identifier: ResolvedAttribute;
  /** The declared attributes: all a tombstone, a filter and a sort expose. */
  readonly attributes: readonly ResolvedAttribute[];
  /** The attributes and then the foreign keys: what the record, its commands and its contract carry. */
  readonly members: readonly ResolvedAttribute[];
  readonly relationships: readonly ResolvedRelationship[];
}
