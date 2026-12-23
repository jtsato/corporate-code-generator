import type { PrimitiveType } from "@corporate-code-generator/core";

import type { EntityTypeNames } from "../naming/GeneratedTypeNames.js";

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
  /** The semantic type, for the persistence mapping. */
  readonly primitiveType: PrimitiveType;
  /** Attribute lines a request property needs besides its name; at most one, empty for most types. */
  readonly requestConverterAttributes: readonly string[];
  /** How the presenter reads this property from `request`, for example `request.Balance`. */
  readonly toCommandValue: string;
  /** How the presenter reads this property from `model`, for example `model.Balance`. */
  readonly toResponseValue: string;
}

/** An attribute a client can change: everything but the identifier. */
export interface DotNetMutablePropertyTemplateModel extends DotNetPropertyTemplateModel {
  /** The flag of a partial update command that says the client supplied this attribute, for example `BalanceProvided`. */
  readonly providedName: string;
  /** What the merged entity takes for this attribute, for example `command.BalanceProvided ? command.Balance!.Value : current.Balance`. */
  readonly patchValue: string;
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
  /** How a use case reads the identifier from `command`, for example `command.Id!.Value`. */
  readonly commandValue: string;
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
  /** Namespace of the shared paging types of Core. */
  readonly commonsPaging: string;
  /** Namespace of the Core clock port used only by audited entities. */
  readonly commonsTime: string;
  readonly commonsExceptions: string;
  /** Namespace of the shared filter types of Core. */
  readonly commonsFilters: string;
  /** Namespace of the shared in-memory filter of Infra.Persistence. */
  readonly persistenceCommonsFilters: string;
  /** Namespace of the shared in-memory sort of Infra.Persistence. */
  readonly persistenceCommonsSorting: string;
}

export interface DotNetEntityNamesTemplateModel {
  readonly createCommand: string;
  readonly createCommandValidator: string;
  readonly createGateway: string;
  readonly createGatewayFake: string;
  readonly createUseCaseInterface: string;
  readonly createUseCase: string;
  readonly createUseCaseTests: string;
  readonly updateCommand: string;
  readonly updateCommandValidator: string;
  readonly updateGateway: string;
  readonly updateGatewayFake: string;
  readonly updateUseCaseInterface: string;
  readonly updateUseCase: string;
  readonly updateUseCaseTests: string;
  readonly patchCommand: string;
  readonly patchCommandValidator: string;
  readonly patchUseCaseInterface: string;
  readonly patchUseCase: string;
  readonly patchUseCaseTests: string;
  readonly patchGatewayFake: string;
  readonly deleteCommand: string;
  readonly deleteCommandValidator: string;
  readonly restoreCommand: string;
  readonly restoreCommandValidator: string;
  readonly deleteGateway: string;
  readonly deleteGatewayFake: string;
  readonly restoreGateway: string;
  readonly deleteUseCaseInterface: string;
  readonly deleteUseCase: string;
  readonly deleteUseCaseTests: string;
  readonly restoreUseCaseInterface: string;
  readonly restoreUseCase: string;
  readonly restoreUseCaseTests: string;
  readonly updateProvider: string;
  readonly updateProviderTests: string;
  readonly deleteProvider: string;
  readonly deleteProviderTests: string;
  readonly restoreProvider: string;
  readonly restoreProviderTests: string;
  readonly getDeletedByIdProvider: string;
  readonly getDeletedByIdProviderTests: string;
  readonly getDeletedPageProvider: string;
  readonly getDeletedPageProviderTests: string;
  readonly updateRequest: string;
  readonly patchRequest: string;
  readonly updateEndpointTests: string;
  readonly patchEndpointTests: string;
  readonly deleteEndpointTests: string;
  readonly getByIdQuery: string;
  readonly getByIdQueryValidator: string;
  readonly getPageQuery: string;
  readonly getPageQueryValidator: string;
  readonly getDeletedByIdQuery: string;
  readonly getDeletedByIdQueryValidator: string;
  readonly getDeletedPageQuery: string;
  readonly getDeletedPageQueryValidator: string;
  readonly getByIdGateway: string;
  readonly getByIdGatewayFake: string;
  readonly getByIdUseCaseInterface: string;
  readonly getByIdUseCase: string;
  readonly getByIdUseCaseTests: string;
  readonly getPageGateway: string;
  readonly getPageGatewayFake: string;
  readonly getPageUseCaseInterface: string;
  readonly getPageUseCase: string;
  readonly getPageUseCaseTests: string;
  readonly getDeletedByIdGateway: string;
  readonly getDeletedByIdUseCaseInterface: string;
  readonly getDeletedByIdUseCase: string;
  readonly getDeletedByIdUseCaseTests: string;
  readonly getDeletedPageGateway: string;
  readonly getDeletedPageUseCaseInterface: string;
  readonly getDeletedPageUseCase: string;
  readonly getDeletedPageUseCaseTests: string;
  readonly persistenceEntity: string;
  readonly mapper: string;
  readonly repository: string;
  readonly createProvider: string;
  readonly getByIdProvider: string;
  readonly createProviderTests: string;
  readonly getByIdProviderTests: string;
  readonly getPageProvider: string;
  readonly getPageProviderTests: string;
  readonly createRequest: string;
  readonly response: string;
  readonly pageResponse: string;
  readonly tombstoneResponse: string;
  readonly tombstonePageResponse: string;
  readonly presenter: string;
  readonly endpoints: string;
  readonly endpointGatewayFake: string;
  readonly createEndpointTests: string;
  readonly getByIdEndpointTests: string;
  readonly getPageEndpointTests: string;
}

