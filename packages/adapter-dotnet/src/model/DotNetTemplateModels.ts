export interface DotNetPropertyTemplateModel {
  readonly name: string;
  /** Full C# type, including the `?` of an optional attribute. */
  readonly type: string;
  readonly required: boolean;
  /** `public required` or `public`; templates print it without deciding anything. */
  readonly modifiers: string;
  /** The type of the same property on a command: always `T?`, so Core never parses. */
  readonly inputType: string;
  /** How the entity initializer reads this property from `command`, for example `command.Balance!.Value`. */
  readonly commandValue: string;
  /** A fixed C# literal of this property's type, for the generated unit tests. */
  readonly sampleValue: string;
  /** How the mapper reads this property from `model`, for example `model.Balance`. */
  readonly toEntityValue: string;
  /** How the mapper reads this property from `entity`, for example `entity.Balance`. */
  readonly toModelValue: string;
  /** The JSON member name of this property in a request and a response: the model's attribute name. */
  readonly jsonName: string;
  /** Attribute lines a request property needs besides its name; at most one, empty for most types. */
  readonly requestConverterAttributes: readonly string[];
  /** How the presenter reads this property from `request`, for example `request.Balance`. */
  readonly toCommandValue: string;
  /** How the presenter reads this property from `model`, for example `model.Balance`. */
  readonly toResponseValue: string;
}

export interface DotNetViolationTemplateModel {
  /** C# condition under which the validator reports this violation. */
  readonly condition: string;
  /** The model's attribute name, never a value. */
  readonly field: string;
  readonly messageKey: string;
  readonly defaultMessage: string;
}

export interface DotNetViolationExpectationTemplateModel {
  readonly field: string;
  readonly messageKey: string;
  readonly defaultMessage: string;
}

export interface DotNetInitializerTemplateModel {
  readonly name: string;
  readonly value: string;
}

export interface DotNetMissingValueTestTemplateModel {
  readonly methodName: string;
  /** Every property, with `null` for the one the test leaves out. */
  readonly initializers: readonly DotNetInitializerTemplateModel[];
  readonly violation: DotNetViolationExpectationTemplateModel;
}

export interface DotNetIdentifierTemplateModel {
  readonly name: string;
  /** Non-nullable C# type, as the gateway receives it. */
  readonly type: string;
  /** `T?`, as the query declares it. */
  readonly inputType: string;
  /** How the use case reads the identifier from `query`, for example `query.Id!.Value`. */
  readonly queryValue: string;
  /** How the repository reads the identifier from a persistence entity, for example `entity.Id`. */
  readonly entityValue: string;
  readonly sampleValue: string;
}

export interface DotNetEntityNamespacesTemplateModel {
  readonly commons: string;
  readonly models: string;
  readonly commands: string;
  readonly queries: string;
  readonly gateways: string;
  readonly useCases: string;
  readonly unitTests: string;
  readonly persistenceModels: string;
  readonly persistenceMappers: string;
  readonly persistenceRepositories: string;
  readonly persistenceProviders: string;
  readonly integrationTests: string;
  readonly webApiCommonsModels: string;
  readonly webApiCommonsPresenters: string;
  readonly webApiModels: string;
  readonly webApiPresenters: string;
  readonly webApiEntryPoints: string;
  readonly webApiTestCommons: string;
  readonly webApiTests: string;
}

export interface DotNetEntityNamesTemplateModel {
  readonly createCommand: string;
  readonly createCommandValidator: string;
  readonly createGateway: string;
  readonly createGatewayFake: string;
  readonly createUseCaseInterface: string;
  readonly createUseCase: string;
  readonly createUseCaseTests: string;
  readonly getByIdQuery: string;
  readonly getByIdQueryValidator: string;
  readonly getByIdGateway: string;
  readonly getByIdGatewayFake: string;
  readonly getByIdUseCaseInterface: string;
  readonly getByIdUseCase: string;
  readonly getByIdUseCaseTests: string;
  readonly persistenceEntity: string;
  readonly mapper: string;
  readonly repository: string;
  readonly createProvider: string;
  readonly getByIdProvider: string;
  readonly createProviderTests: string;
  readonly getByIdProviderTests: string;
  readonly createRequest: string;
  readonly response: string;
  readonly presenter: string;
  readonly endpoints: string;
  readonly endpointGatewayFake: string;
  readonly createEndpointTests: string;
  readonly getByIdEndpointTests: string;
}

