import type { ApplicationModel, Attribute, Entity } from "@corporate-code-generator/core";

import type {
  DotNetApplicationTemplateModel,
  DotNetBootstrapTemplateModel,
  DotNetCoreTemplateModel,
  DotNetEntityNamesTemplateModel,
  DotNetEntityLocalizedTemplateModel,
  DotNetEntityNamespacesTemplateModel,
  DotNetEntityTemplateModel,
  DotNetEntityWebTemplateModel,
  DotNetFieldMessageTemplateModel,
  DotNetFilterMessagesTemplateModel,
  DotNetIdentifierTemplateModel,
  DotNetInfraPersistenceTemplateModel,
  DotNetInitializerTemplateModel,
  DotNetLocalizationTemplateModel,
  DotNetMutablePropertyTemplateModel,
  DotNetPatchRejectionTestTemplateModel,
  DotNetPatchTestTemplateModel,
  DotNetPageTemplateModel,
  DotNetPagingTemplateModel,
  DotNetPersistenceTransactionTemplateModel,
  DotNetPropertyTemplateModel,
  DotNetReadmeTemplateModel,
  DotNetReadmeApiTemplateModel,
  DotNetReadmeContainerTemplateModel,
  DotNetReadmeCiTemplateModel,
  DotNetReadmeEntityTemplateModel,
  DotNetReadmeHostTemplateModel,
  DotNetReadmeModuleTemplateModel,
  DotNetRequestStepTemplateModel,
  DotNetSortMessagesTemplateModel,
  DotNetUniquenessScenarioTemplateModel,
  DotNetUniquenessTemplateModel,
  DotNetViolationTemplateModel,
  DotNetWebApiTemplateModel,
} from "../model/DotNetTemplateModels.js";
import { toCSharpName, toCSharpRootNamespace, toFeatureName } from "../naming/CSharpNames.js";
import { entityTypeNames } from "../naming/GeneratedTypeNames.js";
import {
  HEALTH_LIVE_PATH,
  HEALTH_READY_PATH,
  OPEN_API_DOCUMENT_PATH,
  collectionPath,
  createEndpointName,
  deletedByIdPath,
  deletedCollectionPath,
  deleteEndpointName,
  endpointTag,
  getByIdEndpointName,
  getDeletedByIdEndpointName,
  getDeletedPageEndpointName,
  getPageEndpointName,
  mapEndpointsMethodName,
  patchEndpointName,
  restoreEndpointName,
  restorePath,
  updateEndpointName,
} from "../naming/RestNames.js";
import { planRelationshipNames, type RelationshipNames } from "../naming/RelationshipNames.js";
import { orderUsings } from "../naming/Usings.js";
import {
  IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
  IDENTIFIER_REQUIRED_MESSAGE_KEY,
  PATCH_EMPTY_DEFAULT_MESSAGE,
  PATCH_EMPTY_FIELD,
  PATCH_EMPTY_MESSAGE_KEY,
  VALIDATION_DEFAULT_MESSAGE,
  VALIDATION_MESSAGE_KEY,
  notFoundDefaultMessage,
  notFoundMessageKey,
  requiredDefaultMessage,
  requiredMessageKey,
} from "../rules/CoreMessageRules.js";
import { mergedValue, nothingSuppliedCondition, providedName, suppliedCondition } from "../rules/CrudRules.js";
import {
  CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE,
  CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY,
  FILTER_FIELD_UNSUPPORTED,
  FILTER_FORMAT_INVALID,
  FILTER_OPERATOR_ALIASES,
  FILTER_OPERATOR_NOT_ALLOWED,
  FILTER_OPERATOR_UNSUPPORTED,
  FILTER_OPERATORS,
  FILTER_VALUE_INVALID,
  FILTER_VALUE_KINDS,
  FILTER_VALUE_NOT_ALLOWED,
  FILTER_VALUE_REQUIRED,
  allowedOperators,
  disallowedOperatorAlias,
  filterValueKind,
} from "../rules/FilterRules.js";
import {
  CORE_SORT_FIELD_UNSUPPORTED,
  SORT_DIRECTION_ALIASES,
  SORT_DIRECTION_UNSUPPORTED,
  SORT_DIRECTIONS,
  SORT_FIELD_UNSUPPORTED,
  SORT_FORMAT_INVALID,
  isSortable,
} from "../rules/SortRules.js";
import { TEXT_ORDER_NOTE, orderExpression, ordersByCollation } from "../rules/TextOrderRules.js";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  alreadyExistsText,
  catalogOf,
  commonMessages,
  notFoundText,
  requiredText,
} from "../rules/LocalizationRules.js";
import type { LocalizationEntity } from "../rules/LocalizationRules.js";
import {
  DEFAULT_PAGE,
  DEFAULT_SIZE,
  MAX_SIZE,
  PAGE_FIELD,
  PAGE_INVALID_DEFAULT_MESSAGE,
  PAGE_INVALID_MESSAGE_KEY,
  SIZE_FIELD,
  SIZE_INVALID_DEFAULT_MESSAGE,
  SIZE_INVALID_MESSAGE_KEY,
  SIZE_TOO_LARGE_DEFAULT_MESSAGE,
  SIZE_TOO_LARGE_MESSAGE_KEY,
} from "../rules/PagingRules.js";
import {
  CONFLICT_FIELD_DEFAULT_MESSAGE,
  CONFLICT_FIELD_MESSAGE_KEY,
  UNKNOWN_FIELD_MESSAGE,
  alreadyExistsMessage,
  alreadyExistsMessageKey,
} from "../rules/PersistenceMessageRules.js";
import { conflictCondition, conflictQueryCondition, fieldsLiteral, isUniqueComparable, reportedFields } from "../rules/UniquenessRules.js";
import type { UniqueCheck, UniqueMember } from "../rules/UniquenessRules.js";
import { REGISTRATION_METHOD } from "../rules/RegistrationRules.js";
import {
  INTERNAL_SERVER_ERROR_MESSAGE,
  INTERNAL_SERVER_ERROR_MESSAGE_KEY,
  INVALID_VALUE_DEFAULT_MESSAGE,
  INVALID_VALUE_MESSAGE_KEY,
  UNHANDLED_EXCEPTION_LOG_MESSAGE,
} from "../rules/WebMessageRules.js";
import { CSharpSampleValueResolver } from "../types/CSharpSampleValueResolver.js";
import { CSharpTypeResolver } from "../types/CSharpTypeResolver.js";
import { JsonSampleValueResolver } from "../types/JsonSampleValueResolver.js";
import {
  persistenceTransaction,
  relationshipConflicts,
  relationshipGuards,
  relationshipGuardTests,
  relationshipSchemaSteps,
} from "./createRelationshipGuardTemplateModel.js";
import { subResourceModel } from "./createSubResourceTemplateModel.js";
import type { ResolvedAttribute, ResolvedEntity } from "./ResolvedModel.js";
import { DotNetModelValidator } from "../validation/DotNetModelValidator.js";
import { RACE_TEST_CONNECTION_VARIABLE, type PersistenceOption } from "../options/PersistenceOption.js";

const README_MODULES: Readonly<Record<string, {
  readonly responsibility: string;
  readonly dependsOn: readonly string[];
}>> = {
  build: { responsibility: "SDK, package configuration and the solution file.", dependsOn: [] },
  core: { responsibility: "Framework-free domain models, use cases, validation and gateway ports.", dependsOn: [] },
  "infra-persistence": {
    responsibility: "In-memory persistence models, repositories, mappers and gateway providers.",
    dependsOn: ["core"],
  },
  "web-api": {
    responsibility: "Minimal API endpoints, request/response models, presenters and the error contract.",
    dependsOn: ["core"],
  },
  bootstrap: {
    responsibility: "ASP.NET Core host and composition root.",
    dependsOn: ["core", "infra-persistence", "web-api"],
  },
};

/** What the generated README says about the reach of the relationship rules of the in-memory adapter (ADR-135). */
const RELATIONSHIP_SCOPE_WARNING =
  "An active record always keeps an active parent, but only inside one running process: each instance has its own data and its own gate, so run a single instance.";

const RELATIONSHIP_LOCKS_NOTE =
  "An active record always keeps an active parent, also with several instances: a write that depends on a relationship locks the rows it relies on in one PostgreSQL transaction. A deadlock or a lost connection answers HTTP 500 and is not retried. Do not turn on `EnableRetryOnFailure`: it rejects these transactions.";

const CORS_ALLOWED_ORIGINS_CONFIGURATION_KEY = "Cors:AllowedOrigins";

function jsonAttribute(attribute: Attribute, value: string): string {
  return `"${attribute.name}":${value}`;
}

function jsonObject(attributes: readonly ResolvedAttribute[], valueOf: (resolved: ResolvedAttribute) => string): string {
  return `{${attributes.map((resolved) => jsonAttribute(resolved.attribute, valueOf(resolved))).join(",")}}`;
}

function jsonField(field: string, message: string): string {
  return `{"name":"${field}","message":"${message}"}`;
}

function jsonFields(fields: readonly string[], message: string): string {
  return `[${fields.map((field) => jsonField(field, message)).join(",")}]`;
}

/** Whether a relational application has relationships whose races can be tested. */
export function hasRaceTests({ entities }: DotNetApplicationTemplateModel): boolean {
  return entities.some(({ guardTests }) => (guardTests ?? []).length > 0);
}

export class DotNetApplicationTransformer {
  public constructor(
    private readonly typeResolver: CSharpTypeResolver = new CSharpTypeResolver(),
    private readonly validator: DotNetModelValidator = new DotNetModelValidator(),
    private readonly sampleResolver: CSharpSampleValueResolver = new CSharpSampleValueResolver(),
    private readonly jsonResolver: JsonSampleValueResolver = new JsonSampleValueResolver(),
  ) {}

