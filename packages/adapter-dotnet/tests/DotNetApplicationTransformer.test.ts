import { describe, expect, it } from "vitest";

import type { ApplicationModel, Attribute, PrimitiveType } from "@corporate-code-generator/core";

import { DotNetModelValidationError } from "../src/validation/DotNetModelValidationError.js";
import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

const PAGING = {
  defaultPage: 0,
  defaultSize: 20,
  maxSize: 100,
  pageInvalid: {
    field: "page",
    key: "common.paging.page.invalid",
    message: "Page index must be greater than or equal to zero.",
  },
  sizeInvalid: { field: "size", key: "common.paging.size.invalid", message: "Page size must be greater than zero." },
  sizeTooLarge: {
    field: "size",
    key: "common.paging.size.too-large",
    message: "Page size must be less than or equal to 100.",
  },
};

const SORT_MESSAGES = {
  formatInvalid: { key: "common.rest.sort.format.invalid", message: "Sort format is invalid." },
  fieldUnsupported: { key: "common.rest.sort.field.unsupported", message: "Unsupported sort field." },
  directionUnsupported: { key: "common.rest.sort.direction.unsupported", message: "Unsupported sort direction." },
};

const FILTER_MESSAGES = {
  formatInvalid: { key: "common.rest.filter.format.invalid", message: "Filter format is invalid." },
  fieldUnsupported: { key: "common.rest.filter.field.unsupported", message: "Unsupported filter field." },
  operatorUnsupported: { key: "common.rest.filter.operator.unsupported", message: "Unsupported filter operator." },
  operatorNotAllowed: {
    key: "common.rest.filter.operator.not-allowed",
    message: "Filter operator is not allowed for this field.",
  },
  valueRequired: { key: "common.rest.filter.value.required", message: "Filter value is required." },
  valueNotAllowed: {
    key: "common.rest.filter.value.not-allowed",
    message: "Filter value is not allowed for this operator.",
  },
  valueInvalid: { key: "common.rest.filter.value.invalid", message: "Filter value is invalid." },
};

const identifier: Attribute = { name: "id", type: "uuid", required: true, identifier: true };

function applicationWith(...attributes: Attribute[]): ApplicationModel {
  return {
    schemaVersion: "1.0",
    name: "wallet-service",
    namespace: "io.github.jtsato.walletservice",
    entities: [{ name: "Wallet", attributes: [identifier, ...attributes] }],
  };
}

