import type { ApplicationModel } from "../model/ApplicationModel.js";
import type {
  ApplicationModelDocument,
  AttributeDocument,
  EntityDocument,
} from "../model/document/ApplicationModelDocument.js";
import type { Attribute } from "../model/Attribute.js";
import type { Entity } from "../model/Entity.js";
import { validateRelationships } from "./RelationshipValidator.js";

export class ModelParser {
  public parse(
    document: ApplicationModelDocument,
  ): ApplicationModel {
    validateRelationships(document);
    const entities = document.entities.map((entity) => this.parseEntity(entity));
    const byName = new Map(entities.map((entity) => [entity.name, entity]));
    document.entities.forEach((entity, index) => {
      if (entity.relationships !== undefined) {
        Object.assign(entities[index]!, {
          relationships: entity.relationships.map((relationship) => ({
            name: relationship.name,
            target: byName.get(relationship.target)!,
            cardinality: "many-to-one" as const,
            required: relationship.required ?? false,
            onDelete: "restrict" as const,
          })),
        });
      }
    });
    return {
      schemaVersion: document.schemaVersion,
      name: document.application.name,
      ...(document.application.namespace !== undefined
        ? { namespace: document.application.namespace }
        : {}),
      entities,
    };
  }

  private parseEntity(document: EntityDocument): Entity {
    return {
      name: document.name,
      attributes: document.attributes.map((attribute) =>
        this.parseAttribute(attribute),
      ),
      uniqueGroups: document.uniqueGroups?.map((group) => [...group]) ?? [],
      audited: document.audited ?? false,
      ...(document.plural !== undefined ? { plural: document.plural } : {}),
    };
  }

  private parseAttribute(
    document: AttributeDocument,
  ): Attribute {
    return {
      name: document.name,
      type: document.type,
      required: document.required ?? false,
      identifier: document.identifier ?? false,
      unique: document.unique ?? false,
    };
  }
}
