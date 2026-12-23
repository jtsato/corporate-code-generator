import type { ApplicationModel, Attribute, Entity } from "@corporate-code-generator/core";

import {
  isValidCSharpName,
  toCSharpName,
  toFeatureName,
} from "../naming/CSharpNames.js";
import { toTableName } from "../naming/DatabaseNames.js";
import {
  entityTypeNames,
  generatedTypeNames,
  type EntityTypeNames,
  type GeneratedTypeName,
  type RelationshipTypeNames,
} from "../naming/GeneratedTypeNames.js";
import { POSTGRES_RESERVED_TABLE_NAMES } from "./PostgresReservedNames.js";
import { collectionSegment } from "../naming/RestNames.js";
import { IMPLICIT_USING_TYPE_NAMES } from "../naming/ImplicitUsingTypeNames.js";
import { DOTNET_WEB_SDK_IMPLICIT_USINGS } from "../platform/DotNetPlatform.js";
import {
  BOOTSTRAP_REFERENCED_TYPE_LOCATIONS,
  GENERATED_TYPE_LOCATIONS,
  RECORD_MEMBER_NAMES,
  RESERVED_LAYOUT_SEGMENTS,
  WEB_API_REFERENCED_FRAMEWORK_TYPES,
} from "../naming/ReservedNames.js";
import { TEST_FRAMEWORK_TYPE_NAMES } from "../naming/TestFrameworkTypeNames.js";
import { WEB_API_TYPE_NAMES } from "../naming/WebApiTypeNames.js";
import {
  DotNetModelValidationError,
  type DotNetModelValidationIssue,
} from "./DotNetModelValidationError.js";
import { nameCollisionIssues } from "./NameCollisionValidation.js";
import { relationshipIssues } from "./RelationshipValidation.js";

// Members invoked by generated EF Core code, plus the enclosing type and override.
const RESERVED_DB_CONTEXT_MEMBERS: ReadonlySet<string> = new Set([
  "ApplicationDbContext", "Database", "Set", "Entry", "SaveChangesAsync", "OnModelCreating",
]);

const APPLICATION_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Where the Microsoft Testing Platform generates the one type no generated code refers to. */
const UNIT_TEST_ASSEMBLY_LOCATION = "UnitTest.Core";

/**
 * Types that generated code refers to by their simple name from inside the
 * generated namespaces: the Core exception contract (every use case), the shared
 * web API types, the framework types the web API code uses and the Xunit types
 * every test imports. A namespace segment spelled like one of them would make
 * that simple name resolve to the namespace.
 */
const REFERENCED_BY_SIMPLE_NAME: ReadonlyMap<string, string> = new Map([
  ...[...GENERATED_TYPE_LOCATIONS]
    .filter(([, location]) => location !== UNIT_TEST_ASSEMBLY_LOCATION)
    .map(([name, location]): [string, string] => [name, `${location}.${name}`]),
  ...[...BOOTSTRAP_REFERENCED_TYPE_LOCATIONS]
    .map(([name, location]): [string, string] => [name, `${location}.${name}`]),
  ...[...WEB_API_REFERENCED_FRAMEWORK_TYPES]
    .map(([name, namespace]): [string, string] => [name, `${namespace}.${name}`]),
  ...[...TEST_FRAMEWORK_TYPE_NAMES.keys()].map((name): [string, string] => [name, `Xunit.${name}`]),
]);

/**
 * A set of generated files that refer to generated types by their simple name
 * while importing framework namespaces. A generated type that one of those
 * namespaces also declares makes the reference ambiguous.
 */
export interface ImportedNamespaceGroup {
  readonly label: string;
  /** In the order the files import them. */
  readonly namespaces: readonly string[];
  /** The generated types the files refer to; the first argument is the entity's own record. */
  readonly referenced: (typeName: string, names: EntityTypeNames) => readonly string[];
  /** The generated types of a relationship the files refer to. */
  readonly relationshipReferenced?: (names: RelationshipTypeNames) => readonly string[];
}