export interface DotNetIdentifierParserTemplateModel {
  /** The C# type the presenter parses the route text into, for example `Guid`. */
  readonly type: string;
}

export interface DotNetMalformedIdentifierTestTemplateModel {
  /** The request path carrying a value no identifier of the type accepts. */
  readonly path: string;
}

/** A request body and the response body it is answered with. */
export interface DotNetBodyExchangeTemplateModel {
  readonly requestBody: string;
  readonly responseBody: string;
}

/** A request body a field of which is rejected, with the field and the message the response carries. */
export interface DotNetRejectedBodyTemplateModel {
  readonly requestBody: string;
  readonly field: string;
  readonly message: string;
}

/** The test inputs of a partial update command: initializers of the command, and of the entity it must produce or the violations it must raise. */
export interface DotNetPatchTestTemplateModel {
  readonly methodName: string;
  readonly commandInitializers: readonly DotNetInitializerTemplateModel[];
  readonly expectedInitializers: readonly DotNetInitializerTemplateModel[];
}

export interface DotNetPatchRejectionTestTemplateModel {
  readonly methodName: string;
  readonly commandInitializers: readonly DotNetInitializerTemplateModel[];
  readonly violations: readonly DotNetViolationExpectationTemplateModel[];
}

export interface DotNetEntityWebTemplateModel {
  /** The collection route, for example `/wallets`. */
  readonly route: string;
  readonly tag: string;
  readonly createOperationName: string;
  readonly getByIdOperationName: string;
  readonly getPageOperationName: string;
  readonly getDeletedByIdOperationName: string;
  readonly getDeletedPageOperationName: string;
  readonly restoreOperationName: string;
  readonly updateOperationName: string;
  readonly patchOperationName: string;
  readonly deleteOperationName: string;
  readonly deletedRoute: string;
  readonly deletedByIdRoute: string;
  readonly restoreRoute: string;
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
  /** The page of the sample entity alone, as the get-page endpoint answers with default paging. */
  readonly samplePageBody: string;
  readonly sampleTombstoneBody: string;
  readonly sampleTombstonePageBody: string;
  /** The same body with a value of the wrong type for the identifier. */
  readonly mistypedBody: string;
  /** The `fields` entries (without brackets) a request with no values is rejected with. */
  readonly missingFields: string;
  /** The sample entity with the second sample values and the first sample identifier: what a replacement answers. */
  readonly updatedBody: string;
  /** The replacement body sent with the second sample identifier, which the path identifier must override. */
  readonly updateBodyWithOtherIdentifier: string;
  /** One test when a replacement has a required value besides the identifier: the `fields` entries of `{}`. At most one. */
  readonly updateMissingValueTests: readonly { readonly fields: string }[];
  /** One test when an entity has a value besides the identifier: that value with the wrong type. At most one. */
  readonly updateMistypedTests: readonly { readonly requestBody: string; readonly field: string }[];
  /** One test when an entity has a value besides the identifier: its first one is supplied. At most one. */
  readonly patchApplyTests: readonly DotNetBodyExchangeTemplateModel[];
  /** One test when an entity has an optional value: the first one is supplied as null. At most one. */
  readonly patchClearTests: readonly DotNetBodyExchangeTemplateModel[];
  /** One test when an entity has a required value besides the identifier: it is supplied as null. At most one. */
  readonly patchRejectNullTests: readonly DotNetRejectedBodyTemplateModel[];
  /** The field and the message an empty partial update is rejected with. */
  readonly patchEmpty: { readonly field: string; readonly message: string };
  /** One test per non-string identifier: a path no identifier of that type parses from. */
  readonly malformedIdentifierTests: readonly DotNetMalformedIdentifierTestTemplateModel[];
  readonly invalidValueMessageKey: string;
  readonly invalidValueMessage: string;
  /** The message every validation failure carries, which the response repeats. */
  readonly invalidRequestMessage: string;
  /** What the same failures say in the non-default locale the generated tests exercise (ADR-109). */
  readonly localized: DotNetEntityLocalizedTemplateModel;
}

export interface DotNetEntityLocalizedTemplateModel {
  /** The locale tag the texts below are in. */
  readonly tag: string;
  readonly invalidRequestMessage: string;
  readonly notFoundMessage: string;
  /** C# string literals, comma-separated, each `<field>|<message>`: what a request with no values is rejected with. */
  readonly missingFields: string;
  /** The text of the size-above-the-maximum violation. */
  readonly pageSizeTooLargeMessage: string;
  /** The text of the unsupported-sort-field violation. */
  readonly sortFieldUnsupportedMessage: string;
  /** The text of the conflict failure, and of each conflicting field of it. */
  readonly alreadyExistsMessage: string;
  readonly conflictFieldMessage: string;
}

/** One uniqueness check of the repository: a condition over `others` and `candidate`, and the fields it reports. */
export interface DotNetUniquenessCheckTemplateModel {
  readonly condition: string;
  /** EF Core expression over the IQueryable `others` sequence. */
  readonly queryCondition?: string;
  /** The C# string literals of the reported fields, comma-separated. */
  readonly fieldsLiteral: string;
}