  /**
   * Validates first, so every producer that transforms the application rejects
   * the same models, and no template renders for a model that cannot compile.
   */
  public transform(application: ApplicationModel, persistence: PersistenceOption = "memory"): DotNetApplicationTemplateModel {
    this.validator.validate(application);

    // Validation guarantees the namespace is present.
    const rootNamespace = toCSharpRootNamespace(application.namespace as string);

    const resolvedEntities = this.resolveEntities(application);
    const entities = resolvedEntities.map((resolved) => {
      const entity = this.transformEntity(rootNamespace, resolved, persistence);
      const guards = relationshipGuards(rootNamespace, resolved, resolvedEntities, persistence);

      return guards === undefined ? entity : {
        ...entity,
        guards,
        guardTests: relationshipGuardTests(rootNamespace, resolved, resolvedEntities, entity.parentSteps, entity.web.localized.tag),
      };
    });
    const transaction = entities.some(({ guards }) => guards !== undefined) ? persistenceTransaction(rootNamespace) : undefined;

    return {
      rootNamespace,
      commonsNamespace: `${rootNamespace}.Core.Commons.Exceptions`,
      unitTestRootNamespace: `${rootNamespace}.UnitTest.Core`,
      infraPersistenceRootNamespace: `${rootNamespace}.Infra.Persistence`,
      integrationTestRootNamespace: `${rootNamespace}.IntegrationTest.Infra.Persistence`,
      webApiRootNamespace: `${rootNamespace}.EntryPoint.WebApi`,
      webApiIntegrationTestRootNamespace: `${rootNamespace}.IntegrationTest.EntryPoint.WebApi`,
      bootstrapRootNamespace: `${rootNamespace}.Bootstrap`,
      bootstrapIntegrationTestRootNamespace: `${rootNamespace}.IntegrationTest.Bootstrap`,
      core: this.coreOf(rootNamespace),
      infraPersistence: this.infraPersistenceOf(rootNamespace, transaction),
      webApi: this.webApiOf(
        rootNamespace,
        entities,
        resolvedEntities.map((resolved) => this.localizationEntityOf(resolved)),
      ),
      bootstrap: this.bootstrapOf(rootNamespace, entities, persistence, transaction),
      entities,
    };
  }

  public transformReadme(
    application: ApplicationModel,
    context: {
      readonly sdkVersion: string;
      readonly targetFramework: string;
      readonly languageVersion: string;
      readonly moduleIds: readonly string[];
      readonly persistence?: PersistenceOption;
      readonly container?: DotNetReadmeContainerTemplateModel;
      readonly ci?: DotNetReadmeCiTemplateModel;
    },
  ): DotNetReadmeTemplateModel {
    const model = this.transform(application, context.persistence ?? "memory");
    const selected = new Set(context.moduleIds);
    const modules = this.readmeModules(context.moduleIds);
    const solutionFile = `${application.name}.slnx`;
    const hasWebApi = selected.has("web-api");
    const hasInfraPersistence = selected.has("infra-persistence");
    const hasBootstrap = selected.has("bootstrap");
    const hasProject = ["core", "infra-persistence", "web-api", "bootstrap"].some((id) => selected.has(id));
    const endpoints = this.readmeEndpoints(model.entities);
    const commands = this.readmeCommands(solutionFile, hasBootstrap, hasProject);
    const persistence = this.readmePersistence(
      hasInfraPersistence,
      context.persistence,
      model.infraPersistence.transaction !== undefined,
      model.entities.some(({ page }) => page.ordersText),
    );
    const api = this.readmeApi(hasWebApi, hasInfraPersistence, context.persistence, endpoints);
    const host = this.readmeHost(hasBootstrap);

    return {
      applicationName: application.name,
      solutionFile,
      sdkVersion: context.sdkVersion,
      targetFramework: context.targetFramework,
      languageVersion: context.languageVersion,
      scope: hasBootstrap
        ? "This selection includes the generated host and its complete application composition."
        : "This README documents only the modules selected for this generation; no host is included in this selection.",
      modules,
      requirements: [`.NET SDK ${context.sdkVersion}`, `target framework ${context.targetFramework}`],
      regeneration: "This project is generated. Prefer changing the application model and regenerating over editing generated files by hand.",
      ...(commands === undefined ? {} : { commands }),
      ...(persistence === undefined ? {} : { persistence }),
      ...(hasInfraPersistence && context.persistence === "efcore" && model.infraPersistence.transaction !== undefined
        ? {
          relationships: {
            schemaSteps: relationshipSchemaSteps(this.resolveEntities(application)),
            ...(hasRaceTests(model) ? { raceTestVariable: RACE_TEST_CONNECTION_VARIABLE } : {}),
          },
        }
        : {}),
      ...(api === undefined ? {} : { api }),
      ...(host === undefined ? {} : { host }),
      ...(hasBootstrap && context.container !== undefined ? { container: context.container } : {}),
      ...(selected.has("build") && selected.has("bootstrap") && context.ci !== undefined ? { ci: context.ci } : {}),
    };
  }

  private readmeModules(moduleIds: readonly string[]): readonly DotNetReadmeModuleTemplateModel[] {
    return moduleIds.map((id) => {
      const definition = README_MODULES[id];

      if (definition === undefined) {
        throw new Error(`Module '${id}' has no .NET README documentation definition.`);
      }

      return { id, ...definition };
    });
  }

  private readmeEndpoints(entities: readonly DotNetEntityTemplateModel[]): readonly DotNetReadmeEntityTemplateModel[] {
    return entities.map((entity) => {
      const byIdPath = `${entity.web.route}/{id}`;

      return {
        name: entity.name,
        endpoints: [
          {
            operationName: entity.web.getPageOperationName,
            method: "GET",
            path: entity.web.route,
            purpose: "List, filter, sort and page records",
          },
          {
            operationName: entity.web.getByIdOperationName,
            method: "GET",
            path: byIdPath,
            purpose: "Read one record",
          },
          {
            operationName: entity.web.getDeletedPageOperationName,
            method: "GET",
            path: entity.web.deletedRoute,
            purpose: "List, filter, sort and page tombstones",
          },
          {
            operationName: entity.web.getDeletedByIdOperationName,
            method: "GET",
            path: entity.web.deletedByIdRoute,
            purpose: "Read one tombstone",
          },
          {
            operationName: entity.web.createOperationName,
            method: "POST",
            path: entity.web.route,
            purpose: "Create a record",
          },
          {
            operationName: entity.web.updateOperationName,
            method: "PUT",
            path: byIdPath,
            purpose: "Replace a record",
          },
          {
            operationName: entity.web.patchOperationName,
            method: "PATCH",
            path: byIdPath,
            purpose: "Partially update a record",
          },
          {
            operationName: entity.web.deleteOperationName,
            method: "DELETE",
            path: byIdPath,
            purpose: "Delete a record",
          },
          {
            operationName: entity.web.restoreOperationName,
            method: "POST",
            path: entity.web.restoreRoute,
            purpose: "Restore a tombstone",
          },
          ...entity.subResources.map((subResource) => ({
            operationName: subResource.operationName,
            method: "GET",
            path: subResource.route,
            purpose: `List, filter, sort and page the records of one ${subResource.parent.typeName}`,
          })),
        ],
      };
    });
  }

  private readmeCommands(
    solutionFile: string,
    hasBootstrap: boolean,
    hasProject: boolean,
  ): DotNetReadmeTemplateModel["commands"] {
    if (!hasProject) return undefined;

    const commands = {
      restore: `dotnet restore ${solutionFile}`,
      build: `dotnet build ${solutionFile}`,
      test: `dotnet test --solution ${solutionFile} --no-build`,
      run: undefined as string | undefined,
    };

    if (hasBootstrap) {
      commands.run = "dotnet run --project src/main/Bootstrap/Bootstrap.csproj";
    }

    if (commands.run === undefined) {
      return { restore: commands.restore, build: commands.build, test: commands.test };
    }

    return { restore: commands.restore, build: commands.build, test: commands.test, run: commands.run };
  }

  private readmePersistence(
    hasInfraPersistence: boolean,
    persistence: PersistenceOption | undefined,
    guarded: boolean,
    ordersText: boolean,
  ): string | undefined {
    if (!hasInfraPersistence) return undefined;

    if (persistence === "efcore") {
      const relational = "The generated persistence adapter uses EF Core with PostgreSQL at runtime; local development uses the generated Compose database.";

      return [relational, ...(ordersText ? [TEXT_ORDER_NOTE] : []), ...(guarded ? [RELATIONSHIP_LOCKS_NOTE] : [])].join(" ");
    }

    const inMemory = "The generated persistence adapter is in memory and needs no external service.";

    return guarded ? `${inMemory} ${RELATIONSHIP_SCOPE_WARNING}` : inMemory;
  }

  private readmeApi(
    hasWebApi: boolean,
    hasInfraPersistence: boolean,
    persistence: PersistenceOption | undefined,
    endpoints: readonly DotNetReadmeEntityTemplateModel[],
  ): DotNetReadmeApiTemplateModel | undefined {
    if (!hasWebApi) return undefined;

    const api = {
      entities: endpoints,
      collectionContract: "Collection reads accept zero-based page and size values, repeatable filters, and repeatable sort terms in request order.",
      errorContract: "Handled errors use {code, message, fields}; rejected values are not echoed.",
      locales: ["en", "pt-BR"],
      conflictContract: undefined as string | undefined,
    };

    if (hasInfraPersistence) {
      api.conflictContract = persistence === "efcore"
        ? "The relational adapter reports identifier and uniqueness conflicts as HTTP 409 with field names only."
        : "The in-memory adapter reports identifier and uniqueness conflicts as HTTP 409 with field names only.";
    }

    if (api.conflictContract === undefined) {
      return { entities: api.entities, collectionContract: api.collectionContract, errorContract: api.errorContract, locales: api.locales };
    }

    return {
      entities: api.entities,
      collectionContract: api.collectionContract,
      errorContract: api.errorContract,
      locales: api.locales,
      conflictContract: api.conflictContract,
    };
  }

  private readmeHost(hasBootstrap: boolean): DotNetReadmeHostTemplateModel | undefined {
    if (!hasBootstrap) return undefined;

    return {
      healthChecks: [
        { path: HEALTH_LIVE_PATH, purpose: "Liveness" },
        { path: HEALTH_READY_PATH, purpose: "Readiness" },
      ],
      openApiPath: OPEN_API_DOCUMENT_PATH,
      openApiEnvironment: "Development",
      corsPolicy: "CORS is closed when Cors:AllowedOrigins is empty; configured origins are exact matches and do not use credentials.",
    };
  }