export interface DotNetIdentifierParserTemplateModel {
  /** The C# type the presenter parses the route text into, for example `Guid`. */
  readonly type: string;
}

export interface DotNetMalformedIdentifierTestTemplateModel {
  /** The request path carrying a value no identifier of the type accepts. */
  readonly path: string;
}

export interface DotNetEntityWebTemplateModel {
  /** The collection route, for example `/wallets`. */
  readonly route: string;
  readonly tag: string;
  readonly createOperationName: string;
  readonly getByIdOperationName: string;
  readonly mapMethodName: string;
  /** Namespaces the create request imports besides the JSON serialization one; at most one. */
  readonly requestUsings: readonly string[];
  /** The route-text parser of a non-string identifier; empty for a string identifier. */
  readonly identifierParsers: readonly DotNetIdentifierParserTemplateModel[];
  /** What the query takes as the identifier: `value` after a parse, `id` for a string. */
  readonly queryIdentifierValue: string;
  /** How the presenter turns the identifier of `model` into route text. */
  readonly locationValue: string;
  /** The model's attribute name of the identifier: the field a rejected value is reported under. */
  readonly identifierJsonName: string;
  /** The route text of the identifier's sample value. */
  readonly sampleRouteValue: string;
  /** The request and response body of the sample entity. */
  readonly sampleBody: string;
  /** The same body with a value of the wrong type for the identifier. */
  readonly mistypedBody: string;
  /** The `fields` entries (without brackets) a request with no values is rejected with. */
  readonly missingFields: string;
  /** One test per non-string identifier: a path no identifier of that type parses from. */
  readonly malformedIdentifierTests: readonly DotNetMalformedIdentifierTestTemplateModel[];
  readonly invalidValueMessageKey: string;
  readonly invalidValueMessage: string;
  /** The message every validation failure carries, which the response repeats. */
  readonly invalidRequestMessage: string;
}

export interface DotNetEntityTemplateModel {
  readonly name: string;
  readonly typeName: string;
  readonly featureName: string;
  /** Namespace of the domain model; the other namespaces are in `namespaces`. */
  readonly namespace: string;
  readonly namespaces: DotNetEntityNamespacesTemplateModel;
  readonly names: DotNetEntityNamesTemplateModel;
  readonly properties: readonly DotNetPropertyTemplateModel[];
  readonly identifier: DotNetIdentifierTemplateModel;
  /** Message key of the ValidationException every validation failure throws. */
  readonly validationMessageKey: string;
  /** Presence violations of the create command, in model order. */
  readonly createViolations: readonly DotNetViolationTemplateModel[];
  /** The identifier violation of the get-by-id query. */
  readonly getByIdViolations: readonly DotNetViolationTemplateModel[];
  /** Every property with its sample value: the input of the happy-path create test. */
  readonly sampleInitializers: readonly DotNetInitializerTemplateModel[];
  readonly createMissingValueTests: readonly DotNetMissingValueTestTemplateModel[];
  readonly getByIdMissingValueTest: {
    readonly methodName: string;
    readonly violation: DotNetViolationExpectationTemplateModel;
  };
  readonly notFound: {
    readonly messageKey: string;
    readonly defaultMessage: string;
  };
  /** Message of the failure reported when the identifier is already stored. */
  readonly alreadyExistsMessage: string;
  readonly web: DotNetEntityWebTemplateModel;
}

export interface DotNetWebApiNamespacesTemplateModel {
  /** Namespace of the shared Core exception contract. */
  readonly coreExceptions: string;
  /** Namespace of the web API registrations (`AddWebApi`, `UseWebApi`, `MapWebApi`). */
  readonly commons: string;
  readonly models: string;
  readonly exceptions: string;
  readonly presenters: string;
  readonly testCommons: string;
  readonly testExceptions: string;
  readonly testPresenters: string;
}

export interface DotNetWebApiTemplateModel {
  readonly namespaces: DotNetWebApiNamespacesTemplateModel;
  readonly invalidValueMessageKey: string;
  readonly invalidValueMessage: string;
  readonly internalServerErrorMessage: string;
  readonly unhandledExceptionLogMessage: string;
  /** What `WebApiRegistrations` imports, `System` first, then ordinal, without duplicates. */
  readonly registrationsUsings: readonly string[];
  /** The `Map<Entity>Endpoints` method of every entity, in model order. */
  readonly endpointMapMethods: readonly string[];
}