/** A pair of stored and candidate entities and what a write of the candidate does. */
export interface DotNetUniquenessScenarioTemplateModel {
  readonly methodName: string;
  /** The entity that is stored first. */
  readonly storedInitializers: readonly DotNetInitializerTemplateModel[];
  /** The entity that is written next. */
  readonly candidateInitializers: readonly DotNetInitializerTemplateModel[];
  /** The fields the conflict reports, as C# string literals; empty for a scenario that is accepted. */
  readonly fieldsLiteral: string;
}

/** What an HTTP duplicate sends and expects: the second request body and the 409 body in both locales. */
export interface DotNetUniquenessHttpTestTemplateModel {
  readonly requestBody: string;
  /** The `fields` array of the response, in JSON. */
  readonly fieldsJson: string;
  readonly localizedFieldsJson: string;
}

export interface DotNetUniquenessTemplateModel {
  /** Key and default text of the conflict, and of each conflicting field. */
  readonly alreadyExistsMessageKey: string;
  readonly conflictFieldMessageKey: string;
  readonly conflictFieldMessage: string;
  /** The model name of the identifier, reported when a create repeats it. */
  readonly identifierField: string;
  /** One check per unique attribute and per composite group, in declaration order. */
  readonly checks: readonly DotNetUniquenessCheckTemplateModel[];
  /** What a create of the sample entity twice reports: the identifier and every unique field. */
  readonly duplicateIdentifierFieldsLiteral: string;
  /** One scenario per unique attribute and per group: written second, it is rejected. */
  readonly conflictTests: readonly DotNetUniquenessScenarioTemplateModel[];
  /** Scenarios that look like a conflict and are accepted: a partial group match and absent values. */
  readonly acceptTests: readonly DotNetUniquenessScenarioTemplateModel[];
  /** One test when the entity has a check: replacing the sample entity with its own values is accepted. At most one. */
  readonly ownValueTests: readonly { readonly methodName: string }[];
  /** One test when the entity has a check: the first conflict scenario written as an update. At most one. */
  readonly updateConflictTests: readonly DotNetUniquenessScenarioTemplateModel[];
  /** One test when the entity has a check: the first conflict scenario over HTTP. At most one. */
  readonly httpConflictTests: readonly DotNetUniquenessHttpTestTemplateModel[];
  /** The expectation of a repeated sample body over HTTP. */
  readonly httpDuplicateFieldsJson: string;
  readonly httpDuplicateLocalizedFieldsJson: string;
}

/** A key and its default text; never a value from a request. */
export interface DotNetMessageTemplateModel {
  readonly key: string;
  readonly message: string;
}

/** A message and the field it is reported under. */
export interface DotNetFieldMessageTemplateModel extends DotNetMessageTemplateModel {
  readonly field: string;
}

export interface DotNetPagingTemplateModel {
  readonly defaultPage: number;
  readonly defaultSize: number;
  readonly maxSize: number;
  readonly pageInvalid: DotNetFieldMessageTemplateModel;
  readonly sizeInvalid: DotNetFieldMessageTemplateModel;
  readonly sizeTooLarge: DotNetFieldMessageTemplateModel;
}

export interface DotNetFilterMessagesTemplateModel {
  readonly formatInvalid: DotNetMessageTemplateModel;
  readonly fieldUnsupported: DotNetMessageTemplateModel;
  readonly operatorUnsupported: DotNetMessageTemplateModel;
  readonly operatorNotAllowed: DotNetMessageTemplateModel;
  readonly valueRequired: DotNetMessageTemplateModel;
  readonly valueNotAllowed: DotNetMessageTemplateModel;
  readonly valueInvalid: DotNetMessageTemplateModel;
}

export interface DotNetSortMessagesTemplateModel {
  readonly formatInvalid: DotNetMessageTemplateModel;
  readonly fieldUnsupported: DotNetMessageTemplateModel;
  readonly directionUnsupported: DotNetMessageTemplateModel;
}

export interface DotNetSortDirectionAliasTemplateModel {
  readonly alias: string;
  /** The `SortDirection` member the alias stands for. */
  readonly direction: string;
}

/** A sort on an attribute that ties: a second entity with the same value of it and another identifier. */
export interface DotNetTieSortTestTemplateModel {
  readonly field: string;
  /** The sample's initializers with the identifier of the second sample. */
  readonly tiedInitializers: readonly DotNetInitializerTemplateModel[];
}

/** A sort on an optional attribute: an entity that has no value of it. */
export interface DotNetNullSortTestTemplateModel {
  readonly field: string;
  /** The sample's initializers with the optional attribute absent. */
  readonly absentInitializers: readonly DotNetInitializerTemplateModel[];
}

export interface DotNetFilterFieldTemplateModel {
  /** The model's attribute name: what a filter names the field by. */
  readonly name: string;
  /** The generated property the in-memory repository reads. */
  readonly property: string;
  /** The `FilterValueKind` member the web API parses the value into. */
  readonly kind: string;
  /** The operators the field allows, as C# `FilterOperator.X` members joined by commas. */
  readonly operators: string;
}

/** A filter on the identifier, and a second one that matches the second sample entity. */
export interface DotNetFilterSampleTemplateModel {
  readonly field: string;
  /** C# literal of the first sample value. */
  readonly value: string;
  /** Query text of the first sample value. */
  readonly text: string;
  /** C# literal of the second sample value. */
  readonly secondValue: string;
  /** Query text of the second sample value. */
  readonly secondText: string;
}

export interface DotNetAttributeFilterTestTemplateModel {
  readonly methodName: string;
  readonly field: string;
  readonly text: string;
  readonly value: string;
}