  private coreOf(rootNamespace: string): DotNetCoreTemplateModel {
    return {
      timeNamespace: `${rootNamespace}.Core.Commons.Time`,
      clockTypeName: "IClock",
      namespaces: {
        exceptions: `${rootNamespace}.Core.Commons.Exceptions`,
        paging: `${rootNamespace}.Core.Commons.Paging`,
        filters: `${rootNamespace}.Core.Commons.Filters`,
        unitTestPaging: `${rootNamespace}.UnitTest.Core.Commons.Paging`,
        unitTestExceptions: `${rootNamespace}.UnitTest.Core.Commons.Exceptions`,
      },
      paging: this.pagingOf(),
      filterOperators: FILTER_OPERATORS,
      sortDirections: SORT_DIRECTIONS,
    };
  }

  private infraPersistenceOf(
    rootNamespace: string,
    transaction?: DotNetPersistenceTransactionTemplateModel,
  ): DotNetInfraPersistenceTemplateModel {
    return {
      ...(transaction === undefined ? {} : { transaction }),
      namespaces: {
        coreFilters: `${rootNamespace}.Core.Commons.Filters`,
        filters: `${rootNamespace}.Infra.Persistence.Commons.Filters`,
        testFilters: `${rootNamespace}.IntegrationTest.Infra.Persistence.Commons.Filters`,
        corePaging: `${rootNamespace}.Core.Commons.Paging`,
        sorting: `${rootNamespace}.Infra.Persistence.Commons.Sorting`,
        testSorting: `${rootNamespace}.IntegrationTest.Infra.Persistence.Commons.Sorting`,
      },
    };
  }

  private pagingOf(): DotNetPagingTemplateModel {
    const field = (name: string, key: string, message: string): DotNetFieldMessageTemplateModel => ({
      field: name,
      key,
      message,
    });

    return {
      defaultPage: DEFAULT_PAGE,
      defaultSize: DEFAULT_SIZE,
      maxSize: MAX_SIZE,
      pageInvalid: field(PAGE_FIELD, PAGE_INVALID_MESSAGE_KEY, PAGE_INVALID_DEFAULT_MESSAGE),
      sizeInvalid: field(SIZE_FIELD, SIZE_INVALID_MESSAGE_KEY, SIZE_INVALID_DEFAULT_MESSAGE),
      sizeTooLarge: field(SIZE_FIELD, SIZE_TOO_LARGE_MESSAGE_KEY, SIZE_TOO_LARGE_DEFAULT_MESSAGE),
    };
  }

  private filterMessagesOf(): DotNetFilterMessagesTemplateModel {
    return {
      formatInvalid: FILTER_FORMAT_INVALID,
      fieldUnsupported: FILTER_FIELD_UNSUPPORTED,
      operatorUnsupported: FILTER_OPERATOR_UNSUPPORTED,
      operatorNotAllowed: FILTER_OPERATOR_NOT_ALLOWED,
      valueRequired: FILTER_VALUE_REQUIRED,
      valueNotAllowed: FILTER_VALUE_NOT_ALLOWED,
      valueInvalid: FILTER_VALUE_INVALID,
    };
  }

  private sortMessagesOf(): DotNetSortMessagesTemplateModel {
    return {
      formatInvalid: SORT_FORMAT_INVALID,
      fieldUnsupported: SORT_FIELD_UNSUPPORTED,
      directionUnsupported: SORT_DIRECTION_UNSUPPORTED,
    };
  }

  private bootstrapOf(
    rootNamespace: string,
    entities: readonly DotNetEntityTemplateModel[],
    persistence: PersistenceOption = "memory",
    transaction?: DotNetPersistenceTransactionTemplateModel,
  ): DotNetBootstrapTemplateModel {
    const bootstrap = `${rootNamespace}.Bootstrap`;
    const test = `${rootNamespace}.IntegrationTest.Bootstrap`;
    const webApiCommons = `${rootNamespace}.EntryPoint.WebApi.Commons`;
    const namespacesOf = (pick: (entity: DotNetEntityTemplateModel) => readonly string[]): readonly string[] =>
      entities.flatMap(pick);
    const conflictBody = (message: string, fieldsJson: string): string =>
      `{"code":409,"message":"${message}","fields":${fieldsJson}}`;
    const registration = (...typeArguments: readonly string[]): { readonly method: string; readonly typeArguments: string } => ({
      method: persistence === "efcore" ? "AddScoped" : REGISTRATION_METHOD,
      typeArguments: typeArguments.join(", "),
    });
    const hasAuditedEntities = entities.some((entity) => entity.audited);
    const transactionUsings = transaction === undefined ? [] : [transaction.namespace];

    return {
      rootNamespace: bootstrap,
      commonsNamespace: `${bootstrap}.Commons`,
      integrationTestRootNamespace: test,
      testCommonsNamespace: `${test}.Commons`,
      hasAuditedEntities,
      hasParentSteps: entities.some((entity) => entity.parentSteps.length > 0),
      clockNamespace: `${rootNamespace}.Core.Commons.Time`,
      timeProviderClockTypeName: "TimeProviderClock",
      programUsings: orderUsings([`${bootstrap}.Commons`, webApiCommons]),
      coreRegistrationsUsings: orderUsings([
        ...namespacesOf((entity) => [entity.namespaces.useCases]),
        ...(hasAuditedEntities ? [`${rootNamespace}.Core.Commons.Time`] : []),
      ]),
      infraPersistenceRegistrationsUsings: orderUsings([
        ...transactionUsings,
        ...namespacesOf((entity) => [
          entity.namespaces.gateways,
          entity.namespaces.persistenceProviders,
          entity.namespaces.persistenceRepositories,
        ]),
      ]),
      compositionRootTestUsings: orderUsings([
        bootstrap,
        ...transactionUsings,
        ...namespacesOf((entity) => [
          entity.namespaces.gateways,
          entity.namespaces.useCases,
          entity.namespaces.persistenceProviders,
          entity.namespaces.persistenceRepositories,
        ]),
        "Microsoft.AspNetCore.Mvc.Testing",
        "Microsoft.Extensions.DependencyInjection",
        "Xunit",
      ]),
      openApiDocumentTestUsings: orderUsings([
        "System.Text.Json",
        bootstrap,
        "Microsoft.AspNetCore.Hosting",
        "Microsoft.AspNetCore.Mvc.Testing",
        "Xunit",
      ]),
      coreRegistrations: [
        ...(hasAuditedEntities ? [
          { method: "AddSingleton", typeArguments: "TimeProvider", value: "TimeProvider.System" },
          { method: "AddSingleton", typeArguments: "IClock, TimeProviderClock" },
        ] : []),
        ...entities.flatMap(({ names, subResources }) => [
        registration(names.createUseCaseInterface, names.createUseCase),
        registration(names.getByIdUseCaseInterface, names.getByIdUseCase),
        registration(names.getPageUseCaseInterface, names.getPageUseCase),
        registration(names.updateUseCaseInterface, names.updateUseCase),
        registration(names.patchUseCaseInterface, names.patchUseCase),
        registration(names.deleteUseCaseInterface, names.deleteUseCase),
        registration(names.restoreUseCaseInterface, names.restoreUseCase),
        registration(names.getDeletedByIdUseCaseInterface, names.getDeletedByIdUseCase),
        registration(names.getDeletedPageUseCaseInterface, names.getDeletedPageUseCase),
        ...subResources.map((subResource) => registration(subResource.names.useCaseInterface, subResource.names.useCase)),
        ]),
      ],
      infraPersistenceRegistrations: [
        ...(transaction === undefined ? [] : [registration(transaction.typeName)]),
        ...entities.flatMap(({ names }) => [
          registration(names.repository),
          registration(names.createGateway, names.createProvider),
          registration(names.getByIdGateway, names.getByIdProvider),
          registration(names.getPageGateway, names.getPageProvider),
          registration(names.updateGateway, names.updateProvider),
          registration(names.deleteGateway, names.deleteProvider),
          registration(names.restoreGateway, names.restoreProvider),
          registration(names.getDeletedByIdGateway, names.getDeletedByIdProvider),
          registration(names.getDeletedPageGateway, names.getDeletedPageProvider),
        ]),
      ],
      entities: entities.map((entity) => ({
        typeName: entity.typeName,
        audited: entity.audited,
        singletonTestName: persistence === "efcore"
          ? `RegistersThe${entity.typeName}ServicesWithScopedLifetimes`
          : `RegistersThe${entity.typeName}ServicesAsSingletons`,
        roundTripTestName: `Creates${entity.typeName}ThenReadsItBack`,
        pageTestName: `Pages${entity.featureName}AfterCreatingOne`,
        sortTestName: `Sorts${entity.featureName}AfterCreatingOne`,
        sortField: entity.web.identifierJsonName,
        singletonAssertions: [
          { service: entity.names.createUseCaseInterface, implementation: entity.names.createUseCase },
          { service: entity.names.getByIdUseCaseInterface, implementation: entity.names.getByIdUseCase },
          { service: entity.names.createGateway, implementation: entity.names.createProvider },
          { service: entity.names.getByIdGateway, implementation: entity.names.getByIdProvider },
          { service: entity.names.getPageUseCaseInterface, implementation: entity.names.getPageUseCase },
          { service: entity.names.getPageGateway, implementation: entity.names.getPageProvider },
          { service: entity.names.updateUseCaseInterface, implementation: entity.names.updateUseCase },
          { service: entity.names.patchUseCaseInterface, implementation: entity.names.patchUseCase },
          { service: entity.names.deleteUseCaseInterface, implementation: entity.names.deleteUseCase },
          { service: entity.names.restoreUseCaseInterface, implementation: entity.names.restoreUseCase },
          { service: entity.names.getDeletedByIdUseCaseInterface, implementation: entity.names.getDeletedByIdUseCase },
          { service: entity.names.getDeletedPageUseCaseInterface, implementation: entity.names.getDeletedPageUseCase },
          { service: entity.names.updateGateway, implementation: entity.names.updateProvider },
          { service: entity.names.deleteGateway, implementation: entity.names.deleteProvider },
          { service: entity.names.restoreGateway, implementation: entity.names.restoreProvider },
          { service: entity.names.getDeletedByIdGateway, implementation: entity.names.getDeletedByIdProvider },
          { service: entity.names.getDeletedPageGateway, implementation: entity.names.getDeletedPageProvider },
          { service: entity.names.repository, implementation: entity.names.repository },
          ...(entity.guards === undefined ? [] : [{
            service: entity.guards.transaction.typeName,
            implementation: entity.guards.transaction.typeName,
          }]),
          ...entity.subResources.map(({ names }) => ({ service: names.useCaseInterface, implementation: names.useCase })),
        ],
        parentSteps: entity.parentSteps,
        subResources: entity.subResources.map(({ operationName, route }) => ({ operationName, route })),
        route: entity.web.route,
        sampleRouteValue: entity.web.sampleRouteValue,
        sampleBody: entity.web.sampleBody,
        createOperationName: entity.web.createOperationName,
        getByIdOperationName: entity.web.getByIdOperationName,
        getPageOperationName: entity.web.getPageOperationName,
        getDeletedByIdOperationName: entity.web.getDeletedByIdOperationName,
        getDeletedPageOperationName: entity.web.getDeletedPageOperationName,
        restoreOperationName: entity.web.restoreOperationName,
        updateOperationName: entity.web.updateOperationName,
        patchOperationName: entity.web.patchOperationName,
        deleteOperationName: entity.web.deleteOperationName,
        crudTestName: `Updates${entity.typeName}ThenDeletesIt`,
        updatedBody: entity.web.updatedBody,
        samplePageBody: entity.web.samplePageBody,
        sampleTombstoneBody: entity.web.sampleTombstoneBody,
        sampleTombstonePageBody: entity.web.sampleTombstonePageBody,
        duplicateTestName: `Rejects${entity.typeName}ThatRepeatsAnIdentifier`,
        duplicateBody: conflictBody(entity.alreadyExistsMessage, entity.uniqueness.httpDuplicateFieldsJson),
        duplicateLocalizedBody: conflictBody(entity.web.localized.alreadyExistsMessage, entity.uniqueness.httpDuplicateLocalizedFieldsJson),
        localeTag: entity.web.localized.tag,
        uniqueConflictTests: entity.uniqueness.httpConflictTests.map((test) => ({
          methodName: `Rejects${entity.typeName}ThatRepeatsAUniqueValue`,
          requestBody: test.requestBody,
          responseBody: conflictBody(entity.alreadyExistsMessage, test.fieldsJson),
        })),
      })),
      openApiDocumentPath: OPEN_API_DOCUMENT_PATH,
      openApiPathsLiteral: entities
        .flatMap((entity) => [
          entity.web.route,
          entity.web.deletedRoute,
          entity.web.deletedByIdRoute,
          entity.web.restoreRoute,
          `${entity.web.route}/{id}`,
          ...entity.subResources.map(({ route }) => route),
        ])
        .map((path) => `"${path}"`)
        .join(", "),
      ...(persistence === "efcore"
        ? {
          efCoreDbContextType: "ApplicationDbContext",
          efCoreDbContextNamespace: `${rootNamespace}.Infra.Persistence.Database`,
        }
        : {}),
    };
  }

