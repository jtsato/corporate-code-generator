import { describe, expect, it } from "vitest";
import { primitiveTypes, type Entity, type GenerationRequest, type PrimitiveType } from "@corporate-code-generator/core";
import { JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer } from "../src/index.js";

function buildRequest(overrides?: Partial<GenerationRequest>): GenerationRequest {
  const appOverrides = overrides?.application;
  const entities = appOverrides?.entities ?? [{ name: "Wallet", attributes: [{ name: "id", type: "uuid", identifier: true }, { name: "balance", type: "decimal", identifier: false }] }];
  return {
    application: {
      schemaVersion: appOverrides?.schemaVersion ?? "1.0",
      name: appOverrides?.name ?? "wallet-service",
      namespace: appOverrides?.namespace ?? "io.github.jtsato.walletservice",
      entities,
    },
    profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [], ...overrides?.profile },
    modules: overrides?.modules ?? [{ id: "entrypoints-rest", requires: [] }],
  };
}

describe("JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer", () => {
  it("derives the exact REST filter operator contract for every primitive type", () => {
    // Independent contract: do not derive these expectations from the producer or generated tests.
    const expected: Record<PrimitiveType, readonly string[]> = {
      string: ["EQ", "NE", "CONTAINS", "STARTS", "ENDS", "IN", "IS_NULL", "NOT_NULL"],
      boolean: ["EQ", "NE", "IN", "IS_NULL", "NOT_NULL"],
      int32: ["EQ", "NE", "GT", "GTE", "LT", "LTE", "IN", "IS_NULL", "NOT_NULL"],
      int64: ["EQ", "NE", "GT", "GTE", "LT", "LTE", "IN", "IS_NULL", "NOT_NULL"],
      decimal: ["EQ", "NE", "GT", "GTE", "LT", "LTE", "IN", "IS_NULL", "NOT_NULL"],
      uuid: ["EQ", "NE", "IN", "IS_NULL", "NOT_NULL"],
      date: ["EQ", "NE", "GT", "GTE", "LT", "LTE", "IN", "IS_NULL", "NOT_NULL"],
      datetime: ["EQ", "NE", "GT", "GTE", "LT", "LTE", "IN", "IS_NULL", "NOT_NULL"],
    };
    expect(Object.keys(expected).sort()).toEqual([...primitiveTypes].sort());
    const attributes = [
      { name: "id", type: "uuid" as const, identifier: true },
      ...primitiveTypes.map((type) => ({ name: `field_${type}`, type, identifier: false })),
    ];
    const request = buildRequest();
    const artifacts = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce({
      ...request, application: { ...request.application, entities: [{ name: "Record", attributes }] },
    });
    const definitions = artifacts.filter((artifact) => artifact.templateId === "entrypoints-rest-domain-filter-definition");
    expect(definitions).toHaveLength(1);
    expect(definitions[0]!.model).toMatchObject({
      className: "RecordRestFilterDefinition",
      fields: [
        { name: "id", operators: ["EQ", "NE", "IN", "IS_NULL", "NOT_NULL"] },
        ...primitiveTypes.map((type) => ({ name: `field_${type}`, operators: expected[type] })),
      ],
    });
    const fields = (definitions[0]!.model as { fields: { name: string; operators: string[] }[] }).fields;
    expect(fields).toHaveLength(attributes.length);
    for (const field of fields) {
      expect(new Set(field.operators).size, field.name).toBe(field.operators.length);
      expect(field.operators, field.name).toEqual(expect.arrayContaining(["EQ", "NE", "IN", "IS_NULL", "NOT_NULL"]));
    }
  });
  it("produces a delegating controller then a response with a domain factory", () => {
    const producer = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer();
    const artifacts = producer.produce({
      application: { schemaVersion: "1.0", name: "wallet-service", namespace: "io.github.jtsato.walletservice", entities: [
        { name: "Wallet", attributes: [{ name: "id", type: "uuid", identifier: true }, { name: "balance", type: "decimal", identifier: false }] },
      ] },
      profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
      modules: [{ id: "entrypoints-rest", requires: [] }],
    });
    expect(producer.profileId).toBe("java-spring-clean-multimodule");
    expect(producer.moduleId).toBe("entrypoints-rest");
    expect(artifacts.map((artifact) => artifact.templateId)).toEqual(["entrypoints-rest-api", "entrypoints-rest-controller", "entrypoints-rest-response", "entrypoints-rest-domain-create-request", "entrypoints-rest-domain-update-request", "entrypoints-rest-domain-patch-request", "entrypoints-rest-tombstone-response", "entrypoints-rest-controller-test", "entrypoints-rest-filter-operator", "entrypoints-rest-filter-field-definition", "entrypoints-rest-filter-definition", "entrypoints-rest-filter-parser", "entrypoints-rest-filter-parser-test", "entrypoints-rest-domain-filter-definition", "entrypoints-rest-domain-filter-definition-test", "entrypoints-rest-common-sort-field-definition", "entrypoints-rest-common-sort-definition", "entrypoints-rest-common-sort-parser", "entrypoints-rest-common-sort-parser-test", "entrypoints-rest-domain-sort-definition", "entrypoints-rest-domain-sort-definition-test", "entrypoints-rest-response-status", "entrypoints-rest-page-response", "entrypoints-rest-tombstone-page-response", "entrypoints-rest-test-application"]);
    expect(artifacts[0]).toMatchObject({
      templateId: "entrypoints-rest-api",
      outputVariables: { packagePath: "io/github/jtsato/walletservice", domainName: "wallet", className: "WalletApi" },
      model: { apiClassName: "WalletApi", tagName: "Wallets" },
    });
    expect(artifacts.slice(1, 4)).toMatchObject([
      {
        outputVariables: { packagePath: "io/github/jtsato/walletservice", domainName: "wallet", className: "WalletController" },
        model: {
          packageName: "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet",
          requestMapping: "/wallets",
          useCaseType: "FindWalletsByFilterPageUseCase",
          useCaseFieldName: "findWalletsByFilterPageUseCase",
          useCaseExecuteMethodName: "execute",
          byIdUseCaseType: "FindWalletByIdUseCase",
          byIdUseCaseFieldName: "findWalletByIdUseCase",
          identifierType: "UUID",
          identifierParameterName: "id",
          findByIdMethodName: "findById",
          responseFactoryMethodName: "from",
          filterParameterName: "filter",
          filterParameterType: "List<String>",
          filterExpressionType: "FilterExpression",
          filterParserType: "RestFilterParser",
          filterParserMethodName: "parse",
          filterDefinitionType: "WalletRestFilterDefinition",
          filterDefinitionFactoryMethodName: "create",
          sortParameterName: "sort",
          sortParameterType: "List<String>",
          sortParameterDescription: "Sort expression as <field>:<direction>. Repeat to apply multiple orders in order. Fields: id, balance. Directions: asc, desc.",
          sortParameterExample: "balance:desc",
          sortOrdersType: "List",
          sortOrderType: "SortOrder",
          sortParserType: "RestSortParser",
          sortParserMethodName: "parse",
          sortDefinitionType: "WalletRestSortDefinition",
          sortDefinitionFactoryMethodName: "create",
          createUseCaseType: "CreateWalletUseCase",
          createUseCaseFieldName: "createWalletUseCase",
          createUseCaseExecuteMethodName: "execute",
          createRequestType: "CreateWalletRequest",
          createRequestPackageName: "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.request",
          createMethodName: "create",
          createOperationSummary: "Create wallet",
          createOperationDescription: "Creates a wallet.",
          createResponseStatus: "201",
          updateUseCaseType: "UpdateWalletUseCase",
          updateUseCaseFieldName: "updateWalletUseCase",
          updateUseCaseExecuteMethodName: "execute",
          updateRequestType: "UpdateWalletRequest",
          updateMethodName: "update",
          updateOperationSummary: "Update wallet",
          updateOperationDescription: "Updates a wallet.",
          deleteUseCaseType: "DeleteWalletUseCase",
          deleteUseCaseFieldName: "deleteWalletUseCase",
          deleteUseCaseExecuteMethodName: "execute",
          deleteCommandType: "DeleteWalletCommand",
          deleteMethodName: "delete",
          deleteOperationSummary: "Delete wallet",
          deleteOperationDescription: "Deletes a wallet.",
          deleteResponseStatus: "204",
          patchUseCaseType: "PatchWalletUseCase",
          patchUseCaseFieldName: "patchWalletUseCase",
          patchUseCaseExecuteMethodName: "execute",
          patchRequestType: "PatchWalletRequest",
          patchMethodName: "patch",
          patchOperationSummary: "Patch wallet",
          patchOperationDescription: "Partially updates a wallet.",
          patchResponseStatus: "200",
          imports: [
          "io.github.jtsato.walletservice.core.common.filter.FilterExpression",
          "io.github.jtsato.walletservice.core.common.paging.PageRequest",
          "io.github.jtsato.walletservice.core.common.paging.PageResult",
          "io.github.jtsato.walletservice.core.common.paging.SortOrder",
          "io.github.jtsato.walletservice.core.domains.wallet.model.Wallet",
          "io.github.jtsato.walletservice.core.domains.wallet.model.WalletTombstone",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.create.CreateWalletUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.delete.DeleteWalletCommand",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.delete.DeleteWalletUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.find.FindDeletedWalletByIdUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.find.FindDeletedWalletsByFilterPageUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.find.FindWalletByIdUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.find.FindWalletsByFilterPageUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.patch.PatchWalletUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.restore.RestoreWalletCommand",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.restore.RestoreWalletUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.update.UpdateWalletUseCase",
          "io.github.jtsato.walletservice.entrypoint.rest.common.filter.RestFilterParser",
          "io.github.jtsato.walletservice.entrypoint.rest.common.sort.RestSortParser",
          "io.github.jtsato.walletservice.entrypoint.rest.common.WalletPageResponse",
          "io.github.jtsato.walletservice.entrypoint.rest.common.WalletTombstonePageResponse",
          "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.filter.WalletRestFilterDefinition",
          "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.request.CreateWalletRequest",
          "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.request.PatchWalletRequest",
          "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.request.UpdateWalletRequest",
          "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.sort.WalletRestSortDefinition",
          "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.WalletTombstoneResponse",
            "java.net.URI",
            "java.util.List",
            "java.util.UUID",
            "org.springframework.http.ResponseEntity",
          "org.springframework.web.bind.annotation.DeleteMapping",
          "org.springframework.web.bind.annotation.GetMapping",
          "org.springframework.web.bind.annotation.PatchMapping",
          "org.springframework.web.bind.annotation.PathVariable",
          "org.springframework.web.bind.annotation.PostMapping",
          "org.springframework.web.bind.annotation.PutMapping",
            "org.springframework.web.bind.annotation.RequestBody",
            "org.springframework.web.bind.annotation.RequestMapping",
            "org.springframework.web.bind.annotation.RequestParam",
            "org.springframework.web.bind.annotation.RestController",
          ],
        },
      },
      {
        outputVariables: { packagePath: "io/github/jtsato/walletservice", domainName: "wallet", className: "WalletResponse" },
        model: {
          components: [{ name: "id", type: "UUID" }, { name: "balance", type: "BigDecimal" }],
          factoryMethodName: "from",
          factoryParameterType: "Wallet",
          factoryParameterName: "wallet",
          factoryArguments: ["wallet.getId()", "wallet.getBalance()"],
          imports: [
            "io.github.jtsato.walletservice.core.domains.wallet.model.Wallet",
            "java.math.BigDecimal",
            "java.util.UUID",
          ],
        },
      },
      {
        outputVariables: { packagePath: "io/github/jtsato/walletservice", domainName: "wallet", className: "CreateWalletRequest" },
        model: {
          packageName: "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.request",
          recordName: "CreateWalletRequest",
          commandType: "CreateWalletCommand",
          commandPackageName: "io.github.jtsato.walletservice.core.domains.wallet.usecase.create",
          components: [{ name: "id", type: "UUID" }, { name: "balance", type: "BigDecimal" }],
          commandArguments: ["id", "balance"],
          imports: [
            "io.github.jtsato.walletservice.core.domains.wallet.usecase.create.CreateWalletCommand",
            "java.math.BigDecimal",
            "java.util.UUID",
          ],
        },
      },
    ]);
    expect(artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-domain-update-request")).toMatchObject({
      outputVariables: { packagePath: "io/github/jtsato/walletservice", domainName: "wallet", className: "UpdateWalletRequest" },
      model: {
        packageName: "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.request",
        recordName: "UpdateWalletRequest",
        commandType: "UpdateWalletCommand",
        components: [{ name: "balance", type: "BigDecimal" }],
        commandArguments: ["id", "balance"],
        imports: expect.arrayContaining([
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.update.UpdateWalletCommand",
          "java.math.BigDecimal",
          "java.util.UUID",
        ]),
      },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-domain-patch-request")).toMatchObject({
      outputVariables: { packagePath: "io/github/jtsato/walletservice", domainName: "wallet", className: "PatchWalletRequest" },
      model: {
        packageName: "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.request",
        className: "PatchWalletRequest",
        commandType: "PatchWalletCommand",
        components: [{ name: "balance", type: "BigDecimal" }],
        commandArguments: ["id", "balance", "balanceProvided"],
        imports: expect.arrayContaining([
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.patch.PatchWalletCommand",
          "java.math.BigDecimal",
          "java.util.UUID",
        ]),
      },
    });
    expect(artifacts.filter((artifact) => [
      "entrypoints-rest-filter-operator", "entrypoints-rest-filter-field-definition", "entrypoints-rest-filter-definition", "entrypoints-rest-filter-parser", "entrypoints-rest-filter-parser-test",
      "entrypoints-rest-domain-filter-definition", "entrypoints-rest-domain-filter-definition-test", "entrypoints-rest-common-sort-field-definition", "entrypoints-rest-common-sort-definition", "entrypoints-rest-common-sort-parser", "entrypoints-rest-common-sort-parser-test", "entrypoints-rest-domain-sort-definition", "entrypoints-rest-domain-sort-definition-test",
    ].includes(artifact.templateId))).toMatchObject([
      { templateId: "entrypoints-rest-filter-operator", model: { packageName: "io.github.jtsato.walletservice.entrypoint.rest.common.filter", coreFilterPackage: "io.github.jtsato.walletservice.core.common.filter" } },
      { templateId: "entrypoints-rest-filter-field-definition" }, { templateId: "entrypoints-rest-filter-definition" }, { templateId: "entrypoints-rest-filter-parser" }, { templateId: "entrypoints-rest-filter-parser-test" },
      { templateId: "entrypoints-rest-domain-filter-definition", model: { packageName: "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.filter" } }, { templateId: "entrypoints-rest-domain-filter-definition-test" },
      { templateId: "entrypoints-rest-common-sort-field-definition" }, { templateId: "entrypoints-rest-common-sort-definition" }, { templateId: "entrypoints-rest-common-sort-parser" }, { templateId: "entrypoints-rest-common-sort-parser-test" },
      { templateId: "entrypoints-rest-domain-sort-definition", model: { packageName: "io.github.jtsato.walletservice.entrypoint.rest.domains.wallet.sort", fields: [{ publicName: "id", domainName: "id" }, { publicName: "balance", domainName: "balance" }] } }, { templateId: "entrypoints-rest-domain-sort-definition-test" },
    ]);
  });

  it("derives the create Location accessor from a non-id identifier attribute", () => {
    const producer = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer();
    const artifacts = producer.produce({
      application: { schemaVersion: "1.0", name: "catalog-service", namespace: "example.catalog", entities: [
        { name: "Product", attributes: [{ name: "code", type: "string", identifier: true }, { name: "name", type: "string", identifier: false }] },
      ] },
      profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
      modules: [{ id: "entrypoints-rest", requires: [] }],
    });

    expect(artifacts[0]?.model).toMatchObject({ identifierAccessorName: "getCode" });
  });

  it("prepares explicit deleted-query and restore routes", () => {
    const producer = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer();
    const artifacts = producer.produce({
      application: { schemaVersion: "1.0", name: "wallet-service", namespace: "io.github.jtsato.walletservice", entities: [
        { name: "Wallet", attributes: [{ name: "id", type: "uuid", identifier: true }, { name: "balance", type: "decimal", identifier: false }] },
      ] },
      profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
      modules: [{ id: "entrypoints-rest", requires: [] }],
    });

    expect(artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-controller")?.model).toMatchObject({
      deletedPageResponseClassName: "WalletTombstonePageResponse",
      deletedResponseClassName: "WalletTombstoneResponse",
      deletedByFilterPageUseCaseType: "FindDeletedWalletsByFilterPageUseCase",
      deletedByIdUseCaseType: "FindDeletedWalletByIdUseCase",
      restoreUseCaseType: "RestoreWalletUseCase",
      restoreMethodName: "restore",
      restoreResponseStatus: "204",
    });
    expect(artifacts.map((artifact) => artifact.templateId)).toEqual(expect.arrayContaining([
      "entrypoints-rest-tombstone-response",
      "entrypoints-rest-tombstone-page-response",
    ]));
  });

  it("adds createdAt/updatedAt to WalletResponse and WalletTombstoneResponse when audited", () => {
    const producer = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer();
    const artifacts = producer.produce(buildRequest({ application: { entities: [{ name: "Wallet", attributes: [{ name: "id", type: "uuid", identifier: true }, { name: "balance", type: "decimal", identifier: false }], audited: true }] } }));

    const response = artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-response");
    expect(response?.model).toMatchObject({
      components: expect.arrayContaining([
        { name: "createdAt", type: "LocalDateTime", description: "Wallet createdAt." },
        { name: "updatedAt", type: "LocalDateTime", description: "Wallet updatedAt." },
      ]),
      factoryArguments: expect.arrayContaining(["wallet.getCreatedAt()", "wallet.getUpdatedAt()"]),
    });

    const tombstoneResponse = artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-tombstone-response");
    expect(tombstoneResponse?.model).toMatchObject({
      components: expect.arrayContaining([
        { name: "createdAt", type: "LocalDateTime", description: "Wallet createdAt." },
        { name: "updatedAt", type: "LocalDateTime", description: "Wallet updatedAt." },
        expect.objectContaining({ name: "deletedAt" }),
      ]),
      factoryArguments: expect.arrayContaining(["walletTombstone.getCreatedAt()", "walletTombstone.getUpdatedAt()", "walletTombstone.getDeletedAt()"]),
    });
  });

  it("adapts REST responses, requests and controller tests to relationships", () => {
    const customer: Entity = {
      name: "Customer",
      attributes: [
        { name: "id", type: "int64", required: true, identifier: true },
        { name: "name", type: "string", required: true },
      ],
    };
    const order: Entity = {
      name: "Order",
      attributes: [
        { name: "id", type: "uuid", required: true, identifier: true },
        { name: "status", type: "string", required: false, identifier: false },
      ],
      relationships: [
        { name: "customer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
        { name: "referrer", target: customer, cardinality: "many-to-one", required: false, onDelete: "restrict" },
      ],
    };
    const producer = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer();
    const artifacts = producer.produce(buildRequest({
      application: {
        schemaVersion: "1.1",
        name: "order-service",
        namespace: "io.github.jtsato.orderservice",
        entities: [order, customer],
      },
    }));
    const find = (templateId: string) => artifacts.find((artifact) => artifact.templateId === templateId && artifact.outputVariables?.domainName === "order");

    expect(find("entrypoints-rest-response")?.model).toMatchObject({
      components: [
        { name: "id", type: "UUID" },
        { name: "status", type: "String" },
        { name: "customerId", type: "Long" },
        { name: "referrerId", type: "Long" },
      ],
      factoryArguments: [
        "order.getId()",
        "order.getStatus()",
        "order.getCustomer() == null ? null : order.getCustomer().getId()",
        "order.getReferrer() == null ? null : order.getReferrer().getId()",
      ],
    });
    expect(find("entrypoints-rest-tombstone-response")?.model).toMatchObject({
      components: [
        { name: "id", type: "UUID" },
        { name: "status", type: "String" },
        expect.objectContaining({ name: "deletedAt" }),
      ],
    });

    expect(find("entrypoints-rest-domain-create-request")?.model).toMatchObject({
      components: [
        { name: "id", type: "UUID" },
        { name: "status", type: "String" },
        { name: "customerId", type: "Long" },
        { name: "referrerId", type: "Long" },
      ],
      commandArguments: ["id", "status", "customerId", "referrerId"],
      imports: expect.arrayContaining(["java.util.UUID"]),
    });
    expect(find("entrypoints-rest-domain-update-request")?.model).toMatchObject({
      components: [
        { name: "status", type: "String" },
        { name: "customerId", type: "Long" },
        { name: "referrerId", type: "Long" },
      ],
      commandArguments: ["id", "status", "customerId", "referrerId"],
      imports: expect.arrayContaining(["java.util.UUID"]),
    });
    expect(find("entrypoints-rest-domain-patch-request")?.model).toMatchObject({
      components: [
        { name: "status", type: "String", accessorName: "getStatus", setterName: "setStatus" },
        { name: "customerId", type: "Long", accessorName: "getCustomerId", setterName: "setCustomerId" },
        { name: "referrerId", type: "Long", accessorName: "getReferrerId", setterName: "setReferrerId" },
      ],
      commandArguments: ["id", "status", "statusProvided", "customerId", "customerIdProvided", "referrerId", "referrerIdProvided"],
    });
    expect(find("entrypoints-rest-controller-test")?.model).toMatchObject({
      relationshipFields: [
        {
          constantName: "ORDER_CUSTOMER_ID",
          type: "Long",
          javaExpression: "43L",
          jsonName: "customerId",
          jsonLiteral: "43",
        },
        {
          constantName: "ORDER_REFERRER_ID",
          type: "Long",
          javaExpression: "44L",
          jsonName: "referrerId",
          jsonLiteral: "44",
        },
      ],
      entityConstructorArguments: [
        "ORDER_ID",
        "ORDER_STATUS",
        'new Customer(43L, "sample-2")',
        'new Customer(44L, "sample-2")',
      ],
      hasDistinctTombstoneExpectedBody: true,
      hasOptionalRelationshipPatchScenarios: true,
    });
  });

  it("orders request command arguments identifier-first for non-first identifiers with relationships", () => {
    const customer: Entity = {
      name: "Customer",
      attributes: [
        { name: "id", type: "uuid", required: true, identifier: true },
        { name: "name", type: "string", required: true },
      ],
    };
    const shipment: Entity = {
      name: "Shipment",
      attributes: [
        { name: "status", type: "string", required: true },
        { name: "id", type: "uuid", required: true, identifier: true },
        { name: "note", type: "string", required: false },
      ],
      relationships: [
        { name: "customer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
      ],
    };
    const artifacts = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(buildRequest({
      application: { schemaVersion: "1.1", name: "shipment-service", namespace: "io.github.jtsato.shipmentservice", entities: [shipment, customer] },
    }));
    const find = (templateId: string) => artifacts.find((artifact) =>
      artifact.templateId === templateId && artifact.outputVariables?.domainName === "shipment");

    expect(find("entrypoints-rest-domain-create-request")?.model).toMatchObject({
      components: [
        { name: "status", type: "String" },
        { name: "id", type: "UUID" },
        { name: "note", type: "String" },
        { name: "customerId", type: "UUID" },
      ],
      commandArguments: ["id", "status", "note", "customerId"],
    });
    expect(find("entrypoints-rest-domain-update-request")?.model).toMatchObject({
      components: [
        { name: "status", type: "String" },
        { name: "note", type: "String" },
        { name: "customerId", type: "UUID" },
      ],
      commandArguments: ["id", "status", "note", "customerId"],
    });
    expect(find("entrypoints-rest-domain-patch-request")?.model).toMatchObject({
      components: [
        { name: "status", type: "String", accessorName: "getStatus", setterName: "setStatus" },
        { name: "note", type: "String", accessorName: "getNote", setterName: "setNote" },
        { name: "customerId", type: "UUID", accessorName: "getCustomerId", setterName: "setCustomerId" },
      ],
      commandArguments: ["id", "status", "statusProvided", "note", "noteProvided", "customerId", "customerIdProvided"],
    });
    expect(find("entrypoints-rest-controller-test")?.model).toMatchObject({
      entityConstructorArguments: [
        "SHIPMENT_STATUS",
        "SHIPMENT_ID",
        "SHIPMENT_NOTE",
        'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2")',
      ],
      createCommandArguments: ["SHIPMENT_ID", "SHIPMENT_STATUS", "SHIPMENT_NOTE", "SHIPMENT_CUSTOMER_ID"],
      updateCommandArguments: ["SHIPMENT_ID", "SHIPMENT_STATUS", "SHIPMENT_NOTE", "SHIPMENT_CUSTOMER_ID"],
      patchCommandArguments: [
        "SHIPMENT_ID",
        "SHIPMENT_STATUS",
        "true",
        "SHIPMENT_NOTE",
        "true",
        "SHIPMENT_CUSTOMER_ID",
        "true",
      ],
    });
  });

  it("exposes type-aware identifier rejection metadata for string identifiers", () => {
    const artifacts = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(buildRequest({
      application: {
        entities: [{
          name: "Tenant",
          attributes: [
            { name: "id", type: "string", required: true, identifier: true },
            { name: "label", type: "string", required: true },
          ],
        }],
      },
    }));
    expect(artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-controller-test")?.model).toMatchObject({
      identifierRequiresParsing: false,
      invalidPathLiteral: "",
      invalidIdentifierRequestBody: String.raw`{\"id\":[],\"label\":\"sample-2\"}`,
    });
  });

  it("exposes the centralized invalid path literal for non-string identifiers", () => {
    const artifacts = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(buildRequest({
      application: {
        entities: [{
          name: "Appointment",
          attributes: [
            { name: "id", type: "datetime", required: true, identifier: true },
            { name: "label", type: "string", required: true },
          ],
        }],
      },
    }));
    expect(artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-controller-test")?.model).toMatchObject({
      identifierRequiresParsing: true,
      invalidPathLiteral: "not-a-datetime",
    });
  });

  it("does NOT add createdAt/updatedAt when entity is not audited", () => {
    const producer = new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer();
    const artifacts = producer.produce(buildRequest({ application: { entities: [{ name: "Wallet", attributes: [{ name: "id", type: "uuid", identifier: true }, { name: "balance", type: "decimal", identifier: false }], audited: false }] } }));

    const response = artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-response");
    expect(response?.model?.components).not.toEqual(
      expect.arrayContaining([
        { name: "createdAt", type: "LocalDateTime" },
        { name: "updatedAt", type: "LocalDateTime" },
      ]),
    );
    expect(response?.model?.factoryArguments).not.toEqual(
      expect.arrayContaining(["wallet.getCreatedAt()", "wallet.getUpdatedAt()"]),
    );

    const tombstoneResponse = artifacts.find((artifact) => artifact.templateId === "entrypoints-rest-tombstone-response");
    expect(tombstoneResponse?.model?.components).not.toEqual(
      expect.arrayContaining([
        { name: "createdAt", type: "LocalDateTime" },
        { name: "updatedAt", type: "LocalDateTime" },
      ]),
    );
    expect(tombstoneResponse?.model?.factoryArguments).not.toEqual(
      expect.arrayContaining(["walletTombstone.getCreatedAt()", "walletTombstone.getUpdatedAt()"]),
    );
  });
});