export interface DotNetDisallowedOperatorTestTemplateModel {
  readonly field: string;
  /** An operator alias the field does not allow. */
  readonly alias: string;
  readonly text: string;
}

export interface DotNetPersistenceFieldTemplateModel {
  readonly name: string;
  readonly property: string;
  /** What a sort of the relational repository orders by, over an entity named `value`. */
  readonly orderExpression: string;
}

export interface DotNetPageTemplateModel {
  readonly paging: DotNetPagingTemplateModel;
  readonly filterMessages: DotNetFilterMessagesTemplateModel;
  /** What Core reports for a filter on a field the entity does not have. */
  readonly unsupportedFilterField: DotNetMessageTemplateModel;
  /** What Core reports for a sort on a field the entity does not have. */
  readonly unsupportedSortField: DotNetMessageTemplateModel;
  readonly sortMessages: DotNetSortMessagesTemplateModel;
  /** The C# elements of the set of sort field names, for example `"id", "balance"`. */
  readonly sortFieldNamesLiteral: string;
  /** One test per sortable attribute: a sort on it is passed to the gateway ascending. */
  readonly attributeSortTests: readonly { readonly methodName: string; readonly field: string }[];
  /** One test when an entity has a sortable value besides the identifier: equal values keep the order of a page. At most one. */
  readonly tieSortTests: readonly DotNetTieSortTestTemplateModel[];
  /** One test when an entity has an optional value: an absent value sorts last in both directions. At most one. */
  readonly nullSortTests: readonly DotNetNullSortTestTemplateModel[];
  /** What an in-memory repository fails with for a field the entity does not have. */
  readonly unknownFieldMessage: string;
  /** Every attribute a filter may name, in model order. */
  readonly filterFields: readonly DotNetFilterFieldTemplateModel[];
  /** The C# elements of the set of filter field names, for example `"id", "balance"`. */
  readonly filterFieldNamesLiteral: string;
  /** The set of the page query: the filter fields and the foreign keys, which only a sub-resource filters by. */
  readonly queryFilterFieldNamesLiteral: string;
  /** Every field a repository reads: the filter fields and the foreign keys. */
  readonly persistenceFields: readonly DotNetPersistenceFieldTemplateModel[];
  /** Whether a sort of the relational repository needs the collation that compares character codes. */
  readonly ordersText: boolean;
  /** One test per foreign key: the REST contract does not filter or sort by it. */
  readonly unexposedFieldTests: readonly { readonly methodName: string; readonly field: string; readonly text: string }[];
  readonly sample: DotNetFilterSampleTemplateModel;
  /** Every property with its second sample value: a second entity that differs from the sample entity. */
  readonly secondSampleInitializers: readonly DotNetInitializerTemplateModel[];
  /** One test per attribute: an equality filter on the attribute's sample value. */
  readonly attributeFilterTests: readonly DotNetAttributeFilterTestTemplateModel[];
  readonly disallowedOperator: DotNetDisallowedOperatorTestTemplateModel;
  /** One test when the identifier is not text: a value of the wrong type. At most one. */
  readonly wrongTypeFilterTests: readonly { readonly field: string }[];
}

/** A POST a generated test sends before the request it is about. */
export interface DotNetRequestStepTemplateModel {
  readonly route: string;
  readonly body: string;
}

/** The records of one parent, `GET /customers/{id}/orders`: everything its Core types, endpoint and tests render from. */
export interface DotNetSubResourceTemplateModel {
  readonly typeName: string;
  readonly childNames: DotNetEntityNamesTemplateModel;
  readonly namespaces: DotNetEntityNamespacesTemplateModel;
  readonly names: {
    readonly query: string;
    readonly queryValidator: string;
    readonly useCaseInterface: string;
    readonly useCase: string;
    readonly useCaseTests: string;
    readonly endpointTests: string;
    readonly relationshipTests: string;
  };
  readonly route: string;
  readonly tag: string;
  readonly operationName: string;
  readonly handlerName: string;
  readonly presenterMethod: string;
  readonly childRoute: string;
  readonly mapMethodName: string;
  /** What must be stored before a sample of the child. */
  readonly childParentSteps: readonly DotNetRequestStepTemplateModel[];
  readonly invalidRequestMessage: string;
  readonly invalidValueMessage: string;
  readonly property: string;
  readonly field: string;
  readonly inputType: string;
  /** How the use case reads the parent's identifier, for example `query.CustomerId!.Value`. */
  readonly queryValue: string;
  readonly violations: readonly DotNetViolationTemplateModel[];
  readonly validationMessageKey: string;
  readonly paging: DotNetPagingTemplateModel;
  readonly sampleValue: string;
  readonly samplePath: string;
  readonly otherSamplePath: string;
  /** One test when the parent's identifier is not text. */
  readonly malformedIdentifierTests: readonly { readonly path: string; readonly field: string }[];
  readonly parent: {
    readonly typeName: string;
    readonly names: DotNetEntityNamesTemplateModel;
    readonly namespaces: DotNetEntityNamespacesTemplateModel;
    readonly identifierName: string;
    readonly sampleInitializers: readonly DotNetInitializerTemplateModel[];
    readonly notFoundKey: string;
    readonly notFoundMessage: string;
    readonly path: string;
    readonly steps: readonly DotNetRequestStepTemplateModel[];
  };
  readonly childSampleBody: string;
  readonly childSecondBody: string;
  readonly childIdentifierJsonName: string;
  readonly childPath: string;
  readonly childSampleText: string;
  readonly childSecondText: string;
  readonly movedPatchBody: string;
  readonly nullPatchBody: string;
  /** Exactly one of the two is non-empty: an optional parent is removed, a required one is kept. */
  readonly clearTests: readonly { readonly methodName: string }[];
  readonly rejectNullTests: readonly { readonly methodName: string; readonly message: string }[];
}