export interface DotNetRegistrationTemplateModel {
  /** The service collection method, for example `AddSingleton`. */
  readonly method: string;
  /** What goes between the angle brackets, for example `ICreateWalletUseCase, CreateWalletUseCase`. */
  readonly typeArguments: string;
}

export interface DotNetSingletonAssertionTemplateModel {
  /** The type the service is requested as. */
  readonly service: string;
  /** The type the container must construct for it. */
  readonly implementation: string;
}

export interface DotNetBootstrapEntityTemplateModel {
  readonly typeName: string;
  readonly singletonTestName: string;
  readonly roundTripTestName: string;
  readonly singletonAssertions: readonly DotNetSingletonAssertionTemplateModel[];
  /** The collection route, for example `/wallets`. */
  readonly route: string;
  /** The route text of the identifier's sample value. */
  readonly sampleRouteValue: string;
  /** The request and response body of the sample entity. */
  readonly sampleBody: string;
  readonly createOperationName: string;
  readonly getByIdOperationName: string;
}

export interface DotNetBootstrapTemplateModel {
  /** Root namespace (and assembly name) of the Bootstrap project. */
  readonly rootNamespace: string;
  /** Namespace of the registrations Bootstrap declares for Core and Infra.Persistence. */
  readonly commonsNamespace: string;
  /** Root namespace (and assembly name) of the IntegrationTest.Bootstrap project. */
  readonly integrationTestRootNamespace: string;
  /** Namespace of the IntegrationTest.Bootstrap tests. */
  readonly testCommonsNamespace: string;
  readonly programUsings: readonly string[];
  readonly coreRegistrationsUsings: readonly string[];
  readonly infraPersistenceRegistrationsUsings: readonly string[];
  readonly compositionRootTestUsings: readonly string[];
  readonly openApiDocumentTestUsings: readonly string[];
  /** The `AddCore` registrations, in entity order. */
  readonly coreRegistrations: readonly DotNetRegistrationTemplateModel[];
  /** The `AddInfraPersistence` registrations, in entity order. */
  readonly infraPersistenceRegistrations: readonly DotNetRegistrationTemplateModel[];
  readonly entities: readonly DotNetBootstrapEntityTemplateModel[];
  readonly openApiDocumentPath: string;
  /** The C# collection expression elements listing every path of the OpenAPI document, in route order. */
  readonly openApiPathsLiteral: string;
}

export interface DotNetApplicationTemplateModel {
  readonly rootNamespace: string;
  /** Namespace of the shared Core exception contract. */
  readonly commonsNamespace: string;
  /** Root namespace (and assembly name) of the UnitTest.Core project. */
  readonly unitTestRootNamespace: string;
  /** Root namespace (and assembly name) of the Infra.Persistence project. */
  readonly infraPersistenceRootNamespace: string;
  /** Root namespace (and assembly name) of the IntegrationTest.Infra.Persistence project. */
  readonly integrationTestRootNamespace: string;
  /** Root namespace (and assembly name) of the EntryPoint.WebApi project. */
  readonly webApiRootNamespace: string;
  /** Root namespace (and assembly name) of the IntegrationTest.EntryPoint.WebApi project. */
  readonly webApiIntegrationTestRootNamespace: string;
  /** Root namespace (and assembly name) of the Bootstrap project. */
  readonly bootstrapRootNamespace: string;
  /** Root namespace (and assembly name) of the IntegrationTest.Bootstrap project. */
  readonly bootstrapIntegrationTestRootNamespace: string;
  /** What the shared web API files (error contract, parsing, registrations, test host) render from. */
  readonly webApi: DotNetWebApiTemplateModel;
  /** What the Bootstrap project and its integration tests render from. */
  readonly bootstrap: DotNetBootstrapTemplateModel;
  readonly entities: readonly DotNetEntityTemplateModel[];
}

export interface DotNetSolutionFolderTemplateModel {
  /** Solution folder path with leading and trailing slash, for example `/src/main/`. */
  readonly name: string;
  readonly projects: readonly string[];
}

export interface DotNetSolutionTemplateModel {
  readonly folders: readonly DotNetSolutionFolderTemplateModel[];
}
