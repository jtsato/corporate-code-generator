import type { ApplicationModel, Entity } from "@corporate-code-generator/core";

import { isValidCSharpName, toCSharpName, toFeatureName } from "../naming/CSharpNames.js";
import { EF_CORE_NAMESPACE, EF_CORE_TYPE_NAMES } from "../naming/EfCoreTypeNames.js";
import {
  entityTypeNames,
  generatedTypeNames,
  relationshipGeneratedTypeNames,
  type GeneratedTypeName,
} from "../naming/GeneratedTypeNames.js";
import { planRelationshipNames, type RelationshipNames } from "../naming/RelationshipNames.js";
import {
  RELATIONSHIP_IMPORTED_TYPE_LOCATIONS,
  RELATIONSHIP_REFERENCED_TYPE_LOCATIONS,
} from "../naming/ReservedNames.js";
import {
  getByIdEndpointName,
  getDeletedByIdEndpointName,
  getDeletedPageEndpointName,
  getPageEndpointName,
} from "../naming/RestNames.js";
import { providedName } from "../rules/CrudRules.js";
import type { DotNetModelValidationIssue } from "./DotNetModelValidationError.js";
import type { ImportedNamespaceGroup } from "./DotNetModelValidator.js";

/** What the validator already knows when it reaches the relationships. */
export interface RelationshipValidationContext {
  /** Absent when the root namespace is absent or invalid. */
  readonly rootSegments: readonly string[] | undefined;
  readonly importedNamespaceGroups: readonly ImportedNamespaceGroup[];
  readonly typeNames: ReadonlyMap<string, readonly string[]>;
}

/**
 * Rejects the relationships whose planned names cannot be generated (ADR-134).
 * Core has already rejected unknown targets, self-references and cycles.
 */
export function relationshipIssues(
  application: ApplicationModel,
  context: RelationshipValidationContext,
): readonly DotNetModelValidationIssue[] {
  const planned = planRelationshipNames(application);

  return [
    ...invalidNameIssues(application),
    ...propertyIssues(application, planned),
    ...operationIssues(application, planned),
    ...generatedTypeIssues(application, planned, context),
    ...(hasRelationships(application)
      ? [...segmentIssues(application, context.rootSegments), ...entityTypeNameIssues(application)]
      : []),
  ];
}

/** Some names are free unless relationships make the generated code refer to a type spelled the same. */
function hasRelationships(application: ApplicationModel): boolean {
  return application.entities.some((entity) => (entity.relationships ?? []).length > 0);
}

function pathOf(entityIndex: number, relationshipIndex: number): string {
  return `entities[${entityIndex}].relationships[${relationshipIndex}].name`;
}

function entityOf(application: ApplicationModel, names: RelationshipNames): Entity {
  return application.entities[names.entityIndex] as Entity;
}

function invalidNameIssues(application: ApplicationModel): readonly DotNetModelValidationIssue[] {
  return application.entities.flatMap((entity, entityIndex) =>
    (entity.relationships ?? []).flatMap((relationship, relationshipIndex) =>
      isValidCSharpName(relationship.name) ? [] : [{
        code: "DOTNET011",
        message:
          `Relationship '${relationship.name}' of entity '${entity.name}' is not a valid C# property name; it must start with an ASCII letter and contain only ASCII letters, digits and underscores.`,
        path: pathOf(entityIndex, relationshipIndex),
      }]));
}

