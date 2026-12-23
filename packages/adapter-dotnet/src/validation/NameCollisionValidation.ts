import type { ApplicationModel, Entity } from "@corporate-code-generator/core";

import { isValidCSharpName, toCSharpName, toFeatureName } from "../naming/CSharpNames.js";
import {
  entityTypeNames,
  generatedTypeNames,
  relationshipGeneratedTypeNames,
  type GeneratedTypeName,
} from "../naming/GeneratedTypeNames.js";
import { planRelationshipNames, type RelationshipNames } from "../naming/RelationshipNames.js";
import {
  EF_CORE_FEATURE_SEGMENTS,
  EF_CORE_ROOT_SEGMENT_LOCATIONS,
  ENTITY_AMBIGUOUS_FRAMEWORK_TYPES,
  ENTITY_SHADOWING_NAMESPACES,
  ENTITY_SHADOWING_TEST_TYPES,
  RECORD_DECLARED_MEMBER_NAMES,
  type ReservedName,
} from "../naming/ReservedNames.js";
import {
  getByIdEndpointName,
  getDeletedByIdEndpointName,
  getDeletedPageEndpointName,
  getPageEndpointName,
} from "../naming/RestNames.js";
import { providedName } from "../rules/CrudRules.js";
import type { DotNetModelValidationIssue } from "./DotNetModelValidationError.js";

/** An entity whose name is a C# name; the validator reports the others. */
interface NamedEntity {
  readonly entity: Entity;
  readonly index: number;
  readonly typeName: string;
}

interface Segment {
  readonly segment: string;
  readonly origin: string;
  readonly path: string;
  /** What the user changes to resolve the conflict. */
  readonly remedy: string;
}

const AUDITED_MEMBERS: ReadonlySet<string> = new Set(["CreatedAt", "UpdatedAt"]);
/** The clock port and the clock the generated tests declare. */
const CLOCK_TYPES: ReadonlySet<string> = new Set(["IClock", "FixedClock"]);

/** The namespaces the code and the tests of a relationship import from either end, next to the records. */
const CORE_IMPORTS = /^Core\.Domains\.\w+\.(?:Models|Queries|UseCases)$/;
/** The guard and race tests of a relationship import the providers of the parent. */
const PARENT_IMPORTS = /\.Providers$/;
/** Declared inside the use case and endpoint tests of a relationship, which refer to the records of its ends. */
const PARENT_TEST_DOUBLES: ReadonlySet<string> = new Set(["FakeUseCases"]);
const CHILD_TEST_DOUBLES: ReadonlySet<string> = new Set(["FakeUseCase", "FakeUseCases"]);

const EF_CORE_ONLY =
  " Only 'persistence=efcore' has this conflict, but the name is rejected for both options so that the model stays valid when the option changes.";

/**
 * Rejects the remaining names that the generated project could not compile
 * (ADR-136). Each message ends with the value to change.
 */
export function nameCollisionIssues(
  application: ApplicationModel,
  rootSegments: readonly string[] | undefined,
): readonly DotNetModelValidationIssue[] {
  const entities = application.entities.flatMap((entity, index): readonly NamedEntity[] =>
    isValidCSharpName(entity.name)
      ? [{ entity, index, typeName: toCSharpName(entity.name) }]
      : []);
  const planned = planRelationshipNames(application);
  const features = entities.flatMap(featureSegment);

  return [
    ...rootSegmentIssues(application, rootSegments),
    ...featureSegmentIssues(application, features),
    ...generatedFeatureIssues(entities, planned, features),
    ...entities.flatMap(entityNameIssues),
    ...relatedEntityIssues(entities, planned),
    ...operationIssues(entities),
    ...entities.flatMap(attributeIssues),
  ];
}

/** The feature a `plural` names. A derived plural ends in `s` or is an irregular noun, and no reserved name does or is. */
function featureSegment({ entity, index }: NamedEntity): readonly Segment[] {
  const { name, plural } = entity;

  return plural === undefined || !isValidCSharpName(plural) ? [] : [{
    segment: toCSharpName(plural),
    origin: `entity '${name}'`,
    path: `entities[${index}].plural`,
    remedy: `Change the 'plural' of entity '${name}'.`,
  }];
}