/** What the Bootstrap registrations and the composition root tests refer to for every entity. */
function bootstrapReferenced(_: string, names: EntityTypeNames): readonly string[] {
  return [
    names.createUseCaseInterface,
    names.createUseCase,
    names.getByIdUseCaseInterface,
    names.getByIdUseCase,
    names.getPageUseCaseInterface,
    names.getPageUseCase,
    names.updateUseCaseInterface,
    names.updateUseCase,
    names.patchUseCaseInterface,
    names.patchUseCase,
    names.deleteUseCaseInterface,
    names.deleteUseCase,
    names.restoreUseCaseInterface,
    names.restoreUseCase,
    names.getDeletedByIdUseCaseInterface,
    names.getDeletedByIdUseCase,
    names.getDeletedPageUseCaseInterface,
    names.getDeletedPageUseCase,
    names.createGateway,
    names.getByIdGateway,
    names.getPageGateway,
    names.updateGateway,
    names.deleteGateway,
    names.createProvider,
    names.getByIdProvider,
    names.getPageProvider,
    names.updateProvider,
    names.deleteProvider,
    names.restoreProvider,
    names.getDeletedByIdProvider,
    names.getDeletedPageProvider,
    names.repository,
  ];
}

export const IMPORTED_NAMESPACE_GROUPS: readonly ImportedNamespaceGroup[] = [
  {
    label: "web API endpoints",
    namespaces: [
      "Microsoft.AspNetCore.Builder",
      "Microsoft.AspNetCore.Http",
      "Microsoft.AspNetCore.Http.HttpResults",
      "Microsoft.AspNetCore.Routing",
    ],
    referenced: (_, names) => [
      names.createUseCaseInterface,
      names.getByIdUseCaseInterface,
      names.getPageUseCaseInterface,
      names.updateUseCaseInterface,
      names.patchUseCaseInterface,
      names.deleteUseCaseInterface,
      names.restoreUseCaseInterface,
      names.getDeletedByIdUseCaseInterface,
      names.getDeletedPageUseCaseInterface,
      names.createRequest,
      names.updateRequest,
      names.patchRequest,
      names.response,
      names.pageResponse,
      names.tombstoneResponse,
      names.tombstonePageResponse,
      names.presenter,
    ],
    relationshipReferenced: (names) => [names.getPageUseCaseInterface],
  },
  {
    label: "web API endpoint tests",
    namespaces: ["Microsoft.Extensions.DependencyInjection"],
    referenced: (typeName, names) => [
      typeName,
      names.createGateway,
      names.getByIdGateway,
      names.getPageGateway,
      names.updateGateway,
      names.deleteGateway,
      names.createUseCaseInterface,
      names.createUseCase,
      names.getByIdUseCaseInterface,
      names.getByIdUseCase,
      names.getPageUseCaseInterface,
      names.getPageUseCase,
      names.updateUseCaseInterface,
      names.updateUseCase,
      names.patchUseCaseInterface,
      names.patchUseCase,
      names.deleteUseCaseInterface,
      names.deleteUseCase,
      names.restoreUseCaseInterface,
      names.restoreUseCase,
      names.getDeletedByIdUseCaseInterface,
      names.getDeletedByIdUseCase,
      names.getDeletedPageUseCaseInterface,
      names.getDeletedPageUseCase,
    ],
    relationshipReferenced: (names) => [names.getPageUseCaseInterface, names.getPageUseCase],
  },
  {
    // The Web SDK imports these into Bootstrap, so the registrations see them without a using.
    label: "bootstrap registrations",
    namespaces: DOTNET_WEB_SDK_IMPLICIT_USINGS,
    referenced: bootstrapReferenced,
    relationshipReferenced: (names) => [names.getPageUseCaseInterface, names.getPageUseCase],
  },
  {
    label: "bootstrap tests",
    namespaces: ["Microsoft.AspNetCore.Mvc.Testing", "Microsoft.Extensions.DependencyInjection"],
    referenced: bootstrapReferenced,
    relationshipReferenced: (names) => [names.getPageUseCaseInterface, names.getPageUseCase],
  },
];

/** The namespace, relative to the root, that declares the entity's own record or one of its generated types. */
function locationOf(typeName: string, name: string): string {
  if (name === typeName) return `Core.Domains.${toFeatureName(typeName)}.Models`;

  return (generatedTypeNames(typeName).find((generated) => generated.name === name) as GeneratedTypeName).location;
}