/** The gate the guarded providers of the application share. */
export interface DotNetPersistenceTransactionTemplateModel {
  readonly typeName: string;
  readonly namespace: string;
  readonly testNamespace: string;
}

/** The repository of another entity that a guarded provider reads. */
export interface DotNetGuardRepositoryTemplateModel {
  readonly typeName: string;
  readonly field: string;
  readonly namespace: string;
}

/** The parent records a provider test stores first: both samples, so every sample of the child finds its parent. */
export interface DotNetParentStoreTemplateModel {
  readonly repository: DotNetGuardRepositoryTemplateModel;
  readonly entityType: string;
  readonly modelsNamespace: string;
  readonly records: readonly (readonly DotNetInitializerTemplateModel[])[];
}

/** What the provider tests of an entity need besides its own repository. Empty for a plain provider. */
export interface DotNetProviderTestGuardsTemplateModel {
  readonly parentStores: readonly DotNetParentStoreTemplateModel[];
  /** The records of every ancestor, those without a parent first: a database rejects a child without them. */
  readonly ancestorRecords?: readonly { readonly entityType: string; readonly modelsNamespace: string; readonly initializers: readonly DotNetInitializerTemplateModel[] }[];
  readonly writeUsings: readonly string[];
  /** The last arguments of a create, update or restore provider. */
  readonly writeArguments: string;
  readonly deleteUsings: readonly string[];
  /** The last arguments of a delete provider. */
  readonly deleteArguments: string;
}

/** A check of a guarded provider: when `condition` holds, the provider throws with this message. */
export interface DotNetRelationshipCheckTemplateModel {
  readonly condition: string;
  readonly messageKey: string;
  readonly message: string;
}

/** What the providers of an entity check to keep an active child with an active parent (ADR-135). */
export interface DotNetRelationshipGuardsTemplateModel {
  readonly transaction: DotNetPersistenceTransactionTemplateModel;
  readonly parentRepositories: readonly DotNetGuardRepositoryTemplateModel[];
  /** The checks of a create, an update and a restore, in the order they run. Empty when the entity is no child. */
  readonly parentChecks: readonly (DotNetRelationshipCheckTemplateModel & {
    readonly restoreCondition: string;
    readonly restoreMessageKey: string;
    readonly restoreMessage: string;
  })[];
  /** The identifier the writes lock first, on their own row; none where one gate serializes every write. */
  readonly ownLocks: readonly string[];
  /** The parent rows a write locks next, one entry per table, in the lock order of the application. */
  readonly parentLocks: readonly { readonly field: string; readonly identifiers: string; readonly restoreIdentifiers: string }[];
  readonly childRepositories: readonly DotNetGuardRepositoryTemplateModel[];
  /** The checks of a deletion, in the order they run. Empty when the entity is no parent. */
  readonly childChecks: readonly DotNetRelationshipCheckTemplateModel[];
  /** The foreign keys the database keeps behind the checks, in declaration order. */
  readonly foreignKeys: readonly { readonly property: string; readonly targetType: string }[];
  /** One repository method per foreign key of the entity. */
  readonly foreignKeyLookups: readonly { readonly methodName: string; readonly property: string; readonly type: string }[];
  readonly tests: DotNetProviderTestGuardsTemplateModel;
}

export interface DotNetExpectedMessageTemplateModel {
  readonly messageKey: string;
  readonly message: string;
  readonly localizedMessage: string;
}

/** The provider tests and the HTTP tests of the rules between a child and one parent. */
export interface DotNetRelationshipGuardTestTemplateModel {
  readonly names: { readonly providerTests: string; readonly raceTests: string; readonly httpTests: string };
  readonly foreignKey: string;
  /** The last arguments of the guarded providers in the tests that run on a database. */
  readonly writeServices: string;
  readonly deleteServices: string;
  /** Whether a write of the child and one of the parent lock the same third record, so a wrong lock order can deadlock. */
  readonly sharesAParentRecord: boolean;
  readonly transaction: DotNetPersistenceTransactionTemplateModel;
  readonly child: {
    readonly typeName: string;
    readonly names: EntityTypeNames;
    readonly repository: DotNetGuardRepositoryTemplateModel;
    readonly identifierValue: string;
    /** A child of the parent under test. */
    readonly initializers: readonly DotNetInitializerTemplateModel[];
    /** The same child, of a parent that always exists. */
    readonly otherInitializers: readonly DotNetInitializerTemplateModel[];
    readonly route: string;
    readonly path: string;
    readonly body: string;
    readonly otherBody: string;
    /** Moves the child to the parent under test. */
    readonly patchBody: string;
    readonly notFoundMessage: string;
  };
  readonly parent: {
    readonly typeName: string;
    readonly names: EntityTypeNames;
    readonly coreModelsNamespace: string;
    readonly modelsNamespace: string;
    readonly identifierName: string;
    readonly providersNamespace: string;
    readonly audited: boolean;
    readonly repository: DotNetGuardRepositoryTemplateModel;
    readonly identifierValue: string;
    readonly initializers: readonly DotNetInitializerTemplateModel[];
    readonly route: string;
    readonly path: string;
    readonly body: string;
  };
  readonly parentStores: readonly DotNetParentStoreTemplateModel[];
  readonly parentSteps: readonly DotNetRequestStepTemplateModel[];
  readonly usings: readonly string[];
  readonly writeArguments: string;
  readonly deleteArguments: string;
  readonly localeTag: string;
  readonly missingParent: DotNetExpectedMessageTemplateModel;
  readonly hasChildren: DotNetExpectedMessageTemplateModel;
  readonly deletedParent: DotNetExpectedMessageTemplateModel;
}