describe("DotNetApplicationTransformer", () => {
  it("derives a scoped README model without documenting unselected capabilities", () => {
    const model = new DotNetApplicationTransformer().transformReadme(applicationWith(
      { name: "balance", type: "decimal", required: true, identifier: false },
    ), {
      sdkVersion: "10.0.115",
      targetFramework: "net10.0",
      languageVersion: "14",
      moduleIds: ["build", "core"],
    });

    expect(model).toMatchObject({
      applicationName: "wallet-service",
      solutionFile: "wallet-service.slnx",
      scope: "This README documents only the modules selected for this generation; no host is included in this selection.",
      modules: [{ id: "build" }, { id: "core" }],
      commands: {
        restore: "dotnet restore wallet-service.slnx",
        build: "dotnet build wallet-service.slnx",
        test: "dotnet test --solution wallet-service.slnx --no-build",
      },
    });
    expect(model).not.toHaveProperty("api");
    expect(model).not.toHaveProperty("host");
    expect(model).not.toHaveProperty("persistence");
  });

  it("derives the root namespace, names and namespace of an entity", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.rootNamespace).toBe("Io.Github.Jtsato.Walletservice");
    expect(model.entities[0]).toMatchObject({
      name: "Wallet",
      typeName: "Wallet",
      featureName: "Wallets",
      namespace: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models",
    });
  });

  it.each<[PrimitiveType, string, string, boolean]>([
    ["string", "string", "\"sample\"", false],
    ["boolean", "bool", "true", true],
    ["int32", "int", "1", true],
    ["int64", "long", "1L", true],
    ["decimal", "decimal", "1.5m", true],
    ["uuid", "Guid", "new Guid(\"00000000-0000-4000-8000-000000000001\")", true],
    ["date", "DateOnly", "new DateOnly(2025, 1, 1)", true],
    ["datetime", "DateTimeOffset", "new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero)", true],
  ])("renders a required %s as a required %s and an optional one as nullable", (type, csharp, sample, valueType) => {
    const converters = type === "datetime" ? ["[JsonConverter(typeof(DateTimeOffsetJsonConverter))]"] : [];
    const model = new DotNetApplicationTransformer().transform(applicationWith(
      { name: "mandatory", type, required: true, identifier: false },
      { name: "optional", type, required: false, identifier: false },
    ));

    expect(model.entities[0]?.properties.slice(1)).toEqual([
      {
        name: "Mandatory",
        type: csharp,
        required: true,
        modifiers: "public required",
        inputType: `${csharp}?`,
        commandValue: valueType ? "command.Mandatory!.Value" : "command.Mandatory!",
        sampleValue: sample,
        toEntityValue: "model.Mandatory",
        toModelValue: "entity.Mandatory",
        jsonName: "mandatory",
        primitiveType: type,
        requestConverterAttributes: converters,
        toCommandValue: "request.Mandatory",
        toResponseValue: "model.Mandatory",
      },
      {
        name: "Optional",
        type: `${csharp}?`,
        required: false,
        modifiers: "public",
        inputType: `${csharp}?`,
        commandValue: "command.Optional",
        sampleValue: sample,
        toEntityValue: "model.Optional",
        toModelValue: "entity.Optional",
        jsonName: "optional",
        primitiveType: type,
        requestConverterAttributes: converters,
        toCommandValue: "request.Optional",
        toResponseValue: "model.Optional",
      },
    ]);
  });

  it("keeps the identifier required and non-nullable whatever its own flag says", () => {
    const application: ApplicationModel = {
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "wallets",
      entities: [{
        name: "Wallet",
        attributes: [{ name: "id", type: "int64", required: false, identifier: true }],
      }],
    };

    expect(new DotNetApplicationTransformer().transform(application).entities[0]?.properties).toEqual([
      {
        name: "Id",
        type: "long",
        required: true,
        modifiers: "public required",
        inputType: "long?",
        commandValue: "command.Id!.Value",
        sampleValue: "1L",
        toEntityValue: "model.Id",
        toModelValue: "entity.Id",
        jsonName: "id",
        primitiveType: "int64",
        requestConverterAttributes: [],
        toCommandValue: "request.Id",
        toResponseValue: "model.Id",
      },
    ]);
  });

  it("preserves the order of entities and attributes", () => {
    const application: ApplicationModel = {
      ...applicationWith(),
      entities: [
        { name: "Wallet", attributes: [
          { name: "zeta", type: "string", required: true, identifier: false },
          identifier,
          { name: "alpha", type: "string", required: true, identifier: false },
        ] },
        { name: "Account", attributes: [identifier] },
      ],
    };
    const model = new DotNetApplicationTransformer().transform(application);

    expect(model.entities.map((entity) => entity.typeName)).toEqual(["Wallet", "Account"]);
    expect(model.entities[0]?.properties.map((property) => property.name)).toEqual(["Zeta", "Id", "Alpha"]);
  });

  it("derives the namespaces and type names of the use-case layer", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.commonsNamespace).toBe("Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions");
    expect(model.unitTestRootNamespace).toBe("Io.Github.Jtsato.Walletservice.UnitTest.Core");
    expect(model.entities[0]?.namespaces).toEqual({
      commons: "Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions",
      models: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models",
      commands: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands",
      queries: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries",
      gateways: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways",
      useCases: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases",
      unitTests: "Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases",
      persistenceModels: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models",
      persistenceMappers: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Mappers",
      persistenceRepositories: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories",
      persistenceProviders: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers",
      integrationTests: "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Domains.Wallets.Providers",
      webApiCommonsModels: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Models",
      webApiCommonsPresenters: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters",
      webApiModels: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models",
      webApiPresenters: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Presenters",
      webApiEntryPoints: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.EntryPoints",
      webApiTestCommons: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons",
      webApiTests: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Domains.Wallets.EntryPoints",
      commonsPaging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
      commonsTime: "Io.Github.Jtsato.Walletservice.Core.Commons.Time",
      commonsFilters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
      persistenceCommonsFilters: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Filters",
      persistenceCommonsSorting: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Sorting",
      commonsExceptions: "Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions",
    });
    expect(model.entities[0]?.names).toEqual({
      createCommand: "CreateWalletCommand",
      createCommandValidator: "CreateWalletCommandValidator",
      createGateway: "ICreateWalletGateway",
      createGatewayFake: "FakeCreateWalletGateway",
      createUseCaseInterface: "ICreateWalletUseCase",
      createUseCase: "CreateWalletUseCase",
      createUseCaseTests: "CreateWalletUseCaseTests",
      updateCommand: "UpdateWalletCommand",
      updateCommandValidator: "UpdateWalletCommandValidator",
      updateGateway: "IUpdateWalletGateway",
      updateGatewayFake: "FakeUpdateWalletGateway",
      updateUseCaseInterface: "IUpdateWalletUseCase",
      updateUseCase: "UpdateWalletUseCase",
      updateUseCaseTests: "UpdateWalletUseCaseTests",
      patchCommand: "PatchWalletCommand",
      patchCommandValidator: "PatchWalletCommandValidator",
      patchUseCaseInterface: "IPatchWalletUseCase",
      patchUseCase: "PatchWalletUseCase",
      patchUseCaseTests: "PatchWalletUseCaseTests",
      patchGatewayFake: "FakePatchWalletGateways",
      deleteCommand: "DeleteWalletCommand",
      deleteCommandValidator: "DeleteWalletCommandValidator",
      restoreCommand: "RestoreWalletCommand",
      restoreCommandValidator: "RestoreWalletCommandValidator",
      restoreGateway: "IRestoreWalletGateway",
      restoreUseCaseInterface: "IRestoreWalletUseCase",
      restoreUseCase: "RestoreWalletUseCase",
      restoreUseCaseTests: "RestoreWalletUseCaseTests",
      restoreProvider: "RestoreWalletProvider",
      restoreProviderTests: "RestoreWalletProviderTests",
      deleteGateway: "IDeleteWalletGateway",
      deleteGatewayFake: "FakeDeleteWalletGateway",
      deleteUseCaseInterface: "IDeleteWalletUseCase",
      deleteUseCase: "DeleteWalletUseCase",
      deleteUseCaseTests: "DeleteWalletUseCaseTests",
      updateProvider: "UpdateWalletProvider",
      updateProviderTests: "UpdateWalletProviderTests",
      deleteProvider: "DeleteWalletProvider",
      deleteProviderTests: "DeleteWalletProviderTests",
      updateRequest: "UpdateWalletRequest",
      patchRequest: "PatchWalletRequest",
      updateEndpointTests: "UpdateWalletEndpointTests",
      patchEndpointTests: "PatchWalletEndpointTests",
      deleteEndpointTests: "DeleteWalletEndpointTests",
      getByIdQuery: "GetWalletByIdQuery",
      getByIdQueryValidator: "GetWalletByIdQueryValidator",
      getPageQuery: "GetWalletPageQuery",
      getPageQueryValidator: "GetWalletPageQueryValidator",
      getDeletedByIdQuery: "GetDeletedWalletByIdQuery",
      getDeletedByIdQueryValidator: "GetDeletedWalletByIdQueryValidator",
      getDeletedPageQuery: "GetDeletedWalletPageQuery",
      getDeletedPageQueryValidator: "GetDeletedWalletPageQueryValidator",
      getByIdGateway: "IGetWalletByIdGateway",
      getByIdGatewayFake: "FakeGetWalletByIdGateway",
      getByIdUseCaseInterface: "IGetWalletByIdUseCase",
      getByIdUseCase: "GetWalletByIdUseCase",
      getByIdUseCaseTests: "GetWalletByIdUseCaseTests",
      getPageGateway: "IGetWalletPageGateway",
      getPageGatewayFake: "FakeGetWalletPageGateway",
      getPageUseCaseInterface: "IGetWalletPageUseCase",
      getPageUseCase: "GetWalletPageUseCase",
      getPageUseCaseTests: "GetWalletPageUseCaseTests",
      getDeletedByIdGateway: "IGetDeletedWalletByIdGateway",
      getDeletedByIdUseCaseInterface: "IGetDeletedWalletByIdUseCase",
      getDeletedByIdUseCase: "GetDeletedWalletByIdUseCase",
      getDeletedByIdUseCaseTests: "GetDeletedWalletByIdUseCaseTests",
      getDeletedByIdProvider: "GetDeletedWalletByIdProvider",
      getDeletedByIdProviderTests: "GetDeletedWalletByIdProviderTests",
      getDeletedPageGateway: "IGetDeletedWalletPageGateway",
      getDeletedPageUseCaseInterface: "IGetDeletedWalletPageUseCase",
      getDeletedPageUseCase: "GetDeletedWalletPageUseCase",
      getDeletedPageUseCaseTests: "GetDeletedWalletPageUseCaseTests",
      getDeletedPageProvider: "GetDeletedWalletPageProvider",
      getDeletedPageProviderTests: "GetDeletedWalletPageProviderTests",
      persistenceEntity: "WalletEntity",
      mapper: "WalletMapper",
      repository: "WalletRepository",
      createProvider: "CreateWalletProvider",
      getByIdProvider: "GetWalletByIdProvider",
      createProviderTests: "CreateWalletProviderTests",
      getByIdProviderTests: "GetWalletByIdProviderTests",
      getPageProvider: "GetWalletPageProvider",
      getPageProviderTests: "GetWalletPageProviderTests",
      createRequest: "CreateWalletRequest",
      response: "WalletResponse",
      pageResponse: "WalletPageResponse",
      tombstoneResponse: "WalletTombstoneResponse",
      tombstonePageResponse: "WalletTombstonePageResponse",
      presenter: "WalletPresenter",
      endpoints: "WalletEndpoints",
      endpointGatewayFake: "FakeWalletGateway",
      createEndpointTests: "CreateWalletEndpointTests",
      getByIdEndpointTests: "GetWalletByIdEndpointTests",
      getPageEndpointTests: "GetWalletPageEndpointTests",
    });
  });

  it("describes the identifier for the query, the gateway and the tests", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.entities[0]?.identifier).toEqual({
      name: "Id",
      type: "Guid",
      inputType: "Guid?",
      queryValue: "query.Id!.Value",
      commandValue: "command.Id!.Value",
      entityValue: "entity.Id",
      sampleValue: "new Guid(\"00000000-0000-4000-8000-000000000001\")",
    });
  });

  it("uses the blank check for a string identifier and a string attribute, and null for a value type", () => {
    const application: ApplicationModel = {
      schemaVersion: "1.0",
      name: "ledger-service",
      namespace: "ledgers",
      entities: [{
        name: "Ledger",
        attributes: [
          { name: "code", type: "string", required: false, identifier: true },
          { name: "amount", type: "int64", required: true, identifier: false },
          { name: "note", type: "string", required: false, identifier: false },
          { name: "title", type: "string", required: true, identifier: false },
        ],
      }],
    };
    const [ledger] = new DotNetApplicationTransformer().transform(application).entities;

    expect(ledger?.identifier).toMatchObject({ type: "string", inputType: "string?", queryValue: "query.Code!" });
    expect(ledger?.createViolations).toEqual([
      {
        condition: "string.IsNullOrWhiteSpace(command.Code)",
        field: "code",
        messageKey: "common.identifier.required",
        defaultMessage: "Identifier is required.",
      },
      {
        condition: "command.Amount is null",
        field: "amount",
        messageKey: "ledger.amount.required",
        defaultMessage: "Amount is required.",
      },
      {
        condition: "string.IsNullOrWhiteSpace(command.Title)",
        field: "title",
        messageKey: "ledger.title.required",
        defaultMessage: "Title is required.",
      },
    ]);
    expect(ledger?.getByIdViolations).toEqual([{
      condition: "string.IsNullOrWhiteSpace(query.Code)",
      field: "code",
      messageKey: "common.identifier.required",
      defaultMessage: "Identifier is required.",
    }]);
    expect(ledger?.sampleInitializers).toEqual([
      { name: "Code", value: "\"sample\"" },
      { name: "Amount", value: "1L" },
      { name: "Note", value: "\"sample\"" },
      { name: "Title", value: "\"sample\"" },
    ]);
    expect(ledger?.createMissingValueTests.map((test) => test.methodName)).toEqual([
      "RejectsAMissingCode",
      "RejectsAMissingAmount",
      "RejectsAMissingTitle",
    ]);
    expect(ledger?.createMissingValueTests[1]).toEqual({
      methodName: "RejectsAMissingAmount",
      initializers: [
        { name: "Code", value: "\"sample\"" },
        { name: "Amount", value: "null" },
        { name: "Note", value: "\"sample\"" },
        { name: "Title", value: "\"sample\"" },
      ],
      violation: { field: "amount", messageKey: "ledger.amount.required", defaultMessage: "Amount is required." },
    });
    expect(ledger?.getByIdMissingValueTest).toEqual({
      methodName: "RejectsAMissingCode",
      violation: {
        field: "code",
        messageKey: "common.identifier.required",
        defaultMessage: "Identifier is required.",
      },
    });
  });

  it("derives the validation summary key and the not-found message from the type name", () => {
    const [wallet] = new DotNetApplicationTransformer().transform(applicationWith()).entities;

    expect(wallet?.validationMessageKey).toBe("common.error.invalid-request");
    expect(wallet?.notFound).toEqual({ messageKey: "wallet.not-found", defaultMessage: "Wallet was not found." });
  });

  it("derives the persistence project namespaces and the duplicate-identifier message", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.infraPersistenceRootNamespace).toBe("Io.Github.Jtsato.Walletservice.Infra.Persistence");
    expect(model.integrationTestRootNamespace).toBe(
      "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence",
    );
    expect(model.entities[0]?.alreadyExistsMessage).toBe("Wallet already exists.");
  });

  it("derives the web API project namespaces and the shared files' model", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.webApiRootNamespace).toBe("Io.Github.Jtsato.Walletservice.EntryPoint.WebApi");
    expect(model.webApiIntegrationTestRootNamespace).toBe(
      "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi",
    );
    expect(model.webApi).toEqual({
      namespaces: {
        coreExceptions: "Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions",
        commons: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons",
        models: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Models",
        exceptions: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Exceptions",
        presenters: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters",
        testCommons: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons",
        testExceptions: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons.Exceptions",
        testPresenters: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons.Presenters",
        coreFilters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
        corePaging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
        localization: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Localization",
        testLocalization: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons.Localization",
      },
      localization: expect.objectContaining({ defaultLocale: "en", testLocale: "pt-BR" }),
      internalServerErrorMessageKey: "common.error.internal-server-error",
      invalidValueMessageKey: "common.error.invalid-value",
      invalidValueMessage: "Invalid value.",
      internalServerErrorMessage: "Internal server error.",
      unhandledExceptionLogMessage: "Unhandled exception.",
      corsAllowedOriginsConfigurationKey: "Cors:AllowedOrigins",
      registrationsUsings: [
        "System.Text.Json.Serialization",
        "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Exceptions",
        "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.EntryPoints",
        "Microsoft.AspNetCore.Builder",
        "Microsoft.AspNetCore.Http",
        "Microsoft.AspNetCore.Routing",
        "Microsoft.Extensions.Configuration",
        "Microsoft.Extensions.DependencyInjection",
      ],
      endpointMapMethods: ["MapWalletEndpoints"],
      healthLivePath: "/health-check/live",
      healthReadyPath: "/health-check/ready",
      healthTestUsings: ["Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons", "Xunit"],
      filterParser: {
        aliases: [
          { alias: "eq", operator: "Equal" },
          { alias: "ne", operator: "NotEqual" },
          { alias: "gt", operator: "GreaterThan" },
          { alias: "gte", operator: "GreaterThanOrEqual" },
          { alias: "lt", operator: "LessThan" },
          { alias: "lte", operator: "LessThanOrEqual" },
          { alias: "contains", operator: "Contains" },
          { alias: "starts", operator: "StartsWith" },
          { alias: "ends", operator: "EndsWith" },
          { alias: "in", operator: "In" },
          { alias: "isnull", operator: "IsNull" },
          { alias: "notnull", operator: "IsNotNull" },
        ],
        valueKinds: ["String", "Boolean", "Int32", "Int64", "Decimal", "Uuid", "Date", "DateTime"],
        messages: FILTER_MESSAGES,
      },
      sortParser: {
        directions: [
          { alias: "asc", direction: "Ascending" },
          { alias: "desc", direction: "Descending" },
        ],
        messages: SORT_MESSAGES,
      },
    });
  });

  it("derives the shared Core model: its namespaces, the paging rules and the filter operators", () => {
    const { core } = new DotNetApplicationTransformer().transform(applicationWith());

    expect(core).toEqual({
      namespaces: {
        exceptions: "Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions",
        paging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
        filters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
        unitTestPaging: "Io.Github.Jtsato.Walletservice.UnitTest.Core.Commons.Paging",
        unitTestExceptions: "Io.Github.Jtsato.Walletservice.UnitTest.Core.Commons.Exceptions",
      },
      timeNamespace: "Io.Github.Jtsato.Walletservice.Core.Commons.Time",
      clockTypeName: "IClock",
      paging: PAGING,
      filterOperators: [
        "Equal",
        "NotEqual",
        "GreaterThan",
        "GreaterThanOrEqual",
        "LessThan",
        "LessThanOrEqual",
        "Contains",
        "StartsWith",
        "EndsWith",
        "In",
        "IsNull",
        "IsNotNull",
      ],
      sortDirections: ["Ascending", "Descending"],
    });
  });

  it("derives the shared Infra.Persistence model: the in-memory filter and sort namespaces", () => {
    const { infraPersistence } = new DotNetApplicationTransformer().transform(applicationWith());

    expect(infraPersistence).toEqual({
      namespaces: {
        coreFilters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
        filters: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Filters",
        testFilters: "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons.Filters",
        corePaging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
        sorting: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Sorting",
        testSorting: "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons.Sorting",
      },
    });
  });

  it("derives the paging and filter model of an entity: fields, operators, samples and tests", () => {
    const application = applicationWith(
      { name: "balance", type: "decimal", required: true, identifier: false },
      { name: "note", type: "string", required: false, identifier: false },
    );
    const [wallet] = new DotNetApplicationTransformer().transform(application).entities;
    const ordered = "FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.GreaterThan, FilterOperator.GreaterThanOrEqual, FilterOperator.LessThan, FilterOperator.LessThanOrEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull";

    expect(wallet?.page).toEqual({
      paging: PAGING,
      filterMessages: FILTER_MESSAGES,
      unsupportedFilterField: { key: "common.filter.field.unsupported", message: "Unsupported filter field." },
      unsupportedSortField: { key: "common.sort.field.unsupported", message: "Unsupported sort field." },
      sortMessages: SORT_MESSAGES,
      sortFieldNamesLiteral: "\"id\", \"balance\", \"note\"",
      attributeSortTests: [
        { methodName: "SortsByIdAscending", field: "id" },
        { methodName: "SortsByBalanceAscending", field: "balance" },
        { methodName: "SortsByNoteAscending", field: "note" },
      ],
      tieSortTests: [{
        field: "balance",
        tiedInitializers: [
          { name: "Id", value: "new Guid(\"00000000-0000-4000-8000-000000000002\")" },
          { name: "Balance", value: "1.5m" },
          { name: "Note", value: "\"sample-2\"" },
        ],
      }],
      nullSortTests: [{
        field: "note",
        absentInitializers: [
          { name: "Id", value: "new Guid(\"00000000-0000-4000-8000-000000000001\")" },
          { name: "Balance", value: "1.5m" },
          { name: "Note", value: "null" },
        ],
      }],
      unknownFieldMessage: "Unknown field.",
      filterFields: [
        {
          name: "id",
          property: "Id",
          kind: "Uuid",
          operators: "FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull",
        },
        { name: "balance", property: "Balance", kind: "Decimal", operators: ordered },
        {
          name: "note",
          property: "Note",
          kind: "String",
          operators: "FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.Contains, FilterOperator.StartsWith, FilterOperator.EndsWith, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull",
        },
      ],
      filterFieldNamesLiteral: "\"id\", \"balance\", \"note\"",
      queryFilterFieldNamesLiteral: "\"id\", \"balance\", \"note\"",
      persistenceFields: [
        { name: "id", property: "Id", orderExpression: "value.Id" },
        { name: "balance", property: "Balance", orderExpression: "value.Balance" },
        {
          name: "note",
          property: "Note",
          orderExpression: "global::Microsoft.EntityFrameworkCore.EF.Functions.Collate(value.Note, collation)",
        },
      ],
      ordersText: true,
      unexposedFieldTests: [],
      sample: {
        field: "id",
        value: "new Guid(\"00000000-0000-4000-8000-000000000001\")",
        text: "00000000-0000-4000-8000-000000000001",
        secondValue: "new Guid(\"00000000-0000-4000-8000-000000000002\")",
        secondText: "00000000-0000-4000-8000-000000000002",
      },
      secondSampleInitializers: [
        { name: "Id", value: "new Guid(\"00000000-0000-4000-8000-000000000002\")" },
        { name: "Balance", value: "2.5m" },
        { name: "Note", value: "\"sample-2\"" },
      ],
      attributeFilterTests: [
        { methodName: "FiltersById", field: "id", text: "00000000-0000-4000-8000-000000000001", value: "new Guid(\"00000000-0000-4000-8000-000000000001\")" },
        { methodName: "FiltersByBalance", field: "balance", text: "1.5", value: "1.5m" },
        { methodName: "FiltersByNote", field: "note", text: "sample", value: "\"sample\"" },
      ],
      disallowedOperator: { field: "id", alias: "gt", text: "00000000-0000-4000-8000-000000000001" },
      wrongTypeFilterTests: [{ field: "id" }],
    });
    expect(wallet?.web.getPageOperationName).toBe("GetWalletPage");
    expect(wallet?.web.samplePageBody).toBe(
      "{\"items\":[{\"id\":\"00000000-0000-4000-8000-000000000001\",\"balance\":1.5,\"note\":\"sample\"}],\"page\":0,\"size\":20,\"totalItems\":1,\"totalPages\":1}",
    );
  });

  it("derives no tie and no null sort test for an identifier-only entity, and one sort test for the identifier", () => {
    const application: ApplicationModel = {
      ...applicationWith(),
      entities: [{ name: "Marker", attributes: [{ name: "id", type: "uuid", required: false, identifier: true }] }],
    };
    const [marker] = new DotNetApplicationTransformer().transform(application).entities;

    expect(marker?.page.attributeSortTests).toEqual([{ methodName: "SortsByIdAscending", field: "id" }]);
    expect(marker?.page.tieSortTests).toEqual([]);
    expect(marker?.page.nullSortTests).toEqual([]);
    expect(marker?.page.sortFieldNamesLiteral).toBe("\"id\"");
    expect(marker?.page.ordersText).toBe(false);
  });

  it("derives the paging model of a string identifier: no wrong-type filter test, and the ordering alias it disallows", () => {
    const application: ApplicationModel = {
      ...applicationWith(),
      entities: [{
        name: "Ledger",
        attributes: [
          { name: "code", type: "string", required: false, identifier: true },
          { name: "amount", type: "int64", required: false, identifier: false },
        ],
      }],
    };
    const [ledger] = new DotNetApplicationTransformer().transform(application).entities;

    expect(ledger?.page.sortFieldNamesLiteral).toBe("\"code\", \"amount\"");
    expect(ledger?.page.tieSortTests.map(({ field }) => field)).toEqual(["amount"]);
    expect(ledger?.page.nullSortTests.map(({ field }) => field)).toEqual(["amount"]);
    expect(ledger?.page.nullSortTests[0]?.absentInitializers.map(({ value }) => value)).toEqual(["\"sample\"", "null"]);
    expect(ledger?.page.wrongTypeFilterTests).toEqual([]);
    expect(ledger?.page.disallowedOperator).toEqual({ field: "code", alias: "gt", text: "sample" });
    expect(ledger?.page.sample).toEqual({
      field: "code",
      value: "\"sample\"",
      text: "sample",
      secondValue: "\"sample-2\"",
      secondText: "sample-2",
    });
    expect(ledger?.page.filterFields.map((field) => [field.name, field.kind])).toEqual([
      ["code", "String"],
      ["amount", "Int64"],
    ]);
  });

  it("disallows the text operators of an ordered identifier", () => {
    const application: ApplicationModel = {
      ...applicationWith(),
      entities: [{
        name: "Counter",
        attributes: [{ name: "number", type: "int64", required: false, identifier: true }],
      }],
    };
    const [counter] = new DotNetApplicationTransformer().transform(application).entities;

    expect(counter?.page.disallowedOperator).toEqual({ field: "number", alias: "contains", text: "1" });
    expect(counter?.page.wrongTypeFilterTests).toEqual([{ field: "number" }]);
  });

  it("derives the routes, names, JSON bodies and expectations of the web API of an entity", () => {
    const application: ApplicationModel = {
      ...applicationWith(),
      entities: [{
        name: "LedgerEntry",
        attributes: [
          identifier,
          { name: "amount", type: "decimal", required: true, identifier: false },
          { name: "note", type: "string", required: false, identifier: false },
          { name: "postedAt", type: "datetime", required: true, identifier: false },
        ],
      }],
    };
    const [entry] = new DotNetApplicationTransformer().transform(application).entities;

    expect(entry?.web).toEqual({
      route: "/ledger-entries",
      tag: "ledger-entries",
      createOperationName: "CreateLedgerEntry",
      getByIdOperationName: "GetLedgerEntryById",
      getPageOperationName: "GetLedgerEntryPage",
      updateOperationName: "UpdateLedgerEntry",
      patchOperationName: "PatchLedgerEntry",
      deleteOperationName: "DeleteLedgerEntry",
      getDeletedByIdOperationName: "GetDeletedLedgerEntryById",
      getDeletedPageOperationName: "GetDeletedLedgerEntryPage",
      restoreOperationName: "RestoreLedgerEntry",
      deletedRoute: "/ledger-entries/deleted",
      deletedByIdRoute: "/ledger-entries/deleted/{id}",
      restoreRoute: "/ledger-entries/{id}/restore",
      mapMethodName: "MapLedgerEntryEndpoints",
      requestUsings: ["Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters"],
      identifierParsers: [{ type: "Guid" }],
      queryIdentifierValue: "value",
      locationValue: "InvariantText.Format(model.Id)",
      identifierJsonName: "id",
      sampleRouteValue: "00000000-0000-4000-8000-000000000001",
      sampleBody:
        "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":1.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\"}",
      samplePageBody:
        "{\"items\":[{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":1.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\"}],\"page\":0,\"size\":20,\"totalItems\":1,\"totalPages\":1}",
      sampleTombstoneBody:
        "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":1.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\",\"deletedAt\":\"2024-01-01T00:00:00+00:00\"}",
      sampleTombstonePageBody:
        "{\"items\":[{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":1.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\",\"deletedAt\":\"2024-01-01T00:00:00+00:00\"}],\"page\":0,\"size\":20,\"totalItems\":1,\"totalPages\":1}",
      mistypedBody:
        "{\"id\":\"rejected-value\",\"amount\":1.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\"}",
      missingFields:
        "{\"name\":\"id\",\"message\":\"Identifier is required.\"},{\"name\":\"amount\",\"message\":\"Amount is required.\"},{\"name\":\"postedAt\",\"message\":\"PostedAt is required.\"}",
      updatedBody:
        "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":2.5,\"note\":\"sample-2\",\"postedAt\":\"2025-01-02T00:00:00+00:00\"}",
      updateBodyWithOtherIdentifier:
        "{\"id\":\"00000000-0000-4000-8000-000000000002\",\"amount\":2.5,\"note\":\"sample-2\",\"postedAt\":\"2025-01-02T00:00:00+00:00\"}",
      updateMissingValueTests: [{
        fields: "{\"name\":\"amount\",\"message\":\"Amount is required.\"},{\"name\":\"postedAt\",\"message\":\"PostedAt is required.\"}",
      }],
      updateMistypedTests: [{
        requestBody:
          "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":\"rejected-value\",\"note\":\"sample-2\",\"postedAt\":\"2025-01-02T00:00:00+00:00\"}",
        field: "amount",
      }],
      patchApplyTests: [{
        requestBody: "{\"amount\":2.5}",
        responseBody:
          "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":2.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\"}",
      }],
      patchClearTests: [{
        requestBody: "{\"note\":null}",
        responseBody:
          "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":1.5,\"note\":null,\"postedAt\":\"2025-01-01T00:00:00+00:00\"}",
      }],
      patchRejectNullTests: [{
        requestBody: "{\"amount\":null}",
        field: "amount",
        message: "Amount is required.",
      }],
      patchEmpty: { field: "command", message: "At least one field must be provided." },
      malformedIdentifierTests: [{ path: "/ledger-entries/rejected-value" }],
      invalidValueMessageKey: "common.error.invalid-value",
      invalidValueMessage: "Invalid value.",
      invalidRequestMessage: "Invalid request.",
      localized: {
        tag: "pt-BR",
        invalidRequestMessage: "Requisição inválida.",
        notFoundMessage: "Recurso LedgerEntry não encontrado.",
        missingFields:
          '"id|Identificador é obrigatório.", "amount|O campo Amount é obrigatório.", "postedAt|O campo PostedAt é obrigatório."',
        pageSizeTooLargeMessage: "O tamanho da página deve ser menor ou igual a 100.",
        sortFieldUnsupportedMessage: "Campo de ordenação não suportado.",
        alreadyExistsMessage: "Recurso LedgerEntry já existe.",
        conflictFieldMessage: "O valor já está em uso.",
      },
    });
    expect(entry?.properties[3]?.requestConverterAttributes).toEqual([
      "[JsonConverter(typeof(DateTimeOffsetJsonConverter))]",
    ]);
  });

  it("parses nothing for a string identifier and imports nothing for a request without a date time", () => {
    const application: ApplicationModel = {
      ...applicationWith(),
      entities: [{
        name: "Ledger",
        attributes: [{ name: "code", type: "string", required: false, identifier: true }],
      }],
    };
    const [ledger] = new DotNetApplicationTransformer().transform(application).entities;

    expect(ledger?.web).toMatchObject({
      requestUsings: [],
      identifierParsers: [],
      queryIdentifierValue: "id",
      locationValue: "InvariantText.Format(model.Code)",
      identifierJsonName: "code",
      sampleRouteValue: "sample",
      sampleBody: "{\"code\":\"sample\"}",
      mistypedBody: "{\"code\":[\"rejected-value\"]}",
      malformedIdentifierTests: [],
    });
  });

  it("validates before transforming", () => {
    const { namespace: _namespace, ...withoutNamespace } = applicationWith();

    expect(() => new DotNetApplicationTransformer().transform(withoutNamespace)).toThrow(
      DotNetModelValidationError,
    );
  });
});