interface EntityNames {
  readonly entity: Entity;
  readonly index: number;
  /** Absent when the entity name is not a valid C# type name. */
  readonly typeName: string | undefined;
}

/**
 * Rejects, with a coded error, every model the .NET Golden Path would turn into
 * C# that does not compile or whose names would not resolve (ADR-102). Runs
 * before any template renders, so a rejected model produces no file.
 *
 * Every issue is collected in model order and thrown once.
 */
export class DotNetModelValidator {
  /** The groups and the type names they are checked against are injectable so tests can prove each group rejects. */
  public constructor(
    private readonly importedNamespaceGroups: readonly ImportedNamespaceGroup[] = IMPORTED_NAMESPACE_GROUPS,
    private readonly typeNames: ReadonlyMap<string, readonly string[]> = WEB_API_TYPE_NAMES,
  ) {}

  public validate(application: ApplicationModel): void {
    const issues: DotNetModelValidationIssue[] = [];
    const rootSegments = this.validateNamespace(application, issues);

    this.validateApplicationName(application, issues);

    const entities: readonly EntityNames[] = application.entities.map((entity, index) => ({
      entity,
      index,
      typeName: isValidCSharpName(entity.name) ? toCSharpName(entity.name) : undefined,
    }));

    this.validateDerivedNames(application, entities, issues);

    for (const names of entities) {
      this.validateEntityName(names, entities, rootSegments, issues);
      this.validateIdentifiers(names.entity, issues);
      this.validateProperties(names, issues);
    }

    issues.push(...nameCollisionIssues(application, rootSegments));
    issues.push(...relationshipIssues(application, {
      rootSegments,
      importedNamespaceGroups: this.importedNamespaceGroups,
      typeNames: this.typeNames,
    }));

    if (issues.length > 0) {
      throw new DotNetModelValidationError(issues);
    }
  }

  private validateDerivedNames(
    application: ApplicationModel,
    entities: readonly EntityNames[],
    issues: DotNetModelValidationIssue[],
  ): void {
    const derived = new Map<string, string>();
    for (const { entity, index, typeName } of entities) {
      if (typeName === undefined) continue;
      const path = `entities[${index}].${entity.plural === undefined ? "name" : "plural"}`;
      const names = this.deriveEntityNames(application, entity, path, issues);
      if (names !== undefined) this.recordDerivedNames(entity.name, names, path, derived, issues);
    }
  }

  /** Derives the feature, route and table names of an entity, reporting invalid or reserved ones. */
  private deriveEntityNames(
    application: ApplicationModel,
    entity: EntityNames["entity"],
    path: string,
    issues: DotNetModelValidationIssue[],
  ): readonly (readonly ["feature" | "route" | "table", string])[] | undefined {
    const plural = entity.plural;
    if (plural !== undefined && !isValidCSharpName(plural)) {
      issues.push({ code: "DOTNET021", message: `Invalid plural '${plural}' for C# generation.`, path });
      return undefined;
    }
    const feature = toFeatureName(entity.name, plural);
    const route = collectionSegment(feature, feature);
    const table = toTableName(feature);
    const reservedTable = application.schemaVersion === "1.1" && POSTGRES_RESERVED_TABLE_NAMES.has(table);
    if (table.length > 63 || reservedTable) issues.push({ code: "DOTNET021", message: `Derived table '${table}' is reserved or exceeds 63 characters.`, path });
    if (RESERVED_DB_CONTEXT_MEMBERS.has(feature)) issues.push({ code: "DOTNET021", message: `DbSet '${feature}' conflicts with a generated or inherited DbContext member used by generated code.`, path });
    return [["feature", feature.toLowerCase()], ["route", route], ["table", table]];
  }

  /** Reports a derived name already claimed by a different entity, otherwise claims it. */
  private recordDerivedNames(
    entityName: string,
    names: readonly (readonly ["feature" | "route" | "table", string])[],
    path: string,
    derived: Map<string, string>,
    issues: DotNetModelValidationIssue[],
  ): void {
    for (const [scope, value] of names) {
      const key = `${scope}:${value}`;
      const previous = derived.get(key);
      if (previous !== undefined && previous.toLowerCase() !== entityName.toLowerCase()) issues.push({ code: "DOTNET022", message: `Derived ${scope} '${value}' conflicts with entity '${previous}'.`, path });
      else derived.set(key, entityName);
    }
  }