export interface DotNetEntityTemplateModel {
  readonly name: string;
  readonly typeName: string;
  readonly featureName: string;
  /** Whether this entity opts into server-managed creation and update timestamps. */
  readonly audited: boolean;
  /** Namespace of the domain model; the other namespaces are in `namespaces`. */
  readonly namespace: string;
  readonly namespaces: DotNetEntityNamespacesTemplateModel;
  readonly names: DotNetEntityNamesTemplateModel;
  /** Set only for the EF Core integration-test variant. */
  readonly repositoryTestMode?: "efcore";
  readonly repositoryFactory?: string;
  readonly repositoryTestCommonsNamespace?: string;
  /** The attributes in model order, then the foreign key of every relationship. */
  readonly properties: readonly DotNetPropertyTemplateModel[];
  /** The attributes alone: a tombstone does not expose the foreign keys. */
  readonly tombstoneProperties: readonly DotNetPropertyTemplateModel[];
  readonly tombstoneInitializers: readonly DotNetInitializerTemplateModel[];
  /** What must be stored before a sample of this entity: both samples of every ancestor. Empty without relationships. */
  readonly parentSteps: readonly DotNetRequestStepTemplateModel[];
  /** One read-only collection per relationship of this entity. */
  readonly subResources: readonly DotNetSubResourceTemplateModel[];
  /** Set when the persistence option enforces relationships and the entity takes part in one. */
  readonly guards?: DotNetRelationshipGuardsTemplateModel;
  /** Set together with `guards`: one per relationship of the entity. */
  readonly guardTests?: readonly DotNetRelationshipGuardTestTemplateModel[];
  readonly identifier: DotNetIdentifierTemplateModel;
  /** Message key of the ValidationException every validation failure throws. */
  readonly validationMessageKey: string;
  /** Presence violations of the create command, in model order. */
  readonly createViolations: readonly DotNetViolationTemplateModel[];
  /** The identifier violation of the get-by-id query. */
  readonly getByIdViolations: readonly DotNetViolationTemplateModel[];
  /** Presence violations of the update command: those of the create command. */
  readonly updateViolations: readonly DotNetViolationTemplateModel[];
  /** The identifier violation of the delete command. */
  readonly deleteViolations: readonly DotNetViolationTemplateModel[];
  /** Violations of the partial update command: the identifier, a supplied null of a required value, and nothing supplied. */
  readonly patchViolations: readonly DotNetViolationTemplateModel[];
  /** Every property but the identifier, in model order. */
  readonly mutableProperties: readonly DotNetMutablePropertyTemplateModel[];
  /** Every property with its second sample value except the identifier, which keeps its first: the replacement of the sample entity. */
  readonly updatedInitializers: readonly DotNetInitializerTemplateModel[];
  /** One test when an entity has a value besides the identifier: the first one is supplied and the rest are kept. At most one. */
  readonly patchApplyTests: readonly DotNetPatchTestTemplateModel[];
  /** One test per optional value: it is supplied as null and cleared. */
  readonly patchClearTests: readonly DotNetPatchTestTemplateModel[];
  /** One test per required value besides the identifier: it is supplied as null and rejected. */
  readonly patchRejectNullTests: readonly DotNetPatchRejectionTestTemplateModel[];
  /** One test when an entity has a value besides the identifier: a patch of an entity that is not stored. At most one. */
  readonly patchNotFoundTests: readonly { readonly commandInitializers: readonly DotNetInitializerTemplateModel[] }[];
  readonly patchEmptyTest: DotNetPatchRejectionTestTemplateModel;
  readonly patchMissingIdentifierTest: DotNetPatchRejectionTestTemplateModel;
  /** Every property with its sample value: the input of the happy-path create test. */
  readonly sampleInitializers: readonly DotNetInitializerTemplateModel[];
  /** Fixed server-managed timestamps used by generated persistence fixtures. */
  readonly auditTestInitializers: readonly DotNetInitializerTemplateModel[];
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
  readonly uniqueness: DotNetUniquenessTemplateModel;
  readonly page: DotNetPageTemplateModel;
  readonly web: DotNetEntityWebTemplateModel;
}

export interface DotNetCoreNamespacesTemplateModel {
  /** Namespace of the shared Core exception contract. */
  readonly exceptions: string;
  readonly paging: string;
  readonly filters: string;
  readonly unitTestPaging: string;
  readonly unitTestExceptions: string;
}

export interface DotNetCoreTemplateModel {
  readonly namespaces: DotNetCoreNamespacesTemplateModel;
  readonly timeNamespace: string;
  readonly clockTypeName: string;
  readonly paging: DotNetPagingTemplateModel;
  /** The members of `FilterOperator`, in declaration order. */
  readonly filterOperators: readonly string[];
  /** The members of `SortDirection`, in declaration order. */
  readonly sortDirections: readonly string[];
}

export interface DotNetInfraPersistenceNamespacesTemplateModel {
  /** Namespace of the shared Core filter types. */
  readonly coreFilters: string;
  readonly filters: string;
  readonly testFilters: string;
  /** Namespace of the shared Core paging types. */
  readonly corePaging: string;
  readonly sorting: string;
  readonly testSorting: string;
}