describe("DotNetApplicationTransformer Bootstrap", () => {
  const root = "Io.Github.Jtsato.Walletservice";
  const twoEntities: ApplicationModel = {
    ...applicationWith(),
    entities: [
      { name: "Wallet", attributes: [identifier, { name: "balance", type: "decimal", required: true, identifier: false }] },
      { name: "Account", attributes: [{ name: "code", type: "string", required: true, identifier: true }] },
    ],
  };

  it("derives the Bootstrap project namespaces", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.bootstrapRootNamespace).toBe(`${root}.Bootstrap`);
    expect(model.bootstrapIntegrationTestRootNamespace).toBe(`${root}.IntegrationTest.Bootstrap`);
    expect(model.bootstrap).toMatchObject({
      rootNamespace: `${root}.Bootstrap`,
      commonsNamespace: `${root}.Bootstrap.Commons`,
      integrationTestRootNamespace: `${root}.IntegrationTest.Bootstrap`,
      testCommonsNamespace: `${root}.IntegrationTest.Bootstrap.Commons`,
      openApiDocumentPath: "/openapi/v1.json",
    });
  });

  it("orders the usings of every Bootstrap file, System first, then ordinally, once each", () => {
    const { bootstrap } = new DotNetApplicationTransformer().transform(twoEntities);

    expect(bootstrap.programUsings).toEqual([`${root}.Bootstrap.Commons`, `${root}.EntryPoint.WebApi.Commons`]);
    expect(bootstrap.coreRegistrationsUsings).toEqual([
      `${root}.Core.Domains.Accounts.UseCases`,
      `${root}.Core.Domains.Wallets.UseCases`,
    ]);
    expect(bootstrap.infraPersistenceRegistrationsUsings).toEqual([
      `${root}.Core.Domains.Accounts.Gateways`,
      `${root}.Core.Domains.Wallets.Gateways`,
      `${root}.Infra.Persistence.Domains.Accounts.Providers`,
      `${root}.Infra.Persistence.Domains.Accounts.Repositories`,
      `${root}.Infra.Persistence.Domains.Wallets.Providers`,
      `${root}.Infra.Persistence.Domains.Wallets.Repositories`,
    ]);
    expect(bootstrap.compositionRootTestUsings).toEqual([
      `${root}.Bootstrap`,
      `${root}.Core.Domains.Accounts.Gateways`,
      `${root}.Core.Domains.Accounts.UseCases`,
      `${root}.Core.Domains.Wallets.Gateways`,
      `${root}.Core.Domains.Wallets.UseCases`,
      `${root}.Infra.Persistence.Domains.Accounts.Providers`,
      `${root}.Infra.Persistence.Domains.Accounts.Repositories`,
      `${root}.Infra.Persistence.Domains.Wallets.Providers`,
      `${root}.Infra.Persistence.Domains.Wallets.Repositories`,
      "Microsoft.AspNetCore.Mvc.Testing",
      "Microsoft.Extensions.DependencyInjection",
      "Xunit",
    ]);
    expect(bootstrap.openApiDocumentTestUsings).toEqual([
      "System.Text.Json",
      `${root}.Bootstrap`,
      "Microsoft.AspNetCore.Hosting",
      "Microsoft.AspNetCore.Mvc.Testing",
      "Xunit",
    ]);
  });

  it("registers every service as a singleton, in the order repository, providers, use cases per entity", () => {
    const { bootstrap } = new DotNetApplicationTransformer().transform(twoEntities);

    expect(bootstrap.coreRegistrations).toEqual([
      { method: "AddSingleton", typeArguments: "ICreateWalletUseCase, CreateWalletUseCase" },
      { method: "AddSingleton", typeArguments: "IGetWalletByIdUseCase, GetWalletByIdUseCase" },
      { method: "AddSingleton", typeArguments: "IGetWalletPageUseCase, GetWalletPageUseCase" },
      { method: "AddSingleton", typeArguments: "IUpdateWalletUseCase, UpdateWalletUseCase" },
      { method: "AddSingleton", typeArguments: "IPatchWalletUseCase, PatchWalletUseCase" },
      { method: "AddSingleton", typeArguments: "IDeleteWalletUseCase, DeleteWalletUseCase" },
      { method: "AddSingleton", typeArguments: "IRestoreWalletUseCase, RestoreWalletUseCase" },
      { method: "AddSingleton", typeArguments: "IGetDeletedWalletByIdUseCase, GetDeletedWalletByIdUseCase" },
      { method: "AddSingleton", typeArguments: "IGetDeletedWalletPageUseCase, GetDeletedWalletPageUseCase" },
      { method: "AddSingleton", typeArguments: "ICreateAccountUseCase, CreateAccountUseCase" },
      { method: "AddSingleton", typeArguments: "IGetAccountByIdUseCase, GetAccountByIdUseCase" },
      { method: "AddSingleton", typeArguments: "IGetAccountPageUseCase, GetAccountPageUseCase" },
      { method: "AddSingleton", typeArguments: "IUpdateAccountUseCase, UpdateAccountUseCase" },
      { method: "AddSingleton", typeArguments: "IPatchAccountUseCase, PatchAccountUseCase" },
      { method: "AddSingleton", typeArguments: "IDeleteAccountUseCase, DeleteAccountUseCase" },
      { method: "AddSingleton", typeArguments: "IRestoreAccountUseCase, RestoreAccountUseCase" },
      { method: "AddSingleton", typeArguments: "IGetDeletedAccountByIdUseCase, GetDeletedAccountByIdUseCase" },
      { method: "AddSingleton", typeArguments: "IGetDeletedAccountPageUseCase, GetDeletedAccountPageUseCase" },
    ]);
    expect(bootstrap.infraPersistenceRegistrations).toEqual([
      { method: "AddSingleton", typeArguments: "WalletRepository" },
      { method: "AddSingleton", typeArguments: "ICreateWalletGateway, CreateWalletProvider" },
      { method: "AddSingleton", typeArguments: "IGetWalletByIdGateway, GetWalletByIdProvider" },
      { method: "AddSingleton", typeArguments: "IGetWalletPageGateway, GetWalletPageProvider" },
      { method: "AddSingleton", typeArguments: "IUpdateWalletGateway, UpdateWalletProvider" },
      { method: "AddSingleton", typeArguments: "IDeleteWalletGateway, DeleteWalletProvider" },
      { method: "AddSingleton", typeArguments: "IRestoreWalletGateway, RestoreWalletProvider" },
      { method: "AddSingleton", typeArguments: "IGetDeletedWalletByIdGateway, GetDeletedWalletByIdProvider" },
      { method: "AddSingleton", typeArguments: "IGetDeletedWalletPageGateway, GetDeletedWalletPageProvider" },
      { method: "AddSingleton", typeArguments: "AccountRepository" },
      { method: "AddSingleton", typeArguments: "ICreateAccountGateway, CreateAccountProvider" },
      { method: "AddSingleton", typeArguments: "IGetAccountByIdGateway, GetAccountByIdProvider" },
      { method: "AddSingleton", typeArguments: "IGetAccountPageGateway, GetAccountPageProvider" },
      { method: "AddSingleton", typeArguments: "IUpdateAccountGateway, UpdateAccountProvider" },
      { method: "AddSingleton", typeArguments: "IDeleteAccountGateway, DeleteAccountProvider" },
      { method: "AddSingleton", typeArguments: "IRestoreAccountGateway, RestoreAccountProvider" },
      { method: "AddSingleton", typeArguments: "IGetDeletedAccountByIdGateway, GetDeletedAccountByIdProvider" },
      { method: "AddSingleton", typeArguments: "IGetDeletedAccountPageGateway, GetDeletedAccountPageProvider" },
    ]);
  });

  it("describes the tests of every entity and the OpenAPI document the application must serve", () => {
    const { bootstrap } = new DotNetApplicationTransformer().transform(twoEntities);

    expect(bootstrap.entities).toHaveLength(2);
    expect(bootstrap.entities[0]).toEqual({
      typeName: "Wallet",
      audited: false,
      singletonTestName: "RegistersTheWalletServicesAsSingletons",
      roundTripTestName: "CreatesWalletThenReadsItBack",
      pageTestName: "PagesWalletsAfterCreatingOne",
      sortTestName: "SortsWalletsAfterCreatingOne",
      sortField: "id",
      crudTestName: "UpdatesWalletThenDeletesIt",
      updatedBody: "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"balance\":2.5}",
      updateOperationName: "UpdateWallet",
      patchOperationName: "PatchWallet",
      deleteOperationName: "DeleteWallet",
      getDeletedByIdOperationName: "GetDeletedWalletById",
      getDeletedPageOperationName: "GetDeletedWalletPage",
      restoreOperationName: "RestoreWallet",
      singletonAssertions: [
        { service: "ICreateWalletUseCase", implementation: "CreateWalletUseCase" },
        { service: "IGetWalletByIdUseCase", implementation: "GetWalletByIdUseCase" },
        { service: "ICreateWalletGateway", implementation: "CreateWalletProvider" },
        { service: "IGetWalletByIdGateway", implementation: "GetWalletByIdProvider" },
        { service: "IGetWalletPageUseCase", implementation: "GetWalletPageUseCase" },
        { service: "IGetWalletPageGateway", implementation: "GetWalletPageProvider" },
        { service: "IUpdateWalletUseCase", implementation: "UpdateWalletUseCase" },
        { service: "IPatchWalletUseCase", implementation: "PatchWalletUseCase" },
        { service: "IDeleteWalletUseCase", implementation: "DeleteWalletUseCase" },
        { service: "IRestoreWalletUseCase", implementation: "RestoreWalletUseCase" },
        { service: "IGetDeletedWalletByIdUseCase", implementation: "GetDeletedWalletByIdUseCase" },
        { service: "IGetDeletedWalletPageUseCase", implementation: "GetDeletedWalletPageUseCase" },
        { service: "IUpdateWalletGateway", implementation: "UpdateWalletProvider" },
        { service: "IDeleteWalletGateway", implementation: "DeleteWalletProvider" },
        { service: "IRestoreWalletGateway", implementation: "RestoreWalletProvider" },
        { service: "IGetDeletedWalletByIdGateway", implementation: "GetDeletedWalletByIdProvider" },
        { service: "IGetDeletedWalletPageGateway", implementation: "GetDeletedWalletPageProvider" },
        { service: "WalletRepository", implementation: "WalletRepository" },
      ],
      route: "/wallets",
      sampleRouteValue: "00000000-0000-4000-8000-000000000001",
      sampleBody: "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"balance\":1.5}",
      createOperationName: "CreateWallet",
      getByIdOperationName: "GetWalletById",
      getPageOperationName: "GetWalletPage",
      samplePageBody:
        "{\"items\":[{\"id\":\"00000000-0000-4000-8000-000000000001\",\"balance\":1.5}],\"page\":0,\"size\":20,\"totalItems\":1,\"totalPages\":1}",
      sampleTombstoneBody: "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"balance\":1.5,\"deletedAt\":\"2024-01-01T00:00:00+00:00\"}",
      sampleTombstonePageBody:
        "{\"items\":[{\"id\":\"00000000-0000-4000-8000-000000000001\",\"balance\":1.5,\"deletedAt\":\"2024-01-01T00:00:00+00:00\"}],\"page\":0,\"size\":20,\"totalItems\":1,\"totalPages\":1}",
      duplicateTestName: "RejectsWalletThatRepeatsAnIdentifier",
      duplicateBody:
        '{"code":409,"message":"Wallet already exists.","fields":[{"name":"id","message":"Value is already in use."}]}',
      duplicateLocalizedBody:
        '{"code":409,"message":"Recurso Wallet já existe.","fields":[{"name":"id","message":"O valor já está em uso."}]}',
      localeTag: "pt-BR",
      uniqueConflictTests: [],
      parentSteps: [],
      subResources: [],
    });
    expect(bootstrap.entities[1]).toMatchObject({ typeName: "Account", route: "/accounts", sampleRouteValue: "sample" });
    expect(bootstrap.openApiPathsLiteral).toBe('"/wallets", "/wallets/deleted", "/wallets/deleted/{id}", "/wallets/{id}/restore", "/wallets/{id}", "/accounts", "/accounts/deleted", "/accounts/deleted/{id}", "/accounts/{id}/restore", "/accounts/{id}"');
  });

  it("derives the localization of the web API: the locales, one catalog per locale and the texts the generated tests expect", () => {
    const { webApi } = new DotNetApplicationTransformer().transform({
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "io.github.jtsato.walletservice",
      entities: [
        {
          name: "Wallet",
          attributes: [
            identifier,
            { name: "balance", type: "decimal", required: true, identifier: false },
            { name: "note", type: "string", required: false, identifier: false },
          ],
        },
        { name: "Marker", attributes: [{ name: "id", type: "uuid", required: false, identifier: true }] },
      ],
    });
    const keysOf = (tag: string): readonly string[] =>
      (webApi.localization.catalogs.find((catalog) => catalog.tag === tag)?.entries ?? []).map(({ key }) => key);

    expect(webApi.localization).toMatchObject({
      defaultLocale: "en",
      locales: [
        { tag: "en", language: "en" },
        { tag: "pt-BR", language: "pt" },
      ],
      testLocale: "pt-BR",
      sampleKey: "common.identifier.required",
      sampleText: "Identificador é obrigatório.",
      testInternalServerErrorMessage: "Erro interno do servidor.",
      conflictFieldKey: "common.conflict.value.duplicate",
      conflictFieldMessage: "Value is already in use.",
      testConflictFieldMessage: "O valor já está em uso.",
    });
    expect(webApi.localization.catalogs.map((catalog) => catalog.tag)).toEqual(["en", "pt-BR"]);
    expect(keysOf("en")).toEqual(keysOf("pt-BR"));
    expect(webApi.localization.catalogs[1]?.entries.slice(-5)).toEqual([
      { key: "wallet.balance.required", text: "O campo Balance é obrigatório." },
      { key: "wallet.not-found", text: "Recurso Wallet não encontrado." },
      { key: "wallet.already-exists", text: "Recurso Wallet já existe." },
      { key: "marker.not-found", text: "Recurso Marker não encontrado." },
      { key: "marker.already-exists", text: "Recurso Marker já existe." },
    ]);
    expect(webApi.localization.catalogs[0]?.entries.slice(-5)).toEqual([
      { key: "wallet.balance.required", text: "Balance is required." },
      { key: "wallet.not-found", text: "Wallet was not found." },
      { key: "wallet.already-exists", text: "Wallet already exists." },
      { key: "marker.not-found", text: "Marker was not found." },
      { key: "marker.already-exists", text: "Marker already exists." },
    ]);
  });

  it("leaves a not required attribute and the identifier out of the entity-specific keys", () => {
    const { webApi } = new DotNetApplicationTransformer().transform(
      applicationWith({ name: "note", type: "string", required: false, identifier: false }),
    );

    expect(webApi.localization.catalogs[0]?.entries.map(({ key }) => key).filter((key) => key.startsWith("wallet."))).toEqual([
      "wallet.not-found",
      "wallet.already-exists",
    ]);
  });
});