  private webApiOf(
    rootNamespace: string,
    entities: readonly DotNetEntityTemplateModel[],
    localizationEntities: readonly LocalizationEntity[],
  ): DotNetWebApiTemplateModel {
    const webApi = `${rootNamespace}.EntryPoint.WebApi.Commons`;
    const test = `${rootNamespace}.IntegrationTest.EntryPoint.WebApi.Commons`;

    return {
      namespaces: {
        coreExceptions: `${rootNamespace}.Core.Commons.Exceptions`,
        commons: webApi,
        models: `${webApi}.Models`,
        exceptions: `${webApi}.Exceptions`,
        presenters: `${webApi}.Presenters`,
        testCommons: test,
        testExceptions: `${test}.Exceptions`,
        testPresenters: `${test}.Presenters`,
        coreFilters: `${rootNamespace}.Core.Commons.Filters`,
        corePaging: `${rootNamespace}.Core.Commons.Paging`,
        localization: `${webApi}.Localization`,
        testLocalization: `${test}.Localization`,
      },
      localization: this.localizationOf(localizationEntities),
      internalServerErrorMessageKey: INTERNAL_SERVER_ERROR_MESSAGE_KEY,
      invalidValueMessageKey: INVALID_VALUE_MESSAGE_KEY,
      invalidValueMessage: INVALID_VALUE_DEFAULT_MESSAGE,
      internalServerErrorMessage: INTERNAL_SERVER_ERROR_MESSAGE,
      unhandledExceptionLogMessage: UNHANDLED_EXCEPTION_LOG_MESSAGE,
      corsAllowedOriginsConfigurationKey: CORS_ALLOWED_ORIGINS_CONFIGURATION_KEY,
      registrationsUsings: orderUsings([
        "System.Text.Json.Serialization",
        `${webApi}.Exceptions`,
        ...entities.map((entity) => entity.namespaces.webApiEntryPoints),
        "Microsoft.AspNetCore.Builder",
        "Microsoft.AspNetCore.Http",
        "Microsoft.AspNetCore.Routing",
        "Microsoft.Extensions.Configuration",
        "Microsoft.Extensions.DependencyInjection",
      ]),
      endpointMapMethods: entities.map((entity) => entity.web.mapMethodName),
      healthLivePath: HEALTH_LIVE_PATH,
      healthReadyPath: HEALTH_READY_PATH,
      healthTestUsings: orderUsings([webApi, "Xunit"]),
      filterParser: {
        aliases: FILTER_OPERATOR_ALIASES,
        valueKinds: FILTER_VALUE_KINDS,
        messages: this.filterMessagesOf(),
      },
      sortParser: {
        directions: SORT_DIRECTION_ALIASES,
        messages: this.sortMessagesOf(),
      },
    };
  }

  private localizationOf(entities: readonly LocalizationEntity[]): DotNetLocalizationTemplateModel {
    // The generated tests exercise the first locale that is not the default one.
    const testLocale = (SUPPORTED_LOCALES.find(({ tag }) => tag !== DEFAULT_LOCALE) as { readonly tag: string }).tag;
    const sample = commonMessages(testLocale).find(({ key }) => key === IDENTIFIER_REQUIRED_MESSAGE_KEY) as {
      readonly key: string;
      readonly text: string;
    };

    return {
      defaultLocale: DEFAULT_LOCALE,
      locales: SUPPORTED_LOCALES,
      catalogs: SUPPORTED_LOCALES.map(({ tag }) => ({ tag, entries: catalogOf(tag, entities) })),
      testLocale,
      sampleKey: sample.key,
      sampleText: sample.text,
      testInternalServerErrorMessage: (commonMessages(testLocale).find(
        ({ key }) => key === INTERNAL_SERVER_ERROR_MESSAGE_KEY,
      ) as { readonly text: string }).text,
      conflictFieldKey: CONFLICT_FIELD_MESSAGE_KEY,
      conflictFieldMessage: CONFLICT_FIELD_DEFAULT_MESSAGE,
      testConflictFieldMessage: (commonMessages(testLocale).find(
        ({ key }) => key === CONFLICT_FIELD_MESSAGE_KEY,
      ) as { readonly text: string }).text,
    };
  }

  /**
   * What the catalog needs of an entity: the required attributes that contribute
   * their own key, in model order, and the conflicts of its relationships. The web
   * API does not know the persistence option, so an application that does not
   * enforce them yet carries their texts too.
   */
  private localizationEntityOf(source: ResolvedEntity): LocalizationEntity {
    const { typeName, members } = source;

    return {
      typeName,
      requiredAttributes: members
        .filter((resolved) => resolved.required && !resolved.attribute.identifier)
        .map((resolved) => ({ attribute: resolved.attribute.name, property: resolved.messageName })),
      relationshipConflicts: relationshipConflicts(source),
    };
  }

  private localizedOf(
    typeName: string,
    createViolations: readonly { readonly resolved: ResolvedAttribute }[],
  ): DotNetEntityLocalizedTemplateModel {
    const tag = (SUPPORTED_LOCALES.find((locale) => locale.tag !== DEFAULT_LOCALE) as { readonly tag: string }).tag;
    const common = new Map(commonMessages(tag).map(({ key, text }) => [key, text]));
    const commonText = (key: string): string => common.get(key) as string;

    return {
      tag,
      invalidRequestMessage: commonText(VALIDATION_MESSAGE_KEY),
      notFoundMessage: notFoundText(tag, typeName),
      missingFields: createViolations
        .map(({ resolved }) => {
          const text = resolved.attribute.identifier
            ? commonText(IDENTIFIER_REQUIRED_MESSAGE_KEY)
            : requiredText(tag, resolved.messageName);

          return `"${resolved.attribute.name}|${text}"`;
        })
        .join(", "),
      pageSizeTooLargeMessage: commonText(SIZE_TOO_LARGE_MESSAGE_KEY),
      sortFieldUnsupportedMessage: commonText(SORT_FIELD_UNSUPPORTED.key),
      alreadyExistsMessage: alreadyExistsText(tag, typeName),
      conflictFieldMessage: commonText(CONFLICT_FIELD_MESSAGE_KEY),
    };
  }

  /** Core rejects relationship cycles, so resolving a target before the entity that points to it always ends. */
  private resolveEntities(application: ApplicationModel): readonly ResolvedEntity[] {
    const planned = planRelationshipNames(application);
    const resolved = new Map<string, ResolvedEntity>();
    const resolve = (entity: Entity): ResolvedEntity => {
      const known = resolved.get(entity.name);

      if (known !== undefined) return known;

      const attributes = entity.attributes.map((attribute) => this.resolveAttribute(attribute));
      const relationships = planned
        .filter(({ entityIndex }) => application.entities[entityIndex] === entity)
        .map((names, index) => ({
          names,
          foreignKey: this.resolveForeignKey(names, index % 2 === 1),
          pointsToSecondSample: index % 2 === 1,
          target: resolve(application.entities.find(({ name }) => name === names.targetName) as Entity),
        }));
      const result: ResolvedEntity = {
        entity,
        typeName: toCSharpName(entity.name),
        featureName: toFeatureName(entity.name, entity.plural),
        // Validation guarantees exactly one identifier.
        identifier: attributes.find((candidate) => candidate.attribute.identifier) as ResolvedAttribute,
        attributes,
        members: [...attributes, ...relationships.map(({ foreignKey }) => foreignKey)],
        relationships,
      };

      resolved.set(entity.name, result);

      return result;
    };

    return application.entities.map(resolve);
  }