/** The foreign key and its presence flag against the entity's record, its attributes and its earlier relationships. */
function propertyIssues(
  application: ApplicationModel,
  planned: readonly RelationshipNames[],
): readonly DotNetModelValidationIssue[] {
  const issues: DotNetModelValidationIssue[] = [];

  application.entities.forEach((entity, entityIndex) => {
    /** The members already declared, by property name, with the text that names their origin. */
    const members = new Map<string, string>(entity.attributes
      .filter((attribute) => isValidCSharpName(attribute.name))
      .map((attribute): [string, string] => [toCSharpName(attribute.name), `attribute '${attribute.name}'`]));

    for (const names of planned.filter((candidate) => candidate.entityIndex === entityIndex)) {
      const { name, property, column } = names;
      const path = pathOf(entityIndex, names.relationshipIndex);

      if (property === toCSharpName(entity.name)) {
        issues.push({
          code: "DOTNET012",
          message:
            `Relationship '${name}' of entity '${entity.name}' becomes property '${property}', which is the record's own type name; C# does not allow a member named like its enclosing type.`,
          path,
        });
      }

      for (const generated of [property, providedName(property)]) {
        const origin = members.get(generated);

        if (origin !== undefined) {
          issues.push({
            code: "DOTNET014",
            message:
              `Relationship '${name}' of entity '${entity.name}' generates property '${generated}', which ${origin} already generates.`,
            path,
          });
        }
      }

      const sameColumn = [...members].find(([member]) =>
        member !== property && member.toLowerCase() === column.toLowerCase());

      if (sameColumn !== undefined) {
        issues.push({
          code: "DOTNET023",
          message:
            `Relationship '${name}' of entity '${entity.name}' derives column '${column}', which differs only in letter case from column '${sameColumn[0]}' of ${sameColumn[1]}; SQLite and the JSON contract treat both as one name.`,
          path,
        });
      }

      members.set(property, `relationship '${name}'`);
    }
  });

  return issues;
}

/** The read operations of an entity, the only ones a sub-resource operation (`Get...`) can be spelled like. */
function readOperationNames(typeName: string): readonly string[] {
  return [
    getByIdEndpointName(typeName),
    getPageEndpointName(typeName),
    getDeletedByIdEndpointName(typeName),
    getDeletedPageEndpointName(typeName),
  ];
}

/**
 * ASP.NET Core rejects two endpoints of one name, and the use case types share
 * the operation's name, so the registrations could not tell them apart either.
 */
function operationIssues(
  application: ApplicationModel,
  planned: readonly RelationshipNames[],
): readonly DotNetModelValidationIssue[] {
  const operations = new Map<string, string>(application.entities
    .filter((entity) => isValidCSharpName(entity.name))
    .flatMap((entity) => readOperationNames(toCSharpName(entity.name))
      .map((operation): [string, string] => [operation, `entity '${entity.name}'`])));
  const issues: DotNetModelValidationIssue[] = [];

  for (const names of planned) {
    const { name } = names;
    const entity = entityOf(application, names);
    const origin = operations.get(names.operationName);

    if (origin === undefined) {
      operations.set(names.operationName, `relationship '${name}' of entity '${entity.name}'`);
    } else {
      issues.push({
        code: "DOTNET023",
        message:
          `Relationship '${name}' of entity '${entity.name}' derives operation '${names.operationName}', which ${origin} already derives.`,
        path: pathOf(names.entityIndex, names.relationshipIndex),
      });
    }
  }

  return issues;
}

/** The sub-resource types, under the same rules as the types of an entity (DOTNET019 and DOTNET020). */
function generatedTypeIssues(
  application: ApplicationModel,
  planned: readonly RelationshipNames[],
  { rootSegments, importedNamespaceGroups, typeNames }: RelationshipValidationContext,
): readonly DotNetModelValidationIssue[] {
  return planned.flatMap((names) => {
    const entity = entityOf(application, names);
    const subject = `Relationship '${names.name}' of entity '${entity.name}'`;
    const path = pathOf(names.entityIndex, names.relationshipIndex);
    const generated = relationshipGeneratedTypeNames(toFeatureName(entity.name, entity.plural), names.types);
    const ambiguous = importedNamespaceGroups.flatMap((group) =>
      (group.relationshipReferenced?.(names.types) ?? []).flatMap((type) => {
        const namespace = group.namespaces.find((candidate) => typeNames.get(type)?.includes(candidate) === true);

        return namespace === undefined ? [] : [{
          code: "DOTNET020",
          message:
            `${subject} generates the type '${type}', which the generated ${group.label} refer to by its simple name while importing '${namespace}', which also declares '${type}'; the reference would be ambiguous.`,
          path,
        }];
      }));

    return [
      ...generated.filter(({ name }) => rootSegments?.includes(name) === true).map(({ name, location }) => ({
        code: "DOTNET019",
        message:
          `${subject} generates the type '${location}.${name}', whose name is also a segment of the root namespace; generated code that refers to '${name}' by its simple name would resolve to the namespace.`,
        path,
      })),
      ...ambiguous,
    ];
  });
}

