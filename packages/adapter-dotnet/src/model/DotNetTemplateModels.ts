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