  /**
   * A foreign key is a member like an attribute, typed by the target's identifier.
   * Every other relationship takes the two samples in reverse, so two consecutive
   * foreign keys of one type hold different values and a generated test notices a swap.
   */
  private resolveForeignKey(names: RelationshipNames, pointsToSecondSample: boolean): ResolvedAttribute {
    const resolved: ResolvedAttribute = {
      ...this.resolveAttribute({ name: names.jsonName, type: names.identifierType, required: names.required, identifier: false }),
      propertyName: names.property,
      messageName: names.jsonName,
    };

    return !pointsToSecondSample ? resolved : {
      ...resolved,
      sampleValue: resolved.secondSampleValue,
      secondSampleValue: resolved.sampleValue,
      jsonValue: resolved.secondJsonValue,
      secondJsonValue: resolved.jsonValue,
      routeText: resolved.secondRouteText,
      secondRouteText: resolved.routeText,
    };
  }

  private bodyOf(members: readonly ResolvedAttribute[], second: boolean): string {
    return jsonObject(members, (resolved) => (second ? resolved.secondJsonValue : resolved.jsonValue));
  }

  /** The requests that store both samples of every ancestor of the entity, each after its own ancestors. */
  private parentStepsOf(
    entity: ResolvedEntity,
    visited: Set<string> = new Set(),
  ): readonly DotNetRequestStepTemplateModel[] {
    return entity.relationships.flatMap(({ target }) => {
      if (visited.has(target.typeName)) return [];

      visited.add(target.typeName);

      return [
        ...this.parentStepsOf(target, visited),
        ...[false, true].map((second) => ({
          route: collectionPath(target.typeName, target.featureName),
          body: this.bodyOf(target.members, second),
        })),
      ];
    });
  }

  private transformEntity(rootNamespace: string, source: ResolvedEntity, persistence: PersistenceOption): DotNetEntityTemplateModel {
    const { entity, typeName, featureName, identifier, attributes, members, relationships } = source;
    const namespaces = this.namespacesOf(rootNamespace, featureName);
    const identifierViolation = this.violation(typeName, identifier, "query");
    const mutable = members.filter((resolved) => resolved !== identifier);
    const sampleInitializers = this.initializers(members);
    const createViolations = members
      .filter((resolved) => resolved.required)
      .map((resolved) => ({ resolved, violation: this.violation(typeName, resolved, "command") }));

    const web = this.webOf(typeName, namespaces, attributes, members, identifier, createViolations, mutable, featureName);
    const parentSteps = this.parentStepsOf(source);

    return {
      name: entity.name,
      typeName,
      featureName,
      audited: entity.audited === true,
      namespace: namespaces.models,
      namespaces,
      names: this.namesOf(typeName),
      properties: members.map((resolved) => this.transformProperty(resolved)),
      tombstoneProperties: attributes.map((resolved) => this.transformProperty(resolved)),
      tombstoneInitializers: this.initializers(attributes),
      identifier: this.transformIdentifier(identifier),
      validationMessageKey: VALIDATION_MESSAGE_KEY,
      createViolations: createViolations.map(({ violation }) => violation),
      getByIdViolations: [identifierViolation],
      updateViolations: createViolations.map(({ violation }) => violation),
      deleteViolations: [this.violation(typeName, identifier, "command")],
      patchViolations: this.patchViolations(typeName, identifier, mutable),
      mutableProperties: mutable.map((resolved) => this.transformMutableProperty(resolved)),
      updatedInitializers: members.map((resolved) => ({
        name: resolved.propertyName,
        value: resolved === identifier ? resolved.sampleValue : resolved.secondSampleValue,
      })),
      ...this.patchTestsOf(typeName, members, identifier, mutable),
      sampleInitializers,
      auditTestInitializers: entity.audited === true
        ? [
          { name: "CreatedAt", value: "new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero)" },
          { name: "UpdatedAt", value: "new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero)" },
        ]
        : [],
      createMissingValueTests: createViolations.map(({ resolved, violation }) => ({
        methodName: `RejectsAMissing${resolved.propertyName}`,
        initializers: this.initializers(members, resolved),
        violation: this.expectation(violation),
      })),
      getByIdMissingValueTest: {
        methodName: `RejectsAMissing${identifier.propertyName}`,
        violation: this.expectation(identifierViolation),
      },
      notFound: {
        messageKey: notFoundMessageKey(typeName),
        defaultMessage: notFoundDefaultMessage(typeName),
      },
      alreadyExistsMessage: alreadyExistsMessage(typeName),
      uniqueness: this.uniquenessOf(typeName, entity, attributes, members, identifier, persistence),
      page: this.pageOf(attributes, members, identifier, this.uniqueAttributesOf(attributes, identifier)),
      web,
      parentSteps,
      subResources: relationships.map(({ names, foreignKey, pointsToSecondSample, target }) => {
        const targetBody = this.bodyOf(target.members, pointsToSecondSample);

        return subResourceModel({
          names,
          child: { typeName, names: this.namesOf(typeName), namespaces, route: web.route, tag: web.tag, mapMethodName: web.mapMethodName, parentSteps },
          parent: {
            typeName: target.typeName,
            names: this.namesOf(target.typeName),
            namespaces: this.namespacesOf(rootNamespace, target.featureName),
            identifierName: target.identifier.propertyName,
            identifierJsonName: target.identifier.attribute.name,
            sampleInitializers: target.members.map((member) => ({
              name: member.propertyName,
              value: pointsToSecondSample ? member.secondSampleValue : member.sampleValue,
            })),
            notFoundKey: notFoundMessageKey(target.typeName),
            notFoundMessage: notFoundDefaultMessage(target.typeName),
            route: collectionPath(target.typeName, target.featureName),
            steps: [
              ...this.parentStepsOf(target),
              { route: collectionPath(target.typeName, target.featureName), body: targetBody },
            ],
          },
          foreignKey: {
            inputType: `${foreignKey.baseType}?`,
            queryValue: this.valueOf("query", foreignKey.propertyName, true, foreignKey.valueType),
            violation: {
              condition: this.violation(typeName, foreignKey, "query").condition,
              field: foreignKey.attribute.name,
              messageKey: IDENTIFIER_REQUIRED_MESSAGE_KEY,
              defaultMessage: IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
            },
            sampleValue: foreignKey.sampleValue,
            routeText: foreignKey.routeText,
            secondJsonValue: foreignKey.secondJsonValue,
            secondRouteText: foreignKey.secondRouteText,
            parsed: foreignKey.valueType,
          },
          paging: this.pagingOf(),
          childSampleBody: this.bodyOf(members, false),
          childSecondBody: this.bodyOf(members, true),
          childIdentifier: { jsonName: identifier.attribute.name, routeText: identifier.routeText, secondRouteText: identifier.secondRouteText },
          validationMessageKey: VALIDATION_MESSAGE_KEY,
        });
      }),
    };
  }

  private webOf(
    typeName: string,
    namespaces: DotNetEntityNamespacesTemplateModel,
    attributes: readonly ResolvedAttribute[],
    members: readonly ResolvedAttribute[],
    identifier: ResolvedAttribute,
    createViolations: readonly { readonly resolved: ResolvedAttribute; readonly violation: DotNetViolationTemplateModel }[],
    mutable: readonly ResolvedAttribute[],
    plural?: string,
  ): DotNetEntityWebTemplateModel {
    const route = collectionPath(typeName, plural);
    const body = (valueOf: (resolved: ResolvedAttribute) => string): string => jsonObject(members, valueOf);
    const parsers = identifier.valueType ? [{ type: identifier.baseType }] : [];
    const sampleBody = body((resolved) => resolved.jsonValue);
    const tombstoneBody = `${this.bodyOf(attributes, false).slice(0, -1)},"deletedAt":"2024-01-01T00:00:00+00:00"}`;
    const bodyWith = (replacement: ResolvedAttribute, value: string): string =>
      body((resolved) => (resolved === replacement ? value : resolved.jsonValue));
    const updated = (resolved: ResolvedAttribute): string =>
      resolved === identifier ? resolved.jsonValue : resolved.secondJsonValue;
    const first = mutable[0];
    const firstOptional = mutable.find((resolved) => !resolved.required);
    const firstRequired = mutable.find((resolved) => resolved.required);
    const requiredViolation = (resolved: ResolvedAttribute): DotNetViolationTemplateModel =>
      this.violation(typeName, resolved, "command");

    return {
      route,
      tag: endpointTag(typeName, plural),
      createOperationName: createEndpointName(typeName),
      getByIdOperationName: getByIdEndpointName(typeName),
      getPageOperationName: getPageEndpointName(typeName),
      getDeletedByIdOperationName: getDeletedByIdEndpointName(typeName),
      getDeletedPageOperationName: getDeletedPageEndpointName(typeName),
      restoreOperationName: restoreEndpointName(typeName),
      updateOperationName: updateEndpointName(typeName),
      patchOperationName: patchEndpointName(typeName),
      deleteOperationName: deleteEndpointName(typeName),
      deletedRoute: deletedCollectionPath(typeName, plural),
      deletedByIdRoute: deletedByIdPath(typeName, plural),
      restoreRoute: restorePath(typeName, plural),
      mapMethodName: mapEndpointsMethodName(typeName),
      requestUsings: members.some((resolved) => resolved.attribute.type === "datetime")
        ? [namespaces.webApiCommonsPresenters]
        : [],
      identifierParsers: parsers,
      queryIdentifierValue: identifier.valueType ? "value" : "id",
      locationValue: `InvariantText.Format(model.${identifier.propertyName})`,
      identifierJsonName: identifier.attribute.name,
      sampleRouteValue: this.jsonResolver.resolveRoute(identifier.attribute.type),
      sampleBody,
      samplePageBody: `{"items":[${sampleBody}],"page":${DEFAULT_PAGE},"size":${DEFAULT_SIZE},"totalItems":1,"totalPages":1}`,
      sampleTombstoneBody: tombstoneBody,
      sampleTombstonePageBody: `{"items":[${tombstoneBody}],"page":${DEFAULT_PAGE},"size":${DEFAULT_SIZE},"totalItems":1,"totalPages":1}`,
      mistypedBody: body((resolved) =>
        resolved === identifier
          ? this.jsonResolver.resolveMistyped(resolved.attribute.type)
          : resolved.jsonValue),
      missingFields: createViolations
        .map(({ violation }) => `{"name":"${violation.field}","message":"${violation.defaultMessage}"}`)
        .join(","),
      updatedBody: body(updated),
      updateBodyWithOtherIdentifier: body((resolved) => (resolved === identifier ? resolved.secondJsonValue : updated(resolved))),
      updateMissingValueTests: mutable.some((resolved) => resolved.required)
        ? [{
          fields: mutable
            .filter((resolved) => resolved.required)
            .map((resolved) => requiredViolation(resolved))
            .map((violation) => `{"name":"${violation.field}","message":"${violation.defaultMessage}"}`)
            .join(","),
        }]
        : [],
      updateMistypedTests: first === undefined
        ? []
        : [{
          requestBody: body((resolved) => (resolved === first ? this.jsonResolver.resolveMistyped(resolved.attribute.type) : updated(resolved))),
          field: first.attribute.name,
        }],
      patchApplyTests: first === undefined
        ? []
        : [{ requestBody: `{"${first.attribute.name}":${first.secondJsonValue}}`, responseBody: bodyWith(first, first.secondJsonValue) }],
      patchClearTests: firstOptional === undefined
        ? []
        : [{ requestBody: `{"${firstOptional.attribute.name}":null}`, responseBody: bodyWith(firstOptional, "null") }],
      patchRejectNullTests: firstRequired === undefined
        ? []
        : [{
          requestBody: `{"${firstRequired.attribute.name}":null}`,
          field: firstRequired.attribute.name,
          message: requiredViolation(firstRequired).defaultMessage,
        }],
      patchEmpty: { field: PATCH_EMPTY_FIELD, message: PATCH_EMPTY_DEFAULT_MESSAGE },
      malformedIdentifierTests: parsers.map(() => ({ path: `${route}/rejected-value` })),
      invalidValueMessageKey: INVALID_VALUE_MESSAGE_KEY,
      invalidValueMessage: INVALID_VALUE_DEFAULT_MESSAGE,
      invalidRequestMessage: VALIDATION_DEFAULT_MESSAGE,
      localized: this.localizedOf(typeName, createViolations),
    };
  }