/**
 * The types the providers and the provider tests of a relationship import from
 * another entity, next to the record of their own.
 */
function importedTypes(entity: Entity): readonly GeneratedTypeName[] {
  const typeName = toCSharpName(entity.name);
  const { repository, persistenceEntity } = entityTypeNames(typeName);

  return generatedTypeNames(typeName).filter(({ name }) => name === repository || name === persistenceEntity);
}

/** A root namespace segment or a feature spelled like a type the code of a relationship refers to (DOTNET017). */
function segmentIssues(
  application: ApplicationModel,
  rootSegments: readonly string[] = [],
): readonly DotNetModelValidationIssue[] {
  const segments = [
    ...rootSegments.map((segment) => ({
      segment,
      origin: `the root namespace '${rootSegments.join(".")}'`,
      path: "application.namespace",
    })),
    // A name or plural that is not a C# name has its own code and no feature.
    ...application.entities.flatMap((entity, index) =>
      isValidCSharpName(entity.name) && isValidCSharpName(entity.plural ?? entity.name)
        ? [{
          segment: toFeatureName(entity.name, entity.plural),
          origin: `entity '${entity.name}'`,
          path: `entities[${index}].name`,
        }]
        : []),
  ];

  return segments.flatMap(({ segment, origin, path }) => {
    const location = RELATIONSHIP_REFERENCED_TYPE_LOCATIONS.get(segment);

    return location === undefined ? [] : [{
      code: "DOTNET017",
      message:
        `Namespace segment '${segment}' of ${origin} is also the type '${location}.${segment}'. This model has relationships, and their generated code or tests refer to that type by its simple name; inside that namespace '${segment}' would resolve to the namespace.`,
      path,
    }];
  });
}

/**
 * An entity named like a type the providers and tests of a relationship import:
 * a generated one (DOTNET015) or one of EF Core (DOTNET020).
 */
function entityTypeNameIssues(application: ApplicationModel): readonly DotNetModelValidationIssue[] {
  const imported = new Map<string, GeneratedTypeName>([
    ...[...RELATIONSHIP_IMPORTED_TYPE_LOCATIONS].map(([name, location]) => ({ name, location })),
    ...application.entities.filter(({ name }) => isValidCSharpName(name)).flatMap(importedTypes),
  ].map((type) => [type.name, type]));

  return application.entities.flatMap((entity, entityIndex) => {
    if (!isValidCSharpName(entity.name)) return [];

    const typeName = toCSharpName(entity.name);
    const path = `entities[${entityIndex}].name`;
    const generated = imported.get(typeName);

    if (generated !== undefined) {
      return [{
        code: "DOTNET015",
        message:
          `Entity '${entity.name}' has the C# type name '${typeName}', which is also the generated type '${generated.location}.${typeName}'. This model has relationships, and their generated code or tests refer to both; they could not compile.`,
        path,
      }];
    }

    return EF_CORE_TYPE_NAMES.has(typeName) ? [{
      code: "DOTNET020",
      message:
        `Entity '${entity.name}' has the C# type name '${typeName}', which '${EF_CORE_NAMESPACE}' also declares. This model has relationships, and their generated tests refer to '${typeName}' by its simple name while importing that namespace; the reference would be ambiguous.`,
      path,
    }] : [];
  });
}