  /** Returns the upper-cased root segments, or undefined when the root is absent or invalid. */
  private validateNamespace(
    application: ApplicationModel,
    issues: DotNetModelValidationIssue[],
  ): readonly string[] | undefined {
    const path = "application.namespace";
    const namespace = application.namespace;

    if (namespace === undefined) {
      issues.push({
        code: "DOTNET001",
        message:
          "The .NET Golden Path requires 'application.namespace'; it is the root of every generated namespace, RootNamespace and AssemblyName.",
        path,
      });

      return undefined;
    }

    const segments = namespace.split(".");
    const invalid = segments.filter((segment) => !isValidCSharpName(segment));

    for (const segment of invalid) {
      issues.push({
        code: "DOTNET002",
        message:
          `Namespace segment '${segment}' of '${namespace}' is not a valid C# identifier; a segment must start with an ASCII letter and contain only ASCII letters, digits and underscores.`,
        path,
      });
    }

    if (invalid.length > 0) return undefined;

    const rootSegments = segments.map(toCSharpName);
    const root = rootSegments.join(".");

    for (const segment of rootSegments) {
      const importedFrom = IMPLICIT_USING_TYPE_NAMES.get(segment);

      if (importedFrom !== undefined) {
        issues.push(this.implicitSegmentIssue(segment, importedFrom, `the root namespace '${root}'`, path));
      }

      const referenced = REFERENCED_BY_SIMPLE_NAME.get(segment);

      if (referenced !== undefined) {
        issues.push(this.referencedSegmentIssue(segment, referenced, `the root namespace '${root}'`, path));
      }
    }

    return rootSegments;
  }

  private validateApplicationName(
    application: ApplicationModel,
    issues: DotNetModelValidationIssue[],
  ): void {
    const name = application.name;

    if (!APPLICATION_NAME_PATTERN.test(name) || name.endsWith(".")) {
      issues.push({
        code: "DOTNET005",
        message:
          `Application name '${name}' cannot name the solution file; it must start with an ASCII letter or digit, contain only ASCII letters, digits, '.', '-' and '_', and not end with '.'.`,
        path: "application.name",
      });
    }
  }

  private validateEntityName(
    names: EntityNames,
    all: readonly EntityNames[],
    rootSegments: readonly string[] | undefined,
    issues: DotNetModelValidationIssue[],
  ): void {
    const { entity, index, typeName } = names;
    const path = `entities[${index}].name`;

    if (typeName === undefined) {
      issues.push({
        code: "DOTNET006",
        message:
          `Entity name '${entity.name}' is not a valid C# type name; it must start with an ASCII letter and contain only ASCII letters, digits and underscores.`,
        path,
      });

      return;
    }

    this.validateEntityNameTypeCollisions(entity.name, typeName, path, all, index, rootSegments, issues);
    if (entity.plural === undefined || isValidCSharpName(entity.plural)) {
      this.validateEntityNameAmbiguities(entity.name, typeName, path, issues, entity.plural);
    }
    this.validateEntityNameGeneratedTypes(entity.name, typeName, path, rootSegments, issues);
    this.validateEntityNameCaseCollision(entity.name, typeName, path, all, index, issues);
  }

  private validateEntityNameTypeCollisions(
    entityName: string,
    typeName: string,
    path: string,
    all: readonly EntityNames[],
    index: number,
    rootSegments: readonly string[] | undefined,
    issues: DotNetModelValidationIssue[],
  ): void {
    const collision = (segment: string, origin: string): DotNetModelValidationIssue => ({
      code: "DOTNET003",
      message:
        `Entity '${entityName}' has the C# type name '${typeName}', which is also the namespace segment '${segment}' of ${origin}; the type's simple name would resolve to the namespace.`,
      path,
    });

    if (rootSegments?.includes(typeName) === true) {
      issues.push(collision(typeName, `the root namespace '${rootSegments.join(".")}'`));
    }

    if (RESERVED_LAYOUT_SEGMENTS.includes(typeName)) {
      issues.push(collision(typeName, "the generated project layout"));
    }

    for (const other of all) {
      if (other.index !== index && other.typeName !== undefined && (other.entity.plural === undefined || isValidCSharpName(other.entity.plural)) && toFeatureName(other.entity.name, other.entity.plural) === typeName) {
        issues.push(collision(typeName, `entity '${other.entity.name}'`));
      }
    }
  }