export interface DotNetInfraPersistenceTemplateModel {
  readonly namespaces: DotNetInfraPersistenceNamespacesTemplateModel;
  /** Set when a provider of the application is guarded. */
  readonly transaction?: DotNetPersistenceTransactionTemplateModel;
}

export interface DotNetFilterAliasTemplateModel {
  readonly alias: string;
  /** The `FilterOperator` member the alias stands for. */
  readonly operator: string;
}

export interface DotNetFilterParserTemplateModel {
  readonly aliases: readonly DotNetFilterAliasTemplateModel[];
  /** The members of `FilterValueKind`, in declaration order. */
  readonly valueKinds: readonly string[];
  readonly messages: DotNetFilterMessagesTemplateModel;
}

export interface DotNetSortParserTemplateModel {
  readonly directions: readonly DotNetSortDirectionAliasTemplateModel[];
  readonly messages: DotNetSortMessagesTemplateModel;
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
  /** Namespace of the shared Core filter types. */
  readonly coreFilters: string;
  /** Namespace of the shared Core paging types. */
  readonly corePaging: string;
  /** Namespace of the locale negotiation and the message catalog. */
  readonly localization: string;
  readonly testLocalization: string;
}

export interface DotNetLocaleTemplateModel {
  /** The locale tag, as `Content-Language` carries it. */
  readonly tag: string;
  /** The primary subtag a requested tag is collapsed to. */
  readonly language: string;
}

export interface DotNetLocalizedEntryTemplateModel {
  readonly key: string;
  readonly text: string;
}

export interface DotNetLocaleCatalogTemplateModel {
  readonly tag: string;
  readonly entries: readonly DotNetLocalizedEntryTemplateModel[];
}

export interface DotNetLocalizationTemplateModel {
  readonly defaultLocale: string;
  readonly locales: readonly DotNetLocaleTemplateModel[];
  readonly catalogs: readonly DotNetLocaleCatalogTemplateModel[];
  /** The locale the generated tests request besides the default one. */
  readonly testLocale: string;
  /** A catalog key every locale has, and the text it has in the test locale. */
  readonly sampleKey: string;
  readonly sampleText: string;
  /** What the 500 response says in the test locale. */
  readonly testInternalServerErrorMessage: string;
  /** The key of a conflicting field, its default text and its text in the test locale. */
  readonly conflictFieldKey: string;
  readonly conflictFieldMessage: string;
  readonly testConflictFieldMessage: string;
}

export interface DotNetWebApiTemplateModel {
  readonly namespaces: DotNetWebApiNamespacesTemplateModel;
  readonly localization: DotNetLocalizationTemplateModel;
  readonly internalServerErrorMessageKey: string;
  readonly invalidValueMessageKey: string;
  readonly invalidValueMessage: string;
  readonly internalServerErrorMessage: string;
  readonly unhandledExceptionLogMessage: string;
  /** Configuration key containing the runtime CORS allowlist. */
  readonly corsAllowedOriginsConfigurationKey: string;
  /** What `WebApiRegistrations` imports, `System` first, then ordinal, without duplicates. */
  readonly registrationsUsings: readonly string[];
  /** The `Map<Entity>Endpoints` method of every entity, in model order. */
  readonly endpointMapMethods: readonly string[];
  /** The liveness probe path `MapHealthEndpoints` maps. */
  readonly healthLivePath: string;
  /** The readiness probe path `MapHealthEndpoints` maps. */
  readonly healthReadyPath: string;
  /** What `HealthEndpointTests` imports, `System` first, then ordinal, without duplicates. */
  readonly healthTestUsings: readonly string[];
  readonly filterParser: DotNetFilterParserTemplateModel;
  readonly sortParser: DotNetSortParserTemplateModel;
}

export interface DotNetRegistrationTemplateModel {
  /** The service collection method, for example `AddSingleton`. */
  readonly method: string;
  /** What goes between the angle brackets, for example `ICreateWalletUseCase, CreateWalletUseCase`. */
  readonly typeArguments: string;
  /** Optional constructor/factory argument for registrations such as TimeProvider.System. */
  readonly value?: string;
}

export interface DotNetSingletonAssertionTemplateModel {
  /** The type the service is requested as. */
  readonly service: string;
  /** The type the container must construct for it. */
  readonly implementation: string;
}

export interface DotNetBootstrapEntityTemplateModel {
  readonly typeName: string;
  readonly audited: boolean;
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
  readonly getPageOperationName: string;
  readonly getDeletedByIdOperationName: string;
  readonly getDeletedPageOperationName: string;
  readonly restoreOperationName: string;
  readonly updateOperationName: string;
  readonly patchOperationName: string;
  readonly deleteOperationName: string;
  readonly pageTestName: string;
  readonly sortTestName: string;
  /** The field the sort test sorts by: the identifier. */
  readonly sortField: string;
  readonly crudTestName: string;
  /** What a replacement of the sample entity sends and answers. */
  readonly updatedBody: string;
  /** The page of the sample entity alone, as the get-page endpoint answers with default paging. */
  readonly samplePageBody: string;
  readonly sampleTombstoneBody: string;
  readonly sampleTombstonePageBody: string;
  readonly duplicateTestName: string;
  /** The 409 body of the sample entity created twice, in the default locale and in the test locale. */
  readonly duplicateBody: string;
  readonly duplicateLocalizedBody: string;
  /** The locale tag the localized body is requested in. */
  readonly localeTag: string;
  /** One test when the entity has a uniqueness check: another entity that repeats a unique value is rejected. At most one. */
  readonly uniqueConflictTests: readonly DotNetBootstrapUniqueConflictTestTemplateModel[];
  readonly parentSteps: readonly DotNetRequestStepTemplateModel[];
  readonly subResources: readonly { readonly operationName: string; readonly route: string }[];
}