/** The types whose use depends on what the model declares, for a root segment and for a feature. */
function referencedTypes(application: ApplicationModel): { readonly root: Map<string, string>; readonly feature: Map<string, string> } {
  const { entities } = application;
  const serialization = "System.Text.Json.Serialization";
  const shared: [string, string][] = [["JsonPropertyNameAttribute", serialization]];

  // Only the audited use cases take the clock.
  if (entities.some(({ audited }) => audited === true)) shared.push(["IClock", "Core.Commons.Time"]);

  // The PATCH request ignores the presence flag of each value it can change.
  if (entities.some(({ attributes, relationships = [] }) => attributes.length + relationships.length > 1)) {
    shared.push(["JsonIgnoreAttribute", serialization]);
  }

  const converter: [string, string] = ["JsonConverterAttribute", serialization];
  const converted = entities.some(({ attributes }) => attributes.some(({ type }) => type === "datetime"));

  // The shared web API tests use the converter; a feature uses it only for a date and time.
  return { root: new Map([...shared, converter]), feature: new Map(converted ? [...shared, converter] : shared) };
}

/** DOTNET017: a segment spelled like a type that the code inside that namespace refers to by its simple name. */
function segmentIssue(
  { segment, origin, path, remedy }: Segment,
  location: string,
  efCoreOnly: boolean,
): DotNetModelValidationIssue {
  return {
    code: "DOTNET017",
    message:
      `Namespace segment '${segment}' of ${origin} is also the type '${location}.${segment}' that generated code refers to by its simple name; inside that namespace '${segment}' would resolve to the namespace.${efCoreOnly ? EF_CORE_ONLY : ""} ${remedy}`,
    path,
  };
}

function rootSegmentIssues(
  application: ApplicationModel,
  rootSegments: readonly string[] = [],
): readonly DotNetModelValidationIssue[] {
  const types = referencedTypes(application).root;

  return rootSegments.flatMap((segment) => {
    const place: Segment = {
      segment,
      origin: `the root namespace '${rootSegments.join(".")}'`,
      path: "application.namespace",
      remedy: "Change 'application.namespace'.",
    };
    const location = types.get(segment);
    const efCoreLocation = EF_CORE_ROOT_SEGMENT_LOCATIONS.get(segment);

    if (location !== undefined) return [segmentIssue(place, location, false)];

    return efCoreLocation === undefined ? [] : [segmentIssue(place, efCoreLocation, true)];
  });
}

function featureSegmentIssues(
  application: ApplicationModel,
  features: readonly Segment[],
): readonly DotNetModelValidationIssue[] {
  const types = referencedTypes(application).feature;

  return features.flatMap((feature) => {
    const location = types.get(feature.segment);

    if (location !== undefined) return [segmentIssue(feature, location, false)];
    if (!EF_CORE_FEATURE_SEGMENTS.has(feature.segment)) return [];

    return [segmentIssue(feature, EF_CORE_ROOT_SEGMENT_LOCATIONS.get(feature.segment) as string, true)];
  });
}

function relationshipTypes(entity: Entity, names: RelationshipNames): readonly GeneratedTypeName[] {
  return relationshipGeneratedTypeNames(toFeatureName(entity.name, entity.plural), names.types);
}

/**
 * DOTNET019: a feature spelled like a type any entity or relationship generates.
 * The endpoints class is the exception: no generated code of a feature refers to it.
 */
function generatedFeatureIssues(
  entities: readonly NamedEntity[],
  planned: readonly RelationshipNames[],
  features: readonly Segment[],
): readonly DotNetModelValidationIssue[] {
  const owners = new Map<string, { readonly entity: Entity; readonly location: string }>();

  for (const { entity, index, typeName } of entities) {
    const { endpoints } = entityTypeNames(typeName);
    const types = [
      ...generatedTypeNames(typeName).filter(({ name }) => name !== endpoints),
      ...planned.filter(({ entityIndex }) => entityIndex === index).flatMap((names) => relationshipTypes(entity, names)),
    ];

    for (const { name, location } of types) owners.set(name, { entity, location });
  }

  return features.flatMap(({ segment, origin, path, remedy }) => {
    const owner = owners.get(segment);

    return owner === undefined ? [] : [{
      code: "DOTNET019",
      message:
        `Namespace segment '${segment}' of ${origin} is also the type '${owner.location}.${segment}' that entity '${owner.entity.name}' generates; generated code that refers to '${segment}' by its simple name would resolve to the namespace. ${remedy}`,
      path,
    }];
  });
}