  private validateEntityNameAmbiguities(
    entityName: string,
    typeName: string,
    path: string,
    issues: DotNetModelValidationIssue[],
    plural?: string,
  ): void {
    const featureName = toFeatureName(entityName, plural);
    const featureImportedFrom = IMPLICIT_USING_TYPE_NAMES.get(featureName);

    if (featureImportedFrom !== undefined) {
      issues.push(this.implicitSegmentIssue(featureName, featureImportedFrom, `entity '${entityName}'`, path));
    }

    const featureReferenced = REFERENCED_BY_SIMPLE_NAME.get(featureName);

    if (featureReferenced !== undefined) {
      issues.push(this.referencedSegmentIssue(featureName, featureReferenced, `entity '${entityName}'`, path));
    }

    const importedFrom = IMPLICIT_USING_TYPE_NAMES.get(typeName);

    if (importedFrom !== undefined) {
      issues.push({
        code: "DOTNET007",
        message:
          `Entity '${entityName}' has the C# type name '${typeName}', which is also imported implicitly from '${importedFrom}' (ImplicitUsings); consuming code would find '${typeName}' ambiguous.`,
        path,
      });
    }

    const generatedLocation = GENERATED_TYPE_LOCATIONS.get(typeName);

    if (generatedLocation !== undefined) {
      issues.push({
        code: "DOTNET015",
        message:
          `Entity '${entityName}' has the C# type name '${typeName}', which is also the generated type '${generatedLocation}.${typeName}'; generated code that refers to both could not compile.`,
        path,
      });
    }

    if (TEST_FRAMEWORK_TYPE_NAMES.has(typeName)) {
      issues.push({
        code: "DOTNET016",
        message:
          `Entity '${entityName}' has the C# type name '${typeName}', which is also the type 'Xunit.${typeName}' that every generated unit test imports; the tests would find '${typeName}' ambiguous.`,
        path,
      });
    }
  }

  private validateEntityNameGeneratedTypes(
    entityName: string,
    typeName: string,
    path: string,
    rootSegments: readonly string[] | undefined,
    issues: DotNetModelValidationIssue[],
  ): void {
    for (const generated of generatedTypeNames(typeName)) {
      if (rootSegments?.includes(generated.name) === true) {
        issues.push({
          code: "DOTNET019",
          message:
            `Entity '${entityName}' generates the type '${generated.location}.${generated.name}', whose name is also the namespace segment '${generated.name}' of the root namespace '${rootSegments.join(".")}'; generated code that refers to '${generated.name}' by its simple name would resolve to the namespace. Change 'application.namespace' or the entity name.`,
          path,
        });
      }
    }

    for (const group of this.importedNamespaceGroups) {
      for (const name of group.referenced(typeName, entityTypeNames(typeName))) {
        const namespace = group.namespaces.find((candidate) =>
          this.typeNames.get(name)?.includes(candidate) === true);

        if (namespace !== undefined) {
          issues.push({
            code: "DOTNET020",
            message:
              `Entity '${entityName}' generates the type '${locationOf(typeName, name)}.${name}', which the generated ${group.label} refer to by its simple name while importing '${namespace}', which also declares '${name}'; the reference would be ambiguous.`,
            path,
          });
        }
      }
    }
  }

  private validateEntityNameCaseCollision(
    entityName: string,
    typeName: string,
    path: string,
    all: readonly EntityNames[],
    index: number,
    issues: DotNetModelValidationIssue[],
  ): void {
    const earlier = all.find(
      (other) =>
        other.index < index &&
        other.typeName?.toLowerCase() === typeName.toLowerCase(),
    );

    if (earlier?.typeName !== undefined) {
      issues.push({
        code: "DOTNET008",
        message:
          `Entity '${entityName}' has the C# type name '${typeName}', which differs only in letter case from '${earlier.typeName}' of entity '${earlier.entity.name}'; their files would collide on case-insensitive file systems.`,
        path,
      });
    }
  }