  /** The attributes the repository checks on their own: unique, not the identifier (which has its own check). */
  private uniqueAttributesOf(
    attributes: readonly ResolvedAttribute[],
    identifier: ResolvedAttribute,
  ): readonly ResolvedAttribute[] {
    return attributes.filter(
      (resolved) => resolved !== identifier && resolved.attribute.unique === true && isUniqueComparable(resolved.attribute.type),
    );
  }

  private pageOf(
    attributes: readonly ResolvedAttribute[],
    members: readonly ResolvedAttribute[],
    identifier: ResolvedAttribute,
    unique: readonly ResolvedAttribute[],
  ): DotNetPageTemplateModel {
    const field = identifier.attribute.name;
    const sortable = attributes.filter((resolved) => isSortable(resolved.attribute.type));
    // Entities that tie on an attribute must still differ on every unique one, so a unique attribute cannot be the tied one.
    const tied = sortable.find((resolved) => resolved !== identifier && !unique.includes(resolved));
    const optional = sortable.find((resolved) => !resolved.required);

    return {
      paging: this.pagingOf(),
      filterMessages: this.filterMessagesOf(),
      unsupportedFilterField: {
        key: CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY,
        message: CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE,
      },
      unsupportedSortField: {
        key: CORE_SORT_FIELD_UNSUPPORTED.key,
        message: CORE_SORT_FIELD_UNSUPPORTED.message,
      },
      sortMessages: this.sortMessagesOf(),
      sortFieldNamesLiteral: sortable.map((resolved) => `"${resolved.attribute.name}"`).join(", "),
      attributeSortTests: sortable.map((resolved) => ({
        methodName: `SortsBy${resolved.propertyName}Ascending`,
        field: resolved.attribute.name,
      })),
      tieSortTests: tied === undefined
        ? []
        : [{
          field: tied.attribute.name,
          tiedInitializers: members.map((resolved) => ({
            name: resolved.propertyName,
            value: resolved === tied ? resolved.sampleValue : resolved.secondSampleValue,
          })),
        }],
      nullSortTests: optional === undefined
        ? []
        : [{ field: optional.attribute.name, absentInitializers: this.initializers(members, optional) }],
      unknownFieldMessage: UNKNOWN_FIELD_MESSAGE,
      filterFields: attributes.map((resolved) => ({
        name: resolved.attribute.name,
        property: resolved.propertyName,
        kind: filterValueKind(resolved.attribute.type),
        operators: allowedOperators(resolved.attribute.type)
          .map((operator) => `FilterOperator.${operator}`)
          .join(", "),
      })),
      filterFieldNamesLiteral: attributes.map((resolved) => `"${resolved.attribute.name}"`).join(", "),
      queryFilterFieldNamesLiteral: members.map((resolved) => `"${resolved.attribute.name}"`).join(", "),
      persistenceFields: members.map((resolved) => ({
        name: resolved.attribute.name,
        property: resolved.propertyName,
        orderExpression: orderExpression(resolved.attribute.type, resolved.propertyName),
      })),
      ordersText: members.some((resolved) => ordersByCollation(resolved.attribute.type)),
      unexposedFieldTests: members
        .filter((resolved) => !attributes.includes(resolved))
        .map((resolved) => ({
          methodName: `RejectsAFilterAndASortOn${resolved.propertyName}`,
          field: resolved.attribute.name,
          text: resolved.routeText,
        })),
      sample: {
        field,
        value: identifier.sampleValue,
        text: identifier.routeText,
        secondValue: identifier.secondSampleValue,
        secondText: identifier.secondRouteText,
      },
      secondSampleInitializers: members.map((resolved) => ({
        name: resolved.propertyName,
        value: resolved.secondSampleValue,
      })),
      attributeFilterTests: attributes.map((resolved) => ({
        methodName: `FiltersBy${resolved.propertyName}`,
        field: resolved.attribute.name,
        text: resolved.routeText,
        value: resolved.sampleValue,
      })),
      disallowedOperator: {
        field,
        alias: disallowedOperatorAlias(identifier.attribute.type),
        text: identifier.routeText,
      },
      wrongTypeFilterTests: identifier.attribute.type === "string" ? [] : [{ field }],
    };
  }

  /**
   * What the repository checks and the tests that prove it (ADR-114). Every
   * scenario is a stored entity (the sample, with the absent attributes null)
   * and a candidate that repeats the attributes named `equal`, leaves the
   * `absent` ones null and takes the second sample for the rest; the expected
   * fields come from the same rule the repository's checks are derived from.
   */
  private uniquenessOf(
    typeName: string,
    entity: Entity,
    attributes: readonly ResolvedAttribute[],
    members: readonly ResolvedAttribute[],
    identifier: ResolvedAttribute,
    persistence: PersistenceOption,
  ): DotNetUniquenessTemplateModel {
    const memberOf = (resolved: ResolvedAttribute): UniqueMember => ({
      attribute: resolved.attribute.name,
      property: resolved.propertyName,
      required: resolved.required,
    });
    const byName = new Map(attributes.map((resolved) => [resolved.attribute.name, resolved]));
    const unique = this.uniqueAttributesOf(attributes, identifier);
    const groups = (entity.uniqueGroups ?? []).map((group) =>
      group.map((name) => byName.get(name) as ResolvedAttribute),
    );
    const checks: readonly UniqueCheck[] = [
      ...unique.map((resolved) => ({ members: [memberOf(resolved)] })),
      ...groups.map((group) => ({ members: group.map(memberOf) })),
    ];
    const identifierField = identifier.attribute.name;
    const fieldsOf = (matching: readonly ResolvedAttribute[]): readonly string[] =>
      reportedFields(identifierField, checks, new Set(matching.map((resolved) => resolved.attribute.name)));
    const candidateValue = (
      resolved: ResolvedAttribute,
      equal: readonly ResolvedAttribute[],
      absent: readonly ResolvedAttribute[],
    ): string => {
      if (absent.includes(resolved)) return "null";

      return equal.includes(resolved) ? resolved.sampleValue : resolved.secondSampleValue;
    };
    const scenario = (
      methodName: string,
      equal: readonly ResolvedAttribute[],
      absent: readonly ResolvedAttribute[] = [],
    ): DotNetUniquenessScenarioTemplateModel => ({
      methodName,
      storedInitializers: members.map((resolved) => ({
        name: resolved.propertyName,
        value: absent.includes(resolved) ? "null" : resolved.sampleValue,
      })),
      candidateInitializers: members.map((resolved) => ({
        name: resolved.propertyName,
        value: resolved === identifier ? resolved.secondSampleValue : candidateValue(resolved, equal, absent),
      })),
      fieldsLiteral: fieldsLiteral(fieldsOf(equal.filter((resolved) => !absent.includes(resolved)))),
    });
    const conflictTests = [
      ...unique.map((resolved) => scenario(`RejectsADuplicateValueOf${resolved.propertyName}`, [resolved])),
      ...groups.map((group, index) => scenario(`RejectsADuplicateGroup${index + 1}`, group)),
    ];
    // One member that is not unique on its own is repeated: no group matches, so the write is accepted.
    const partialTests = groups.flatMap((group, index) => {
      const kept = group.find((resolved) => !unique.includes(resolved));

      return kept === undefined ? [] : [scenario(`AcceptsAPartialMatchOfGroup${index + 1}`, [kept])];
    });
    const absentAttribute = unique.find((resolved) => !resolved.required);
    // An absent member keeps its group from matching, unless another repeated member is unique on its own.
    const absentGroup = groups
      .map((group, index) => ({ group, index, absent: group.find((resolved) => !resolved.required) }))
      .find(({ group, absent }) => absent !== undefined && fieldsOf(group.filter((resolved) => resolved !== absent)).length === 0);
    const acceptTests = [
      ...partialTests,
      ...(absentAttribute === undefined
        ? []
        : [scenario(`AcceptsAnAbsentValueOf${absentAttribute.propertyName}`, [absentAttribute], [absentAttribute])]),
      ...(absentGroup === undefined
        ? []
        : [scenario(`AcceptsAnAbsentMemberOfGroup${absentGroup.index + 1}`, absentGroup.group, [absentGroup.absent as ResolvedAttribute])]),
    ];
    const first = conflictTests[0];
    const tag = (SUPPORTED_LOCALES.find((locale) => locale.tag !== DEFAULT_LOCALE) as { readonly tag: string }).tag;
    const localizedField = (commonMessages(tag).find(({ key }) => key === CONFLICT_FIELD_MESSAGE_KEY) as { readonly text: string }).text;
    const jsonBody = (valueOf: (resolved: ResolvedAttribute) => string): string => jsonObject(members, valueOf);
    const fieldsJson = (fields: readonly string[], message: string): string => jsonFields(fields, message);
    const duplicateFields = fieldsOf(attributes);
    const firstEqual = [
      ...unique.map((resolved) => [resolved]),
      ...groups,
    ][0] as readonly ResolvedAttribute[] | undefined;
    const conflictRequestValue = (resolved: ResolvedAttribute): string => {
      if (resolved === identifier) return resolved.secondJsonValue;
      return firstEqual?.includes(resolved) === true ? resolved.jsonValue : resolved.secondJsonValue;
    };

    return {
      alreadyExistsMessageKey: alreadyExistsMessageKey(typeName),
      conflictFieldMessageKey: CONFLICT_FIELD_MESSAGE_KEY,
      conflictFieldMessage: CONFLICT_FIELD_DEFAULT_MESSAGE,
      identifierField,
      checks: checks.map((check) => ({
        condition: conflictCondition(check.members, persistence === "efcore" ? "others" : "activeOthers"),
        ...(persistence === "efcore" ? { queryCondition: conflictQueryCondition(check.members) } : {}),
        fieldsLiteral: fieldsLiteral(check.members.map((member) => member.attribute)),
      })),
      duplicateIdentifierFieldsLiteral: fieldsLiteral(duplicateFields),
      conflictTests,
      acceptTests,
      ownValueTests: first === undefined ? [] : [{ methodName: "AcceptsTheOwnUniqueValues" }],
      updateConflictTests: first === undefined ? [] : [{ ...first, methodName: "RejectsTheUniqueValuesOfAnotherEntity" }],
      httpConflictTests: first === undefined || firstEqual === undefined
        ? []
        : [{
          requestBody: jsonBody(conflictRequestValue),
          fieldsJson: fieldsJson(fieldsOf(firstEqual), CONFLICT_FIELD_DEFAULT_MESSAGE),
          localizedFieldsJson: fieldsJson(fieldsOf(firstEqual), localizedField),
        }],
      httpDuplicateFieldsJson: fieldsJson(duplicateFields, CONFLICT_FIELD_DEFAULT_MESSAGE),
      httpDuplicateLocalizedFieldsJson: fieldsJson(duplicateFields, localizedField),
    };
  }