/** The conflicts of an entity's type name with names the model does not choose. */
function entityNameIssues({ entity, index, typeName }: NamedEntity): readonly DotNetModelValidationIssue[] {
  const path = `entities[${index}].name`;
  const subject = `Entity '${entity.name}' has the C# type name '${typeName}'`;
  const issue = (code: string, reason: string, efCoreOnly?: true): DotNetModelValidationIssue => ({
    code,
    message: `${subject}, ${reason}${efCoreOnly === true ? EF_CORE_ONLY : ""} Change the entity name.`,
    path,
  });
  const reserved = (code: string, names: ReadonlyMap<string, ReservedName>, reason: (location: string) => string) => {
    const name = names.get(typeName);

    return name === undefined ? [] : [issue(code, reason(name.location), name.efCoreOnly)];
  };
  // The parent of a relationship brings its clock into the tests of the child.
  const clocked = entity.audited === true || (entity.relationships ?? []).some(({ target }) => target.audited === true);
  const auditedMember = entity.audited === true && AUDITED_MEMBERS.has(typeName);

  return [
    ...reserved("DOTNET003", ENTITY_SHADOWING_NAMESPACES, (location) =>
      `which is also the namespace '${location}' that the generated project declares or references; the type's simple name would resolve to the namespace.`),
    ...(RECORD_DECLARED_MEMBER_NAMES.has(typeName) || auditedMember
      ? [issue("DOTNET013", `which is also a member the generated record declares${auditedMember ? " because the entity is audited" : ""}; C# does not allow a member named like its enclosing type.`)]
      : []),
    ...reserved("DOTNET015", ENTITY_SHADOWING_TEST_TYPES, (location) =>
      `which is also the generated type '${location}.${typeName}'; generated tests that refer to both could not compile.`),
    ...(clocked && CLOCK_TYPES.has(typeName)
      ? [issue("DOTNET015", `which is also a type the generated code or tests declare for an audited entity; code that refers to both could not compile.`)]
      : []),
    ...reserved("DOTNET020", ENTITY_AMBIGUOUS_FRAMEWORK_TYPES, (location) =>
      `which '${location}' also declares; generated code that imports that namespace would find '${typeName}' ambiguous.`),
  ];
}

/**
 * DOTNET015: one end of a relationship named like a type the other end
 * generates. The code of a relationship imports the queries, the use cases and
 * the tombstone of both ends, its tests are declared beside the use case tests
 * of the child, and they import the providers of the parent. The names of the
 * other types, and those of an entity that is not an end, stay free.
 */
function relatedEntityIssues(
  entities: readonly NamedEntity[],
  planned: readonly RelationshipNames[],
): readonly DotNetModelValidationIssue[] {
  /** One per entity, whatever the number of relationships that join the two. */
  const issues = new Map<number, DotNetModelValidationIssue>();
  /** The types the entity and its relationships generate, in declaration order. */
  const typesOf = ({ entity, index, typeName }: NamedEntity): readonly GeneratedTypeName[] => [
    ...generatedTypeNames(typeName),
    ...planned.filter(({ entityIndex }) => entityIndex === index).flatMap((names) => relationshipTypes(entity, names)),
  ];
  const report = ({ entity, index, typeName }: NamedEntity, reason: string): void => {
    issues.set(index, {
      code: "DOTNET015",
      message: `Entity '${entity.name}' has the C# type name '${typeName}', which is also ${reason}`,
      path: `entities[${index}].name`,
    });
  };
  const compare = (named: NamedEntity, owner: NamedEntity, types: readonly GeneratedTypeName[]): void => {
    const type = types.find(({ name }) => name === named.typeName);

    if (type !== undefined) {
      report(named, `the type '${type.location}.${type.name}' that entity '${owner.entity.name}' generates. A relationship joins the two, and its generated code or tests refer to both; they could not compile. Change the name of one of the two entities.`);
    }
  };
  const compareDoubles = (named: NamedEntity, child: NamedEntity, doubles: ReadonlySet<string>): void => {
    if (doubles.has(named.typeName)) {
      report(named, `a type that the generated tests of a relationship of entity '${child.entity.name}' declare; they refer to both and could not compile. Change the entity name.`);
    }
  };

  for (const relationship of planned) {
    const child = entities.find(({ index }) => index === relationship.entityIndex) as NamedEntity;
    const parent = entities.find(({ typeName }) => typeName === relationship.targetTypeName) as NamedEntity;
    const childTypes = typesOf(child).filter(({ location }) => CORE_IMPORTS.test(location));
    // Only a use case class has tests. Its name starts with a verb, and that of its interface with `I`.
    const childTests = childTypes
      .filter(({ name, location }) => location.endsWith(".UseCases") && !name.startsWith("I"))
      .map(({ name, location }) => ({ name: `${name}Tests`, location: `UnitTest.${location}` }));

    compare(child, parent, typesOf(parent).filter(({ location }) => CORE_IMPORTS.test(location) || PARENT_IMPORTS.test(location)));
    compare(parent, child, [...childTypes, ...childTests]);
    compareDoubles(child, child, CHILD_TEST_DOUBLES);
    compareDoubles(parent, child, PARENT_TEST_DOUBLES);
  }

  return [...issues.values()];
}