  private implicitSegmentIssue(
    segment: string,
    importedFrom: string,
    origin: string,
    path: string,
  ): DotNetModelValidationIssue {
    return {
      code: "DOTNET004",
      message:
        `Namespace segment '${segment}' of ${origin} is also the type '${importedFrom}.${segment}' imported implicitly; code inside that namespace could not refer to that type by its simple name.`,
      path,
    };
  }

  private referencedSegmentIssue(
    segment: string,
    qualified: string,
    origin: string,
    path: string,
  ): DotNetModelValidationIssue {
    return {
      code: "DOTNET017",
      message:
        `Namespace segment '${segment}' of ${origin} is also the type '${qualified}' that generated code refers to by its simple name; inside that namespace '${segment}' would resolve to the namespace.`,
      path,
    };
  }

  private validateIdentifiers(
    entity: Entity,
    issues: DotNetModelValidationIssue[],
  ): void {
    const identifiers = entity.attributes.filter((attribute) => attribute.identifier);
    const path = `entities.${entity.name}.attributes`;

    if (identifiers.length === 0) {
      issues.push({
        code: "DOTNET009",
        message:
          `Entity '${entity.name}' has no identifier attribute; the .NET Golden Path requires exactly one attribute with 'identifier: true'.`,
        path,
      });
    }

    if (identifiers.length > 1) {
      const listed = identifiers.map((attribute) => attribute.name).join(", ");

      issues.push({
        code: "DOTNET010",
        message:
          `Entity '${entity.name}' has more than one identifier attribute (${listed}); the .NET Golden Path requires exactly one.`,
        path,
      });
    }
  }

  /**
   * The generated records that declare a property for this attribute besides the
   * entity itself (DOTNET012 covers that): the create command takes every
   * attribute, the get-by-id query only the identifier, the persistence entity
   * every attribute, and the web API's create request and response every attribute.
   */
  private declaringRecords(
    attribute: Attribute,
    typeName: string | undefined,
  ): readonly string[] {
    if (typeName === undefined) return [];

    const names = entityTypeNames(typeName);

    const everyAttribute = [names.createCommand, names.persistenceEntity, names.createRequest, names.response];

    return attribute.identifier
      ? [names.createCommand, names.getByIdQuery, names.persistenceEntity, names.createRequest, names.response]
      : everyAttribute;
  }

  private validateProperties(
    names: EntityNames,
    issues: DotNetModelValidationIssue[],
  ): void {
    const { entity, typeName } = names;
    const seen = new Map<string, string>();

    entity.attributes.forEach((attribute, index) => {
      const path = `entities.${entity.name}.attributes[${index}].name`;

      if (!isValidCSharpName(attribute.name)) {
        issues.push({
          code: "DOTNET011",
          message:
            `Attribute '${attribute.name}' of entity '${entity.name}' is not a valid C# property name; it must start with an ASCII letter and contain only ASCII letters, digits and underscores.`,
          path,
        });

        return;
      }

      const property = toCSharpName(attribute.name);

      if (property === typeName) {
        issues.push({
          code: "DOTNET012",
          message:
            `Attribute '${attribute.name}' of entity '${entity.name}' becomes property '${property}', which is the record's own type name; C# does not allow a member named like its enclosing type.`,
          path,
        });
      }

      if (RECORD_MEMBER_NAMES.includes(property)) {
        issues.push({
          code: "DOTNET013",
          message:
            `Attribute '${attribute.name}' of entity '${entity.name}' becomes property '${property}', which a C# record already declares or inherits.`,
          path,
        });
      }

      for (const record of this.declaringRecords(attribute, typeName)) {
        if (property === record) {
          issues.push({
            code: "DOTNET018",
            message:
              `Attribute '${attribute.name}' of entity '${entity.name}' becomes property '${property}', which is also the name of the generated record '${record}' that declares it; C# does not allow a member named like its enclosing type.`,
            path,
          });
        }
      }

      const first = seen.get(property);

      if (first === undefined) {
        seen.set(property, attribute.name);
      } else {
        issues.push({
          code: "DOTNET014",
          message:
            `Attributes '${first}' and '${attribute.name}' of entity '${entity.name}' both become property '${property}'.`,
          path,
        });
      }
    });
  }
}