describe("DotNetApplicationTransformer update, partial update and delete", () => {
  const entry = (attributes: readonly Attribute[], name = "LedgerEntry") =>
    new DotNetApplicationTransformer().transform({
      ...applicationWith(),
      entities: [{ name, attributes: [...attributes] }],
    }).entities[0] as ReturnType<DotNetApplicationTransformer["transform"]>["entities"][number];
  const amount: Attribute = { name: "amount", type: "decimal", required: true, identifier: false };
  const note: Attribute = { name: "note", type: "string", required: false, identifier: false };
  const postedAt: Attribute = { name: "postedAt", type: "datetime", required: true, identifier: false };
  const ledger = (): ReturnType<typeof entry> => entry([identifier, amount, note, postedAt]);

  it("validates an update like a create and a delete by its identifier, all on the command", () => {
    const model = ledger();

    expect(model.updateViolations).toEqual(model.createViolations);
    expect(model.deleteViolations).toEqual([{
      condition: "command.Id is null",
      field: "id",
      messageKey: "common.identifier.required",
      defaultMessage: "Identifier is required.",
    }]);
  });

  it("validates a partial update by the identifier, a supplied null of a required value and nothing supplied, in that order", () => {
    expect(ledger().patchViolations).toEqual([
      {
        condition: "command.Id is null",
        field: "id",
        messageKey: "common.identifier.required",
        defaultMessage: "Identifier is required.",
      },
      {
        condition: "command.AmountProvided && command.Amount is null",
        field: "amount",
        messageKey: "ledgerentry.amount.required",
        defaultMessage: "Amount is required.",
      },
      {
        condition: "command.PostedAtProvided && command.PostedAt is null",
        field: "postedAt",
        messageKey: "ledgerentry.postedAt.required",
        defaultMessage: "PostedAt is required.",
      },
      {
        condition: "!(command.AmountProvided || command.NoteProvided || command.PostedAtProvided)",
        field: "command",
        messageKey: "common.patch.field.required",
        defaultMessage: "At least one field must be provided.",
      },
    ]);
  });

  it("checks a supplied required string for blank and merges every mutable value over the stored one", () => {
    const model = entry([
      { name: "code", type: "string", required: true, identifier: true },
      { name: "title", type: "string", required: true, identifier: false },
      { name: "limit", type: "int32", required: false, identifier: false },
    ], "Ledger");

    expect(model.patchViolations[1]?.condition).toBe("command.TitleProvided && string.IsNullOrWhiteSpace(command.Title)");
    expect(model.mutableProperties.map(({ name, providedName, patchValue }) => [name, providedName, patchValue])).toEqual([
      ["Title", "TitleProvided", "command.TitleProvided ? command.Title! : current.Title"],
      ["Limit", "LimitProvided", "command.LimitProvided ? command.Limit : current.Limit"],
    ]);
  });

  it("replaces every value but the identifier with its second sample", () => {
    expect(ledger().updatedInitializers).toEqual([
      { name: "Id", value: "new Guid(\"00000000-0000-4000-8000-000000000001\")" },
      { name: "Amount", value: "2.5m" },
      { name: "Note", value: "\"sample-2\"" },
      { name: "PostedAt", value: "new DateTimeOffset(2025, 1, 2, 0, 0, 0, TimeSpan.Zero)" },
    ]);
  });

  it("derives one apply test from the first mutable value, one clear test per optional value and one rejection per required value", () => {
    const model = ledger();

    expect(model.patchApplyTests).toEqual([{
      methodName: "AppliesTheSuppliedValueAndKeepsTheRest",
      commandInitializers: [
        { name: "Id", value: "new Guid(\"00000000-0000-4000-8000-000000000001\")" },
        { name: "Amount", value: "2.5m" },
        { name: "AmountProvided", value: "true" },
      ],
      expectedInitializers: [
        { name: "Id", value: "new Guid(\"00000000-0000-4000-8000-000000000001\")" },
        { name: "Amount", value: "2.5m" },
        { name: "Note", value: "\"sample\"" },
        { name: "PostedAt", value: "new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero)" },
      ],
    }]);
    expect(model.patchClearTests.map((test) => [test.methodName, test.commandInitializers.map(({ name, value }) => `${name}=${value}`)])).toEqual([
      ["ClearsNoteWhenSuppliedAsNull", ["Id=new Guid(\"00000000-0000-4000-8000-000000000001\")", "Note=null", "NoteProvided=true"]],
    ]);
    expect(model.patchClearTests[0]?.expectedInitializers.find(({ name }) => name === "Note")?.value).toBe("null");
    expect(model.patchRejectNullTests.map((test) => [test.methodName, test.violations.map(({ field }) => field)])).toEqual([
      ["RejectsAmountSuppliedAsNull", ["amount"]],
      ["RejectsPostedAtSuppliedAsNull", ["postedAt"]],
    ]);
    expect(model.patchNotFoundTests).toHaveLength(1);
    expect(model.patchEmptyTest).toEqual({
      methodName: "RejectsAnEmptyPatch",
      commandInitializers: [{ name: "Id", value: "new Guid(\"00000000-0000-4000-8000-000000000001\")" }],
      violations: [{ field: "command", messageKey: "common.patch.field.required", defaultMessage: "At least one field must be provided." }],
    });
    expect(model.patchMissingIdentifierTest.violations.map(({ field }) => field)).toEqual(["id"]);
    expect(model.patchMissingIdentifierTest.commandInitializers.map(({ name }) => name)).toEqual(["Amount", "AmountProvided"]);
  });

  it("describes the web tests of a replacement and a partial update", () => {
    const { web } = ledger();

    expect(web.updateOperationName).toBe("UpdateLedgerEntry");
    expect(web.patchOperationName).toBe("PatchLedgerEntry");
    expect(web.deleteOperationName).toBe("DeleteLedgerEntry");
    expect(web.updatedBody).toContain("\"note\":\"sample-2\"");
    expect(web.updatedBody).toContain("\"id\":\"00000000-0000-4000-8000-000000000001\"");
    expect(web.updateBodyWithOtherIdentifier).toContain("\"id\":\"00000000-0000-4000-8000-000000000002\"");
    expect(web.patchApplyTests).toHaveLength(1);
    expect(web.patchClearTests[0]?.requestBody).toBe("{\"note\":null}");
    expect(web.patchRejectNullTests[0]).toEqual({ requestBody: "{\"amount\":null}", field: "amount", message: "Amount is required." });
    expect(web.updateMistypedTests[0]?.field).toBe("amount");
  });

  it("derives no value test for an entity that has only its identifier, and still rejects every partial update as empty", () => {
    const model = entry([identifier], "Marker");

    expect(model.mutableProperties).toEqual([]);
    expect(model.patchViolations.map(({ condition }) => condition)).toEqual(["command.Id is null", "true"]);
    expect(model.patchApplyTests).toEqual([]);
    expect(model.patchClearTests).toEqual([]);
    expect(model.patchRejectNullTests).toEqual([]);
    expect(model.patchNotFoundTests).toEqual([]);
    expect(model.patchMissingIdentifierTest.commandInitializers).toEqual([]);
    expect(model.patchMissingIdentifierTest.violations.map(({ field }) => field)).toEqual(["id", "command"]);
    expect(model.web).toMatchObject({
      patchApplyTests: [],
      patchClearTests: [],
      patchRejectNullTests: [],
      updateMissingValueTests: [],
      updateMistypedTests: [],
    });
  });

  it("offers a clear test only for optional values and a missing-value test only for required ones", () => {
    const optionalOnly = entry([identifier, note]);
    const requiredOnly = entry([identifier, amount]);

    expect(optionalOnly.web.updateMissingValueTests).toEqual([]);
    expect(optionalOnly.web.patchRejectNullTests).toEqual([]);
    expect(optionalOnly.web.patchClearTests).toHaveLength(1);
    expect(requiredOnly.web.patchClearTests).toEqual([]);
    expect(requiredOnly.web.updateMissingValueTests).toHaveLength(1);
  });
});

