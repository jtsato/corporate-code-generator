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
  DotNetPageTemplateModel,
  DotNetPagingTemplateModel,
  DotNetPropertyTemplateModel,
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
  endpointTag,
  getByIdEndpointName,
  getByIdPath,
  getPageEndpointName,
  mapEndpointsMethodName,
} from "../naming/RestNames.js";
import { orderUsings } from "../naming/Usings.js";
import {
  IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
  IDENTIFIER_REQUIRED_MESSAGE_KEY,
  VALIDATION_DEFAULT_MESSAGE,
  VALIDATION_MESSAGE_KEY,
  notFoundDefaultMessage,
  notFoundMessageKey,
  requiredDefaultMessage,
  requiredMessageKey,
} from "../rules/CoreMessageRules.js";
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
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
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
import { UNKNOWN_FILTER_FIELD_MESSAGE, alreadyExistsMessage } from "../rules/PersistenceMessageRules.js";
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
import { DotNetModelValidator } from "../validation/DotNetModelValidator.js";

/** An attribute with the facts every derived value needs, computed once. */
interface ResolvedAttribute {
  readonly attribute: Attribute;
  readonly propertyName: string;
  /** The identifier is always required, whatever its own flag says. */
  readonly required: boolean;
  readonly baseType: string;
  readonly valueType: boolean;
  readonly sampleValue: string;
  /** The sample's text in a JSON body. */
  readonly jsonValue: string;
  /** The second sample's C# literal. */
  readonly secondSampleValue: string;
  /** The sample's text in a path or a query. */
  readonly routeText: string;
  /** The second sample's text in a path or a query. */
  readonly secondRouteText: string;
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
  public transform(application: ApplicationModel): DotNetApplicationTemplateModel {
    this.validator.validate(application);

    // Validation guarantees the namespace is present.
    const rootNamespace = toCSharpRootNamespace(application.namespace as string);

    const entities = application.entities.map((entity) => this.transformEntity(rootNamespace, entity));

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
      infraPersistence: this.infraPersistenceOf(rootNamespace),
      webApi: this.webApiOf(
        rootNamespace,
        entities,
        application.entities.map((entity) => this.localizationEntityOf(entity)),
      ),
      bootstrap: this.bootstrapOf(rootNamespace, entities),
      entities,
    };
  }

  private coreOf(rootNamespace: string): DotNetCoreTemplateModel {
    return {
      namespaces: {
        exceptions: `${rootNamespace}.Core.Commons.Exceptions`,
        paging: `${rootNamespace}.Core.Commons.Paging`,
        filters: `${rootNamespace}.Core.Commons.Filters`,
        unitTestPaging: `${rootNamespace}.UnitTest.Core.Commons.Paging`,
      },
      paging: this.pagingOf(),
      filterOperators: FILTER_OPERATORS,
    };
  }

  private infraPersistenceOf(rootNamespace: string): DotNetInfraPersistenceTemplateModel {
    return {
      namespaces: {
        coreFilters: `${rootNamespace}.Core.Commons.Filters`,
        filters: `${rootNamespace}.Infra.Persistence.Commons.Filters`,
        testFilters: `${rootNamespace}.IntegrationTest.Infra.Persistence.Commons.Filters`,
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

  private bootstrapOf(
    rootNamespace: string,
    entities: readonly DotNetEntityTemplateModel[],
  ): DotNetBootstrapTemplateModel {
    const bootstrap = `${rootNamespace}.Bootstrap`;
    const test = `${rootNamespace}.IntegrationTest.Bootstrap`;
    const webApiCommons = `${rootNamespace}.EntryPoint.WebApi.Commons`;
    const namespacesOf = (pick: (entity: DotNetEntityTemplateModel) => readonly string[]): readonly string[] =>
      entities.flatMap(pick);
    const registration = (...typeArguments: readonly string[]): { readonly method: string; readonly typeArguments: string } => ({
      method: REGISTRATION_METHOD,
      typeArguments: typeArguments.join(", "),
    });

    return {
      rootNamespace: bootstrap,
      commonsNamespace: `${bootstrap}.Commons`,
      integrationTestRootNamespace: test,
      testCommonsNamespace: `${test}.Commons`,
      programUsings: orderUsings([`${bootstrap}.Commons`, webApiCommons]),
      coreRegistrationsUsings: orderUsings(namespacesOf((entity) => [entity.namespaces.useCases])),
      infraPersistenceRegistrationsUsings: orderUsings(namespacesOf((entity) => [
        entity.namespaces.gateways,
        entity.namespaces.persistenceProviders,
        entity.namespaces.persistenceRepositories,
      ])),
      compositionRootTestUsings: orderUsings([
        bootstrap,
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
      openApiDocumentTestUsings: orderUsings(["System.Text.Json", bootstrap, "Microsoft.AspNetCore.Mvc.Testing", "Xunit"]),
      coreRegistrations: entities.flatMap(({ names }) => [
        registration(names.createUseCaseInterface, names.createUseCase),
        registration(names.getByIdUseCaseInterface, names.getByIdUseCase),
        registration(names.getPageUseCaseInterface, names.getPageUseCase),
      ]),
      infraPersistenceRegistrations: entities.flatMap(({ names }) => [
        registration(names.repository),
        registration(names.createGateway, names.createProvider),
        registration(names.getByIdGateway, names.getByIdProvider),
        registration(names.getPageGateway, names.getPageProvider),
      ]),
      entities: entities.map((entity) => ({
        typeName: entity.typeName,
        singletonTestName: `RegistersThe${entity.typeName}ServicesAsSingletons`,
        roundTripTestName: `Creates${entity.typeName}ThenReadsItBack`,
        pageTestName: `Pages${entity.typeName}sAfterCreatingOne`,
        singletonAssertions: [
          { service: entity.names.createUseCaseInterface, implementation: entity.names.createUseCase },
          { service: entity.names.getByIdUseCaseInterface, implementation: entity.names.getByIdUseCase },
          { service: entity.names.createGateway, implementation: entity.names.createProvider },
          { service: entity.names.getByIdGateway, implementation: entity.names.getByIdProvider },
          { service: entity.names.getPageUseCaseInterface, implementation: entity.names.getPageUseCase },
          { service: entity.names.getPageGateway, implementation: entity.names.getPageProvider },
          { service: entity.names.repository, implementation: entity.names.repository },
        ],
        route: entity.web.route,
        sampleRouteValue: entity.web.sampleRouteValue,
        sampleBody: entity.web.sampleBody,
        createOperationName: entity.web.createOperationName,
        getByIdOperationName: entity.web.getByIdOperationName,
        getPageOperationName: entity.web.getPageOperationName,
        samplePageBody: entity.web.samplePageBody,
      })),
      openApiDocumentPath: OPEN_API_DOCUMENT_PATH,
      openApiPathsLiteral: entities
        .flatMap((entity) => [entity.web.route, getByIdPath(entity.typeName)])
        .map((path) => `"${path}"`)
        .join(", "),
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
        localization: `${webApi}.Localization`,
        testLocalization: `${test}.Localization`,
      },
      localization: this.localizationOf(localizationEntities),
      internalServerErrorMessageKey: INTERNAL_SERVER_ERROR_MESSAGE_KEY,
      invalidValueMessageKey: INVALID_VALUE_MESSAGE_KEY,
      invalidValueMessage: INVALID_VALUE_DEFAULT_MESSAGE,
      internalServerErrorMessage: INTERNAL_SERVER_ERROR_MESSAGE,
      unhandledExceptionLogMessage: UNHANDLED_EXCEPTION_LOG_MESSAGE,
      registrationsUsings: orderUsings([
        "System.Text.Json.Serialization",
        `${webApi}.Exceptions`,
        ...entities.map((entity) => entity.namespaces.webApiEntryPoints),
        "Microsoft.AspNetCore.Builder",
        "Microsoft.AspNetCore.Http",
        "Microsoft.AspNetCore.Routing",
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
    };
  }

  /** What the catalog needs of an entity: the required attributes that contribute their own key, in model order. */
  private localizationEntityOf(entity: Entity): LocalizationEntity {
    return {
      typeName: toCSharpName(entity.name),
      requiredAttributes: entity.attributes
        .map((attribute) => this.resolveAttribute(attribute))
        .filter((resolved) => resolved.required && !resolved.attribute.identifier)
        .map((resolved) => ({ attribute: resolved.attribute.name, property: resolved.propertyName })),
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
            : requiredText(tag, resolved.propertyName);

          return `"${resolved.attribute.name}|${text}"`;
        })
        .join(", "),
      pageSizeTooLargeMessage: commonText(SIZE_TOO_LARGE_MESSAGE_KEY),
    };
  }

  private transformEntity(rootNamespace: string, entity: Entity): DotNetEntityTemplateModel {
    const typeName = toCSharpName(entity.name);
    const featureName = toFeatureName(typeName);
    const namespaces = this.namespacesOf(rootNamespace, featureName);
    const attributes = entity.attributes.map((attribute) => this.resolveAttribute(attribute));
    // Validation guarantees exactly one identifier.
    const identifier = attributes.find((resolved) => resolved.attribute.identifier) as ResolvedAttribute;
    const identifierViolation = this.violation(typeName, identifier, "query");
    const sampleInitializers = this.initializers(attributes);
    const createViolations = attributes
      .filter((resolved) => resolved.required)
      .map((resolved) => ({ resolved, violation: this.violation(typeName, resolved, "command") }));

    return {
      name: entity.name,
      typeName,
      featureName,
      namespace: namespaces.models,
      namespaces,
      names: this.namesOf(typeName),
      properties: attributes.map((resolved) => this.transformProperty(resolved)),
      identifier: this.transformIdentifier(identifier),
      validationMessageKey: VALIDATION_MESSAGE_KEY,
      createViolations: createViolations.map(({ violation }) => violation),
      getByIdViolations: [identifierViolation],
      sampleInitializers,
      createMissingValueTests: createViolations.map(({ resolved, violation }) => ({
        methodName: `RejectsAMissing${resolved.propertyName}`,
        initializers: this.initializers(attributes, resolved),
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
      page: this.pageOf(attributes, identifier),
      web: this.webOf(rootNamespace, typeName, namespaces, attributes, identifier, createViolations),
    };
  }

  private webOf(
    rootNamespace: string,
    typeName: string,
    namespaces: DotNetEntityNamespacesTemplateModel,
    attributes: readonly ResolvedAttribute[],
    identifier: ResolvedAttribute,
    createViolations: readonly { readonly resolved: ResolvedAttribute; readonly violation: DotNetViolationTemplateModel }[],
  ): DotNetEntityWebTemplateModel {
    const route = collectionPath(typeName);
    const body = (valueOf: (resolved: ResolvedAttribute) => string): string =>
      `{${attributes.map((resolved) => `"${resolved.attribute.name}":${valueOf(resolved)}`).join(",")}}`;
    const parsers = identifier.valueType ? [{ type: identifier.baseType }] : [];
    const sampleBody = body((resolved) => resolved.jsonValue);

    return {
      route,
      tag: endpointTag(typeName),
      createOperationName: createEndpointName(typeName),
      getByIdOperationName: getByIdEndpointName(typeName),
      getPageOperationName: getPageEndpointName(typeName),
      mapMethodName: mapEndpointsMethodName(typeName),
      requestUsings: attributes.some((resolved) => resolved.attribute.type === "datetime")
        ? [namespaces.webApiCommonsPresenters]
        : [],
      identifierParsers: parsers,
      queryIdentifierValue: identifier.valueType ? "value" : "id",
      locationValue: `InvariantText.Format(model.${identifier.propertyName})`,
      identifierJsonName: identifier.attribute.name,
      sampleRouteValue: this.jsonResolver.resolveRoute(identifier.attribute.type),
      sampleBody,
      samplePageBody: `{"items":[${sampleBody}],"page":${DEFAULT_PAGE},"size":${DEFAULT_SIZE},"totalItems":1,"totalPages":1}`,
      mistypedBody: body((resolved) =>
        resolved === identifier
          ? this.jsonResolver.resolveMistyped(resolved.attribute.type)
          : resolved.jsonValue),
      missingFields: createViolations
        .map(({ violation }) => `{"name":"${violation.field}","message":"${violation.defaultMessage}"}`)
        .join(","),
      malformedIdentifierTests: parsers.map(() => ({ path: `${route}/rejected-value` })),
      invalidValueMessageKey: INVALID_VALUE_MESSAGE_KEY,
      invalidValueMessage: INVALID_VALUE_DEFAULT_MESSAGE,
      invalidRequestMessage: VALIDATION_DEFAULT_MESSAGE,
      localized: this.localizedOf(typeName, createViolations),
    };
  }

  private pageOf(
    attributes: readonly ResolvedAttribute[],
    identifier: ResolvedAttribute,
  ): DotNetPageTemplateModel {
    const field = identifier.attribute.name;

    return {
      paging: this.pagingOf(),
      filterMessages: this.filterMessagesOf(),
      unsupportedFilterField: {
        key: CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY,
        message: CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE,
      },
      unknownFilterFieldMessage: UNKNOWN_FILTER_FIELD_MESSAGE,
      filterFields: attributes.map((resolved) => ({
        name: resolved.attribute.name,
        property: resolved.propertyName,
        kind: filterValueKind(resolved.attribute.type),
        operators: allowedOperators(resolved.attribute.type)
          .map((operator) => `FilterOperator.${operator}`)
          .join(", "),
      })),
      filterFieldNamesLiteral: attributes.map((resolved) => `"${resolved.attribute.name}"`).join(", "),
      sample: {
        field,
        value: identifier.sampleValue,
        text: identifier.routeText,
        secondValue: identifier.secondSampleValue,
        secondText: identifier.secondRouteText,
      },
      secondSampleInitializers: attributes.map((resolved) => ({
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
      commonsFilters: `${rootNamespace}.Core.Commons.Filters`,
      persistenceCommonsFilters: `${rootNamespace}.Infra.Persistence.Commons.Filters`,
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
      getByIdQuery: names.getByIdQuery,
      getByIdQueryValidator: names.getByIdQueryValidator,
      getPageQuery: names.getPageQuery,
      getPageQueryValidator: names.getPageQueryValidator,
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
      required: attribute.required || attribute.identifier,
      baseType: this.typeResolver.resolve(attribute.type),
      valueType: this.typeResolver.isValueType(attribute.type),
      sampleValue: this.sampleResolver.resolve(attribute.type),
      jsonValue: this.jsonResolver.resolve(attribute.type),
      secondSampleValue: this.sampleResolver.resolveSecond(attribute.type),
      routeText: this.jsonResolver.resolveRoute(attribute.type),
      secondRouteText: this.jsonResolver.resolveSecondRoute(attribute.type),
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
      defaultMessage: requiredDefaultMessage(resolved.propertyName),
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