  private namespacesOf(rootNamespace: string, featureName: string): DotNetEntityNamespacesTemplateModel {
    const feature = `${rootNamespace}.Core.Domains.${featureName}`;
    const persistence = `${rootNamespace}.Infra.Persistence.Domains.${featureName}`;
    const webApi = `${rootNamespace}.EntryPoint.WebApi.Domains.${featureName}`;

    return {
      commons: `${rootNamespace}.Core.Commons.Exceptions`,
      models: `${feature}.Models`,
      commands: `${feature}.Commands`,
      queries: `${feature}.Queries`,
      gateways: `${feature}.Gateways`,
      useCases: `${feature}.UseCases`,
      unitTests: `${rootNamespace}.UnitTest.Core.Domains.${featureName}.UseCases`,
      persistenceModels: `${persistence}.Models`,
      persistenceMappers: `${persistence}.Mappers`,
      persistenceRepositories: `${persistence}.Repositories`,
      persistenceProviders: `${persistence}.Providers`,
      integrationTests: `${rootNamespace}.IntegrationTest.Infra.Persistence.Domains.${featureName}.Providers`,
      webApiCommonsModels: `${rootNamespace}.EntryPoint.WebApi.Commons.Models`,
      webApiCommonsPresenters: `${rootNamespace}.EntryPoint.WebApi.Commons.Presenters`,
      webApiModels: `${webApi}.Models`,
      webApiPresenters: `${webApi}.Presenters`,
      webApiEntryPoints: `${webApi}.EntryPoints`,
      webApiTestCommons: `${rootNamespace}.IntegrationTest.EntryPoint.WebApi.Commons`,
      webApiTests: `${rootNamespace}.IntegrationTest.EntryPoint.WebApi.Domains.${featureName}.EntryPoints`,
      commonsPaging: `${rootNamespace}.Core.Commons.Paging`,
      commonsTime: `${rootNamespace}.Core.Commons.Time`,
      commonsExceptions: `${rootNamespace}.Core.Commons.Exceptions`,
      commonsFilters: `${rootNamespace}.Core.Commons.Filters`,
      persistenceCommonsFilters: `${rootNamespace}.Infra.Persistence.Commons.Filters`,
      persistenceCommonsSorting: `${rootNamespace}.Infra.Persistence.Commons.Sorting`,
    };
  }

  private namesOf(typeName: string): DotNetEntityNamesTemplateModel {
    const names = entityTypeNames(typeName);

    return {
      createCommand: names.createCommand,
      createCommandValidator: names.createCommandValidator,
      createGateway: names.createGateway,
      createGatewayFake: `FakeCreate${typeName}Gateway`,
      createUseCaseInterface: names.createUseCaseInterface,
      createUseCase: names.createUseCase,
      createUseCaseTests: `Create${typeName}UseCaseTests`,
      updateCommand: names.updateCommand,
      updateCommandValidator: names.updateCommandValidator,
      updateGateway: names.updateGateway,
      updateGatewayFake: `FakeUpdate${typeName}Gateway`,
      updateUseCaseInterface: names.updateUseCaseInterface,
      updateUseCase: names.updateUseCase,
      updateUseCaseTests: `Update${typeName}UseCaseTests`,
      patchCommand: names.patchCommand,
      patchCommandValidator: names.patchCommandValidator,
      patchUseCaseInterface: names.patchUseCaseInterface,
      patchUseCase: names.patchUseCase,
      patchUseCaseTests: `Patch${typeName}UseCaseTests`,
      patchGatewayFake: `FakePatch${typeName}Gateways`,
      deleteCommand: names.deleteCommand,
      deleteCommandValidator: names.deleteCommandValidator,
      restoreCommand: names.restoreCommand,
      restoreCommandValidator: names.restoreCommandValidator,
      deleteGateway: names.deleteGateway,
      deleteGatewayFake: `FakeDelete${typeName}Gateway`,
      restoreGateway: names.restoreGateway,
      deleteUseCaseInterface: names.deleteUseCaseInterface,
      deleteUseCase: names.deleteUseCase,
      deleteUseCaseTests: `Delete${typeName}UseCaseTests`,
      restoreUseCaseInterface: names.restoreUseCaseInterface,
      restoreUseCase: names.restoreUseCase,
      restoreUseCaseTests: `Restore${typeName}UseCaseTests`,
      updateProvider: names.updateProvider,
      updateProviderTests: `${names.updateProvider}Tests`,
      deleteProvider: names.deleteProvider,
      deleteProviderTests: `${names.deleteProvider}Tests`,
      restoreProvider: names.restoreProvider,
      restoreProviderTests: `${names.restoreProvider}Tests`,
      getDeletedByIdProvider: names.getDeletedByIdProvider,
      getDeletedByIdProviderTests: `${names.getDeletedByIdProvider}Tests`,
      getDeletedPageProvider: names.getDeletedPageProvider,
      getDeletedPageProviderTests: `${names.getDeletedPageProvider}Tests`,
      updateRequest: names.updateRequest,
      patchRequest: names.patchRequest,
      updateEndpointTests: `Update${typeName}EndpointTests`,
      patchEndpointTests: `Patch${typeName}EndpointTests`,
      deleteEndpointTests: `Delete${typeName}EndpointTests`,
      getByIdQuery: names.getByIdQuery,
      getByIdQueryValidator: names.getByIdQueryValidator,
      getPageQuery: names.getPageQuery,
      getPageQueryValidator: names.getPageQueryValidator,
      getDeletedByIdQuery: names.getDeletedByIdQuery,
      getDeletedByIdQueryValidator: names.getDeletedByIdQueryValidator,
      getDeletedPageQuery: names.getDeletedPageQuery,
      getDeletedPageQueryValidator: names.getDeletedPageQueryValidator,
      getByIdGateway: names.getByIdGateway,
      getByIdGatewayFake: `FakeGet${typeName}ByIdGateway`,
      getByIdUseCaseInterface: names.getByIdUseCaseInterface,
      getByIdUseCase: names.getByIdUseCase,
      getByIdUseCaseTests: `Get${typeName}ByIdUseCaseTests`,
      getPageGateway: names.getPageGateway,
      getPageGatewayFake: `FakeGet${typeName}PageGateway`,
      getPageUseCaseInterface: names.getPageUseCaseInterface,
      getPageUseCase: names.getPageUseCase,
      getPageUseCaseTests: `Get${typeName}PageUseCaseTests`,
      getDeletedByIdGateway: names.getDeletedByIdGateway,
      getDeletedByIdUseCaseInterface: names.getDeletedByIdUseCaseInterface,
      getDeletedByIdUseCase: names.getDeletedByIdUseCase,
      getDeletedByIdUseCaseTests: `GetDeleted${typeName}ByIdUseCaseTests`,
      getDeletedPageGateway: names.getDeletedPageGateway,
      getDeletedPageUseCaseInterface: names.getDeletedPageUseCaseInterface,
      getDeletedPageUseCase: names.getDeletedPageUseCase,
      getDeletedPageUseCaseTests: `GetDeleted${typeName}PageUseCaseTests`,
      persistenceEntity: names.persistenceEntity,
      mapper: names.mapper,
      repository: names.repository,
      createProvider: names.createProvider,
      getByIdProvider: names.getByIdProvider,
      createProviderTests: `${names.createProvider}Tests`,
      getByIdProviderTests: `${names.getByIdProvider}Tests`,
      getPageProvider: names.getPageProvider,
      getPageProviderTests: `${names.getPageProvider}Tests`,
      createRequest: names.createRequest,
      response: names.response,
      pageResponse: names.pageResponse,
      tombstoneResponse: names.tombstoneResponse,
      tombstonePageResponse: names.tombstonePageResponse,
      presenter: names.presenter,
      endpoints: names.endpoints,
      endpointGatewayFake: `Fake${typeName}Gateway`,
      createEndpointTests: `Create${typeName}EndpointTests`,
      getByIdEndpointTests: `Get${typeName}ByIdEndpointTests`,
      getPageEndpointTests: `Get${typeName}PageEndpointTests`,
    };
  }