export interface DotNetBootstrapUniqueConflictTestTemplateModel {
  readonly methodName: string;
  readonly requestBody: string;
  readonly responseBody: string;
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
  readonly hasAuditedEntities: boolean;
  /** Whether a test stores a parent first, and so needs the helper that does it. */
  readonly hasParentSteps: boolean;
  readonly clockNamespace: string;
  readonly timeProviderClockTypeName: string;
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
  /** Test factory selected by the persistence option. */
  readonly webApplicationFactory?: string;
  readonly efCoreDbContextType?: string;
  readonly efCoreDbContextNamespace?: string;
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
  /** What the shared Core files (paging and filter contracts and their tests) render from. */
  readonly core: DotNetCoreTemplateModel;
  /** What the shared Infra.Persistence files (the in-memory filter and its tests) render from. */
  readonly infraPersistence: DotNetInfraPersistenceTemplateModel;
  /** What the shared web API files (error contract, parsing, registrations, test host) render from. */
  readonly webApi: DotNetWebApiTemplateModel;
  /** What the Bootstrap project and its integration tests render from. */
  readonly bootstrap: DotNetBootstrapTemplateModel;
  readonly entities: readonly DotNetEntityTemplateModel[];
}

export interface DotNetReadmeModuleTemplateModel {
  readonly id: string;
  readonly responsibility: string;
  readonly dependsOn: readonly string[];
}

export interface DotNetReadmeEndpointTemplateModel {
  readonly operationName: string;
  readonly method: string;
  readonly path: string;
  readonly purpose: string;
}

export interface DotNetReadmeEntityTemplateModel {
  readonly name: string;
  readonly endpoints: readonly DotNetReadmeEndpointTemplateModel[];
}

export interface DotNetReadmeApiTemplateModel {
  readonly entities: readonly DotNetReadmeEntityTemplateModel[];
  readonly collectionContract: string;
  readonly errorContract: string;
  readonly locales: readonly string[];
  readonly conflictContract?: string;
}

export interface DotNetReadmeHostTemplateModel {
  readonly healthChecks: readonly { readonly path: string; readonly purpose: string }[];
  readonly openApiPath: string;
  readonly openApiEnvironment: string;
  readonly corsPolicy: string;
}

export interface DotNetReadmeContainerTemplateModel {
  readonly imageReference: string;
  readonly port: number;
  readonly healthPath: string;
  readonly buildCommand: string;
  readonly composeCommand: string;
}

export interface DotNetReadmeCiTemplateModel {
  readonly workflowPath: string;
  readonly auditMode: string;
  readonly auditLevel: string;
  readonly blockingAuditCodes: readonly string[];
}

/** Render-ready documentation for the selected .NET modules only. */
export interface DotNetReadmeRelationshipsTemplateModel {
  readonly schemaSteps: readonly (readonly string[])[];
  /** The variable the race tests read. Absent when no relationship has a race test. */
  readonly raceTestVariable?: string;
}

export interface DotNetReadmeTemplateModel {
  readonly applicationName: string;
  readonly solutionFile: string;
  readonly sdkVersion: string;
  readonly targetFramework: string;
  readonly languageVersion: string;
  readonly scope: string;
  readonly modules: readonly DotNetReadmeModuleTemplateModel[];
  readonly requirements: readonly string[];
  readonly commands?: {
    readonly restore: string;
    readonly build: string;
    readonly test: string;
    readonly run?: string;
  };
  readonly persistence?: string;
  /** Set for relationships in a database: what an existing one needs, and how the race tests run. */
  readonly relationships?: DotNetReadmeRelationshipsTemplateModel;
  readonly api?: DotNetReadmeApiTemplateModel;
  readonly host?: DotNetReadmeHostTemplateModel;
  readonly container?: DotNetReadmeContainerTemplateModel;
  readonly ci?: DotNetReadmeCiTemplateModel;
  readonly regeneration: string;
}

export interface DotNetSolutionFolderTemplateModel {
  /** Solution folder path with leading and trailing slash, for example `/src/main/`. */
  readonly name: string;
  readonly projects: readonly string[];
}

export interface DotNetSolutionTemplateModel {
  readonly folders: readonly DotNetSolutionFolderTemplateModel[];
}

export interface DotNetNuGetAuditTemplateModel {
  readonly enabled: boolean;
  readonly mode: string;
  readonly level: string;
  readonly pipelineProperty: string;
  readonly warningCodes: readonly string[];
  readonly errorCodes: readonly string[];
}

export interface DotNetBuildTemplateModel extends DotNetSolutionTemplateModel {
  readonly sdkVersion: string;
  readonly sdkRollForward: string;
  readonly sdkAllowPrerelease: boolean;
  readonly targetFramework: string;
  readonly languageVersion: string;
  readonly testRunner: string;
  readonly nugetSource: { readonly key: string; readonly url: string };
  readonly nugetAudit: DotNetNuGetAuditTemplateModel;
  readonly packageVersions: readonly { readonly id: string; readonly version: string }[];
}
