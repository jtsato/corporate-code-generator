import { describe, expect, it } from "vitest";

import type { ApplicationModel, Attribute, PrimitiveType } from "@corporate-code-generator/core";

import { DotNetModelValidationError } from "../src/validation/DotNetModelValidationError.js";
import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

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
    });
    expect(model.entities[0]?.names).toEqual({
      createCommand: "CreateWalletCommand",
      createCommandValidator: "CreateWalletCommandValidator",
      createGateway: "ICreateWalletGateway",
      createGatewayFake: "FakeCreateWalletGateway",
      createUseCaseInterface: "ICreateWalletUseCase",
      createUseCase: "CreateWalletUseCase",
      createUseCaseTests: "CreateWalletUseCaseTests",
      getByIdQuery: "GetWalletByIdQuery",
      getByIdQueryValidator: "GetWalletByIdQueryValidator",
      getByIdGateway: "IGetWalletByIdGateway",
      getByIdGatewayFake: "FakeGetWalletByIdGateway",
      getByIdUseCaseInterface: "IGetWalletByIdUseCase",
      getByIdUseCase: "GetWalletByIdUseCase",
      getByIdUseCaseTests: "GetWalletByIdUseCaseTests",
      persistenceEntity: "WalletEntity",
      mapper: "WalletMapper",
      repository: "WalletRepository",
      createProvider: "CreateWalletProvider",
      getByIdProvider: "GetWalletByIdProvider",
      createProviderTests: "CreateWalletProviderTests",
      getByIdProviderTests: "GetWalletByIdProviderTests",
      createRequest: "CreateWalletRequest",
      response: "WalletResponse",
      presenter: "WalletPresenter",
      endpoints: "WalletEndpoints",
      endpointGatewayFake: "FakeWalletGateway",
      createEndpointTests: "CreateWalletEndpointTests",
      getByIdEndpointTests: "GetWalletByIdEndpointTests",
    });
  });

  it("describes the identifier for the query, the gateway and the tests", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.entities[0]?.identifier).toEqual({
      name: "Id",
      type: "Guid",
      inputType: "Guid?",
      queryValue: "query.Id!.Value",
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
      },
      invalidValueMessageKey: "common.error.invalid-value",
      invalidValueMessage: "Invalid value.",
      internalServerErrorMessage: "Internal server error.",
      unhandledExceptionLogMessage: "Unhandled exception.",
      registrationsUsings: [
        "System.Text.Json.Serialization",
        "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Exceptions",
        "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.EntryPoints",
        "Microsoft.AspNetCore.Builder",
        "Microsoft.AspNetCore.Routing",
        "Microsoft.Extensions.DependencyInjection",
      ],
      endpointMapMethods: ["MapWalletEndpoints"],
    });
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
      route: "/ledger-entrys",
      tag: "ledger-entrys",
      createOperationName: "CreateLedgerEntry",
      getByIdOperationName: "GetLedgerEntryById",
      mapMethodName: "MapLedgerEntryEndpoints",
      requestUsings: ["Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters"],
      identifierParsers: [{ type: "Guid" }],
      queryIdentifierValue: "value",
      locationValue: "InvariantText.Format(model.Id)",
      identifierJsonName: "id",
      sampleRouteValue: "00000000-0000-4000-8000-000000000001",
      sampleBody:
        "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"amount\":1.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\"}",
      mistypedBody:
        "{\"id\":\"rejected-value\",\"amount\":1.5,\"note\":\"sample\",\"postedAt\":\"2025-01-01T00:00:00+00:00\"}",
      missingFields:
        "{\"name\":\"id\",\"message\":\"Identifier is required.\"},{\"name\":\"amount\",\"message\":\"Amount is required.\"},{\"name\":\"postedAt\",\"message\":\"PostedAt is required.\"}",
      malformedIdentifierTests: [{ path: "/ledger-entrys/rejected-value" }],
      invalidValueMessageKey: "common.error.invalid-value",
      invalidValueMessage: "Invalid value.",
      invalidRequestMessage: "Invalid request.",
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
      "Microsoft.AspNetCore.Mvc.Testing",
      "Xunit",
    ]);
  });

  it("registers every service as a singleton, in the order repository, providers, use cases per entity", () => {
    const { bootstrap } = new DotNetApplicationTransformer().transform(twoEntities);

    expect(bootstrap.coreRegistrations).toEqual([
      { method: "AddSingleton", typeArguments: "ICreateWalletUseCase, CreateWalletUseCase" },
      { method: "AddSingleton", typeArguments: "IGetWalletByIdUseCase, GetWalletByIdUseCase" },
      { method: "AddSingleton", typeArguments: "ICreateAccountUseCase, CreateAccountUseCase" },
      { method: "AddSingleton", typeArguments: "IGetAccountByIdUseCase, GetAccountByIdUseCase" },
    ]);
    expect(bootstrap.infraPersistenceRegistrations).toEqual([
      { method: "AddSingleton", typeArguments: "WalletRepository" },
      { method: "AddSingleton", typeArguments: "ICreateWalletGateway, CreateWalletProvider" },
      { method: "AddSingleton", typeArguments: "IGetWalletByIdGateway, GetWalletByIdProvider" },
      { method: "AddSingleton", typeArguments: "AccountRepository" },
      { method: "AddSingleton", typeArguments: "ICreateAccountGateway, CreateAccountProvider" },
      { method: "AddSingleton", typeArguments: "IGetAccountByIdGateway, GetAccountByIdProvider" },
    ]);
  });

  it("describes the tests of every entity and the OpenAPI document the application must serve", () => {
    const { bootstrap } = new DotNetApplicationTransformer().transform(twoEntities);

    expect(bootstrap.entities).toHaveLength(2);
    expect(bootstrap.entities[0]).toEqual({
      typeName: "Wallet",
      singletonTestName: "RegistersTheWalletServicesAsSingletons",
      roundTripTestName: "CreatesWalletThenReadsItBack",
      singletonAssertions: [
        { service: "ICreateWalletUseCase", implementation: "CreateWalletUseCase" },
        { service: "IGetWalletByIdUseCase", implementation: "GetWalletByIdUseCase" },
        { service: "ICreateWalletGateway", implementation: "CreateWalletProvider" },
        { service: "IGetWalletByIdGateway", implementation: "GetWalletByIdProvider" },
        { service: "WalletRepository", implementation: "WalletRepository" },
      ],
      route: "/wallets",
      sampleRouteValue: "00000000-0000-4000-8000-000000000001",
      sampleBody: "{\"id\":\"00000000-0000-4000-8000-000000000001\",\"balance\":1.5}",
      createOperationName: "CreateWallet",
      getByIdOperationName: "GetWalletById",
    });
    expect(bootstrap.entities[1]).toMatchObject({ typeName: "Account", route: "/accounts", sampleRouteValue: "sample" });
    expect(bootstrap.openApiPathsLiteral).toBe('"/wallets", "/wallets/{id}", "/accounts", "/accounts/{id}"');
  });
});