  private resolveAttribute(attribute: Attribute): ResolvedAttribute {
    return {
      attribute,
      propertyName: toCSharpName(attribute.name),
      messageName: toCSharpName(attribute.name),
      required: attribute.required || attribute.identifier,
      baseType: this.typeResolver.resolve(attribute.type),
      valueType: this.typeResolver.isValueType(attribute.type),
      sampleValue: this.sampleResolver.resolve(attribute.type),
      jsonValue: this.jsonResolver.resolve(attribute.type),
      secondJsonValue: this.jsonResolver.resolveSecond(attribute.type),
      secondSampleValue: this.sampleResolver.resolveSecond(attribute.type),
      routeText: this.jsonResolver.resolveRoute(attribute.type),
      secondRouteText: this.jsonResolver.resolveSecondRoute(attribute.type),
      thirdSampleValue: this.sampleResolver.resolveThird(attribute.type),
      thirdJsonValue: this.jsonResolver.resolveThird(attribute.type),
      thirdRouteText: this.jsonResolver.resolveThirdRoute(attribute.type),
    };
  }

  private transformMutableProperty(resolved: ResolvedAttribute): DotNetMutablePropertyTemplateModel {
    const property = this.transformProperty(resolved);

    return {
      ...property,
      providedName: providedName(property.name),
      patchValue: mergedValue(
        property.name,
        this.valueOf("command", property.name, resolved.required, resolved.valueType),
      ),
    };
  }

  /** The identifier, a supplied null of a required value, and nothing supplied at all, in the order the validator reports them. */
  private patchViolations(
    typeName: string,
    identifier: ResolvedAttribute,
    mutable: readonly ResolvedAttribute[],
  ): readonly DotNetViolationTemplateModel[] {
    return [
      this.violation(typeName, identifier, "command"),
      ...mutable
        .filter((resolved) => resolved.required)
        .map((resolved) => {
          const violation = this.violation(typeName, resolved, "command");

          return {
            ...violation,
            condition: suppliedCondition("command", resolved.propertyName, violation.condition),
          };
        }),
      this.patchEmptyViolation(mutable),
    ];
  }

  private patchEmptyViolation(mutable: readonly ResolvedAttribute[]): DotNetViolationTemplateModel {
    return {
      condition: nothingSuppliedCondition("command", mutable.map((resolved) => resolved.propertyName)),
      field: PATCH_EMPTY_FIELD,
      messageKey: PATCH_EMPTY_MESSAGE_KEY,
      defaultMessage: PATCH_EMPTY_DEFAULT_MESSAGE,
    };
  }

  /** The inputs of the partial update unit tests, derived from the first mutable value, the optional ones and the required ones. */
  private patchTestsOf(
    typeName: string,
    attributes: readonly ResolvedAttribute[],
    identifier: ResolvedAttribute,
    mutable: readonly ResolvedAttribute[],
  ): {
    readonly patchApplyTests: readonly DotNetPatchTestTemplateModel[];
    readonly patchClearTests: readonly DotNetPatchTestTemplateModel[];
    readonly patchRejectNullTests: readonly DotNetPatchRejectionTestTemplateModel[];
    readonly patchNotFoundTests: readonly { readonly commandInitializers: readonly DotNetInitializerTemplateModel[] }[];
    readonly patchEmptyTest: DotNetPatchRejectionTestTemplateModel;
    readonly patchMissingIdentifierTest: DotNetPatchRejectionTestTemplateModel;
  } {
    const identifierInitializer = { name: identifier.propertyName, value: identifier.sampleValue };
    const supplied = (resolved: ResolvedAttribute, value: string): readonly DotNetInitializerTemplateModel[] => [
      { name: resolved.propertyName, value },
      { name: providedName(resolved.propertyName), value: "true" },
    ];
    const expected = (replaced: ResolvedAttribute, value: string): readonly DotNetInitializerTemplateModel[] =>
      attributes.map((resolved) => ({ name: resolved.propertyName, value: resolved === replaced ? value : resolved.sampleValue }));
    const first = mutable[0];
    const emptyExpectation = this.expectation(this.patchEmptyViolation(mutable));
    const identifierExpectation = this.expectation(this.violation(typeName, identifier, "command"));

    return {
      patchApplyTests: first === undefined
        ? []
        : [{
          methodName: "AppliesTheSuppliedValueAndKeepsTheRest",
          commandInitializers: [identifierInitializer, ...supplied(first, first.secondSampleValue)],
          expectedInitializers: expected(first, first.secondSampleValue),
        }],
      patchClearTests: mutable
        .filter((resolved) => !resolved.required)
        .map((resolved) => ({
          methodName: `Clears${resolved.propertyName}WhenSuppliedAsNull`,
          commandInitializers: [identifierInitializer, ...supplied(resolved, "null")],
          expectedInitializers: expected(resolved, "null"),
        })),
      patchRejectNullTests: mutable
        .filter((resolved) => resolved.required)
        .map((resolved) => ({
          methodName: `Rejects${resolved.propertyName}SuppliedAsNull`,
          commandInitializers: [identifierInitializer, ...supplied(resolved, "null")],
          violations: [this.expectation(this.violation(typeName, resolved, "command"))],
        })),
      patchNotFoundTests: first === undefined
        ? []
        : [{ commandInitializers: [identifierInitializer, ...supplied(first, first.secondSampleValue)] }],
      patchEmptyTest: {
        methodName: "RejectsAnEmptyPatch",
        commandInitializers: [identifierInitializer],
        violations: [emptyExpectation],
      },
      patchMissingIdentifierTest: first === undefined
        ? {
          methodName: `RejectsAMissing${identifier.propertyName}`,
          commandInitializers: [],
          violations: [identifierExpectation, emptyExpectation],
        }
        : {
          methodName: `RejectsAMissing${identifier.propertyName}`,
          commandInitializers: supplied(first, first.secondSampleValue),
          violations: [identifierExpectation],
        },
    };
  }

  private transformProperty(resolved: ResolvedAttribute): DotNetPropertyTemplateModel {
    const { propertyName, required, baseType, valueType, sampleValue } = resolved;

    return {
      name: propertyName,
      type: required ? baseType : `${baseType}?`,
      required,
      modifiers: required ? "public required" : "public",
      inputType: `${baseType}?`,
      commandValue: this.valueOf("command", propertyName, required, valueType),
      sampleValue,
      toEntityValue: `model.${propertyName}`,
      toModelValue: `entity.${propertyName}`,
      jsonName: resolved.attribute.name,
      primitiveType: resolved.attribute.type,
      requestConverterAttributes:
        resolved.attribute.type === "datetime" ? ["[JsonConverter(typeof(DateTimeOffsetJsonConverter))]"] : [],
      toCommandValue: `request.${propertyName}`,
      toResponseValue: `model.${propertyName}`,
    };
  }

  private transformIdentifier(resolved: ResolvedAttribute): DotNetIdentifierTemplateModel {
    return {
      name: resolved.propertyName,
      type: resolved.baseType,
      inputType: `${resolved.baseType}?`,
      queryValue: this.valueOf("query", resolved.propertyName, true, resolved.valueType),
      commandValue: this.valueOf("command", resolved.propertyName, true, resolved.valueType),
      entityValue: `entity.${resolved.propertyName}`,
      sampleValue: resolved.sampleValue,
    };
  }

  /**
   * The expression that turns the nullable input into the entity's value: a
   * required value type unwraps with `.Value`, a required string only asserts
   * non-null (validation has already rejected it otherwise), an optional input
   * is assigned as is.
   */
  private valueOf(
    source: string,
    propertyName: string,
    required: boolean,
    valueType: boolean,
  ): string {
    if (!required) return `${source}.${propertyName}`;

    return valueType ? `${source}.${propertyName}!.Value` : `${source}.${propertyName}!`;
  }

  /** Presence only: `is null` for value types, blank for strings. */
  private violation(
    typeName: string,
    resolved: ResolvedAttribute,
    source: string,
  ): DotNetViolationTemplateModel {
    const access = `${source}.${resolved.propertyName}`;
    const condition = resolved.valueType ? `${access} is null` : `string.IsNullOrWhiteSpace(${access})`;
    const field = resolved.attribute.name;

    if (resolved.attribute.identifier) {
      return {
        condition,
        field,
        messageKey: IDENTIFIER_REQUIRED_MESSAGE_KEY,
        defaultMessage: IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
      };
    }

    return {
      condition,
      field,
      messageKey: requiredMessageKey(typeName, field),
      defaultMessage: requiredDefaultMessage(resolved.messageName),
    };
  }

  private expectation(violation: DotNetViolationTemplateModel): {
    readonly field: string;
    readonly messageKey: string;
    readonly defaultMessage: string;
  } {
    return {
      field: violation.field,
      messageKey: violation.messageKey,
      defaultMessage: violation.defaultMessage,
    };
  }

  /** Every property with its sample value, `null` for the one `missing` names. */
  private initializers(
    attributes: readonly ResolvedAttribute[],
    missing?: ResolvedAttribute,
  ): readonly DotNetInitializerTemplateModel[] {
    return attributes.map((resolved) => ({
      name: resolved.propertyName,
      value: resolved === missing ? "null" : resolved.sampleValue,
    }));
  }
}