/**
 * DOTNET022: two entities that derive the same read operation, such as `Order`
 * (its deleted orders) and `DeletedOrder`. Both generate the same use cases,
 * gateways and providers, and the registrations refer to all of them.
 */
function operationIssues(entities: readonly NamedEntity[]): readonly DotNetModelValidationIssue[] {
  const owners = new Map<string, NamedEntity>();

  return entities.flatMap((named) => {
    const { entity, index, typeName } = named;
    const operations = [
      getByIdEndpointName(typeName),
      getPageEndpointName(typeName),
      getDeletedByIdEndpointName(typeName),
      getDeletedPageEndpointName(typeName),
    ];
    const operation = operations.find((name) => owners.has(name));
    const owner = owners.get(operation as string);

    for (const name of operations) owners.set(name, named);

    // The same name twice is the business of Core and DOTNET008.
    if (owner === undefined || owner.typeName === typeName) return [];

    return [{
      code: "DOTNET022",
      message:
        `Entities '${owner.entity.name}' and '${entity.name}' both derive the operation '${operation}' and generate the type '${operation}UseCase'; generated code that refers to both could not compile. Change the name of one of the two entities.`,
      path: `entities[${index}].name`,
    }];
  });
}

/** DOTNET013 and DOTNET014: a property that the generated types of the entity already declare. */
function attributeIssues({ entity, typeName }: NamedEntity): readonly DotNetModelValidationIssue[] {
  const { tombstone, persistenceEntity } = entityTypeNames(typeName);
  const declared = new Map<string, string>([
    ["DeletedAt", tombstone],
    ["DeletionScope", persistenceEntity],
    ...(entity.audited === true ? [...AUDITED_MEMBERS].map((member): [string, string] => [member, typeName]) : []),
  ]);
  /** The presence flag of each value the PATCH command can change, with the attribute that owns it. */
  const flags = new Map(entity.attributes
    .filter(({ name, identifier }) => !identifier && isValidCSharpName(name))
    .map(({ name }): [string, string] => [providedName(toCSharpName(name)), name]));

  return entity.attributes.flatMap((attribute, index) => {
    if (!isValidCSharpName(attribute.name)) return [];

    const property = toCSharpName(attribute.name);
    const subject = `Attribute '${attribute.name}' of entity '${entity.name}' becomes property '${property}'`;
    const path = `entities.${entity.name}.attributes[${index}].name`;
    const type = declared.get(property);
    const flagged = flags.get(property);

    return [
      ...(type === undefined ? [] : [{
        code: "DOTNET013",
        message: `${subject}, which the generated type '${type}' already declares. Change the attribute name.`,
        path,
      }]),
      ...(flagged === undefined ? [] : [{
        code: "DOTNET014",
        message:
          `${subject}, which is also the presence flag that the generated PATCH command declares for attribute '${flagged}'. Change the name of one of the two attributes.`,
        path,
      }]),
    ];
  });
}