describe("DotNetApplicationTransformer uniqueness", () => {
  const amount: Attribute = { name: "amount", type: "decimal", required: true, identifier: false, unique: true };
  const code: Attribute = { name: "code", type: "string", required: false, identifier: false, unique: true };
  const label: Attribute = { name: "label", type: "string", required: true, identifier: false };
  const day: Attribute = { name: "day", type: "date", required: false, identifier: false };
  const entry = (attributes: readonly Attribute[], uniqueGroups?: readonly (readonly string[])[]) =>
    new DotNetApplicationTransformer().transform({
      ...applicationWith(),
      entities: [{ name: "Item", attributes: [...attributes], ...(uniqueGroups === undefined ? {} : { uniqueGroups }) }],
    }).entities[0] as ReturnType<DotNetApplicationTransformer["transform"]>["entities"][number];

  it("checks only the identifier when nothing is unique, and has no uniqueness test", () => {
    const model = entry([identifier, label]);

    expect(model.uniqueness).toMatchObject({
      alreadyExistsMessageKey: "item.already-exists",
      conflictFieldMessageKey: "common.conflict.value.duplicate",
      identifierField: "id",
      checks: [],
      duplicateIdentifierFieldsLiteral: '"id"',
      conflictTests: [],
      acceptTests: [],
      ownValueTests: [],
      updateConflictTests: [],
      httpConflictTests: [],
    });
    expect(model.uniqueness.httpDuplicateFieldsJson).toBe('[{"name":"id","message":"Value is already in use."}]');
  });

  it("derives one check per unique attribute and group, with a presence guard only on an optional member", () => {
    const model = entry([identifier, amount, code, label, day], [["label", "day"]]);

    expect(model.uniqueness.checks).toEqual([
      { condition: "activeOthers.Any(other => other.Amount == candidate.Amount)", fieldsLiteral: '"amount"' },
      {
        condition: "candidate.Code is not null && activeOthers.Any(other => other.Code == candidate.Code)",
        fieldsLiteral: '"code"',
      },
      {
        condition:
          "candidate.Day is not null && activeOthers.Any(other => other.Label == candidate.Label && other.Day == candidate.Day)",
        fieldsLiteral: '"label", "day"',
      },
    ]);
  });

  it("derives a rejection per check, accepted partial and absent scenarios, and the update and HTTP tests from the first rejection", () => {
    const model = entry([identifier, amount, code, label, day], [["label", "day"]]);
    const { uniqueness } = model;

    expect(uniqueness.conflictTests.map((test) => [test.methodName, test.fieldsLiteral])).toEqual([
      ["RejectsADuplicateValueOfAmount", '"amount"'],
      ["RejectsADuplicateValueOfCode", '"code"'],
      ["RejectsADuplicateGroup1", '"label", "day"'],
    ]);
    expect(uniqueness.acceptTests.map((test) => test.methodName)).toEqual([
      "AcceptsAPartialMatchOfGroup1",
      "AcceptsAnAbsentValueOfCode",
      "AcceptsAnAbsentMemberOfGroup1",
    ]);
    // The absent scenario stores the attribute as null and leaves it null in the candidate.
    const absent = uniqueness.acceptTests[1];
    expect(absent?.storedInitializers.find((initializer) => initializer.name === "Code")?.value).toBe("null");
    expect(absent?.candidateInitializers.find((initializer) => initializer.name === "Code")?.value).toBe("null");
    expect(absent?.candidateInitializers.find((initializer) => initializer.name === "Amount")?.value).toBe("2.5m");
    expect(uniqueness.ownValueTests).toEqual([{ methodName: "AcceptsTheOwnUniqueValues" }]);
    expect(uniqueness.updateConflictTests).toHaveLength(1);
    expect(uniqueness.updateConflictTests[0]).toMatchObject({ fieldsLiteral: '"amount"' });
    expect(uniqueness.httpConflictTests).toEqual([{
      requestBody:
        '{"id":"00000000-0000-4000-8000-000000000002","amount":1.5,"code":"sample-2","label":"sample-2","day":"2025-01-02"}',
      fieldsJson: '[{"name":"amount","message":"Value is already in use."}]',
      localizedFieldsJson: '[{"name":"amount","message":"O valor já está em uso."}]',
    }]);
    expect(uniqueness.duplicateIdentifierFieldsLiteral).toBe('"id", "amount", "code", "label", "day"');
  });

  it("skips the partial and absent scenarios a unique member would turn into a conflict", () => {
    const only = entry([identifier, amount, { ...day, unique: true }], [["amount", "day"]]);

    // Every member is unique on its own: there is nothing to keep alone, and the rest of the group still matches.
    expect(only.uniqueness.acceptTests.map((test) => test.methodName)).toEqual(["AcceptsAnAbsentValueOfDay"]);
    expect(only.uniqueness.conflictTests.map((test) => test.fieldsLiteral)).toEqual([
      '"amount"',
      '"day"',
      '"amount", "day"',
    ]);
  });

  it("ignores an identifier declared unique, and gives the tie sort test an attribute that is not unique", () => {
    const model = entry([{ ...identifier, unique: true }, amount, label]);

    expect(model.uniqueness.checks).toHaveLength(1);
    expect(model.page.tieSortTests).toEqual([{
      field: "label",
      tiedInitializers: [
        { name: "Id", value: 'new Guid("00000000-0000-4000-8000-000000000002")' },
        { name: "Amount", value: "2.5m" },
        { name: "Label", value: '"sample"' },
      ],
    }]);
    expect(entry([identifier, amount]).page.tieSortTests).toEqual([]);
  });
});
