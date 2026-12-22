import type { ApplicationModel, Entity, PrimitiveType } from "@corporate-code-generator/core";

import { isValidCSharpName, toCSharpName, toFeatureName } from "./CSharpNames.js";
import { relationshipTypeNames, type RelationshipTypeNames } from "./GeneratedTypeNames.js";
import {
  collectionPath,
  getPageByRelationshipEndpointName,
  relationshipCollectionPath,
  toKebabCase,
} from "./RestNames.js";

/** Every name one many-to-one relationship contributes to the generated project (ADR-134). */
export interface RelationshipNames {
  readonly entityIndex: number;
  readonly relationshipIndex: number;
  /** The relationship name as the model spells it. */
  readonly name: string;
  /** The foreign key property of the entity, its commands and its persistence record: `CustomerId`. */
  readonly property: string;
  /** The foreign key in a JSON body, equal to the Java contract: `customerId`. */
  readonly jsonName: string;
  /** The foreign key column: the property name, like every other column of this Golden Path. */
  readonly column: string;
  /** The read-only collection of the children of one parent: `/customers/{id}/orders`. */
  readonly route: string;
  /** The operation name of that route: `GetOrderPageByCustomer`. */
  readonly operationName: string;
  readonly types: RelationshipTypeNames;
  /** The target entity as the model spells it. */
  readonly targetName: string;
  readonly targetTypeName: string;
  readonly identifierType: PrimitiveType;
  readonly required: boolean;
}

/** `ship_to` -> `ShipTo`: the words of a relationship name joined in Pascal case, as the Java Golden Path joins them. */
export function toRelationshipTypeSegment(name: string): string {
  return toCSharpName(name).split("_").map(toWord).join("");
}

// A word after an underscore may start with a digit, which toCSharpName rejects.
function toWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function hasValidNames(entity: Entity): boolean {
  return isValidCSharpName(entity.name) && (entity.plural === undefined || isValidCSharpName(entity.plural));
}

/**
 * Plans the names of every relationship once, so that no producer derives them
 * on its own. A relationship is left out when a name it depends on is invalid or
 * its target has no single identifier: the validator reports each of those cases
 * where it occurs.
 */
export function planRelationshipNames(application: ApplicationModel): readonly RelationshipNames[] {
  return application.entities.flatMap((entity, entityIndex) => {
    const relationships = entity.relationships ?? [];

    if (!hasValidNames(entity)) return [];

    const typeName = toCSharpName(entity.name);
    const childPath = collectionPath(typeName, toFeatureName(entity.name, entity.plural));

    return relationships.flatMap((relationship, relationshipIndex) => {
      const { target } = relationship;
      const identifiers = target.attributes.filter((attribute) => attribute.identifier);
      const identifier = identifiers[0];

      if (!isValidCSharpName(relationship.name) || !hasValidNames(target)) return [];
      if (identifier === undefined || identifiers.length > 1) return [];

      const segment = toRelationshipTypeSegment(relationship.name);
      const property = `${segment}Id`;
      const targetTypeName = toCSharpName(target.name);
      const parentPath = collectionPath(targetTypeName, toFeatureName(target.name, target.plural));
      const siblings = relationships.filter((other) => other.target.name === target.name);

      return [{
        entityIndex,
        relationshipIndex,
        name: relationship.name,
        property,
        jsonName: property.charAt(0).toLowerCase() + property.slice(1),
        column: property,
        route: relationshipCollectionPath(parentPath, childPath, siblings.length > 1 ? toKebabCase(segment) : undefined),
        operationName: getPageByRelationshipEndpointName(typeName, segment),
        types: relationshipTypeNames(typeName, segment),
        targetName: target.name,
        targetTypeName,
        identifierType: identifier.type,
        required: relationship.required,
      }];
    });
  });
}
