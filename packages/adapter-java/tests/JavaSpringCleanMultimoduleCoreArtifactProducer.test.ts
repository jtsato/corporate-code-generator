import { describe, expect, it } from "vitest";
import type { Entity, GenerationRequest, PrimitiveType } from "@corporate-code-generator/core";
import { JavaModelValidationError, JavaSpringCleanMultimoduleCoreArtifactProducer } from "../src/index.js";

function buildRequest({ audited = false }: { readonly audited?: boolean } = {}) {
  return {
    application: {
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "io.github.jtsato.walletservice",
      entities: [{
        name: "Wallet",
        attributes: [
          { name: "id", type: "uuid" as const, required: true, identifier: true },
          { name: "balance", type: "decimal" as const, required: true, identifier: false },
        ],
        audited,
      }],
    },
    profile: {
      id: "java-spring-clean-multimodule",
      version: "0.1.0",
      technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
      architecture: { style: "clean-architecture" },
      templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
      modules: [{ id: "core", requires: [] }],
    },
    modules: [{ id: "core", requires: [] }],
  };
}

function buildNonFirstIdentifierRequest(): GenerationRequest {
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
  return {
    application: {
      schemaVersion: "1.1",
      name: "shipment-service",
      namespace: "io.github.jtsato.shipmentservice",
      entities: [shipment, customer],
    },
    profile: {
      id: "java-spring-clean-multimodule",
      version: "0.1.0",
      technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
      architecture: { style: "clean-architecture" },
      templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
      modules: [{ id: "core", requires: [] }],
    },
    modules: [{ id: "core", requires: [] }],
  };
}

function buildRelationshipRequest({
  audited = false,
  targetIdType = "uuid",
}: { readonly audited?: boolean; readonly targetIdType?: PrimitiveType } = {}): GenerationRequest {
  const customer: Entity = {
    name: "Customer",
    attributes: [
      { name: "id", type: targetIdType, required: true, identifier: true },
      { name: "name", type: "string", required: true },
    ],
  };
  const order: Entity = {
    name: "Order",
    audited,
    attributes: [
      { name: "id", type: "uuid", required: true, identifier: true },
      { name: "status", type: "string", required: false },
    ],
    relationships: [
      { name: "customer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
      { name: "referrer", target: customer, cardinality: "many-to-one", required: false, onDelete: "restrict" },
    ],
  };
  return {
    application: {
      schemaVersion: "1.1",
      name: "order-service",
      namespace: "io.github.jtsato.orderservice",
      entities: [order, customer],
    },
    profile: {
      id: "java-spring-clean-multimodule",
      version: "0.1.0",
      technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
      architecture: { style: "clean-architecture" },
      templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
      modules: [{ id: "core", requires: [] }],
    },
    modules: [{ id: "core", requires: [] }],
  };
}

describe("JavaSpringCleanMultimoduleCoreArtifactProducer", () => {
  it("produces deterministic core domain, port, use case and interactor invocations", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce({
      application: {
        schemaVersion: "1.0",
        name: "wallet-service",
        namespace: "io.github.jtsato.walletservice",
        entities: [{
          name: "Wallet",
          attributes: [
            { name: "id", type: "uuid", required: true, identifier: true },
            { name: "balance", type: "decimal", required: true, identifier: false },
          ],
        }],
      },
      profile: {
        id: "java-spring-clean-multimodule",
        version: "0.1.0",
        technology: {
          language: "java",
          languageVersion: "25",
          framework: "spring-boot",
        },
        architecture: { style: "clean-architecture" },
        templatePack: {
          id: "java-spring-clean-multimodule",
          version: "0.1.0",
        },
        modules: [{ id: "core", requires: [] }],
      },
      modules: [{ id: "core", requires: [] }],
    });

    expect(producer.profileId).toBe("java-spring-clean-multimodule");
    expect(producer.moduleId).toBe("core");

    const domainArtifact = artifacts.find((artifact) => artifact.templateId === "core-domain-entity");
    expect(domainArtifact).toMatchObject({
      outputVariables: {
        packagePath: "io/github/jtsato/walletservice",
        domainName: "wallet",
        className: "Wallet",
      },
      model: {
        packageName: "io.github.jtsato.walletservice.core.domains.wallet.model",
        fields: [
          { name: "id", type: "UUID", modifiers: ["private", "final"], validationAnnotation: "@NotNull" },
          { name: "balance", type: "BigDecimal", modifiers: ["private", "final"], validationAnnotation: "@NotNull" },
        ],
        imports: [
          "io.github.jtsato.walletservice.core.common.validation.SelfValidating",
          "jakarta.validation.constraints.NotNull",
          "java.math.BigDecimal",
          "java.util.UUID",
        ],
        extendsType: "SelfValidating<Wallet>",
        validateSelf: true,
      },
    });

    const gatewayArtifact = artifacts.find((artifact) => artifact.templateId === "core-gateway");
    expect(gatewayArtifact).toMatchObject({
      outputVariables: { className: "WalletGateway" },
      model: {
        packageName: "io.github.jtsato.walletservice.core.domains.wallet.gateway",
        imports: [
          "io.github.jtsato.walletservice.core.common.filter.FilterExpression",
          "io.github.jtsato.walletservice.core.common.paging.PageRequest",
          "io.github.jtsato.walletservice.core.common.paging.PageResult",
          "io.github.jtsato.walletservice.core.domains.wallet.model.Wallet",
          "io.github.jtsato.walletservice.core.domains.wallet.model.WalletTombstone",
          "java.util.List",
          "java.util.UUID",
        ],
        interfaceName: "WalletGateway",
        entityType: "Wallet",
        findAllMethodName: "findAll",
        findByFilterMethodName: "findByFilter",
        filterExpressionType: "FilterExpression",
        filterExpressionParameterName: "filterExpression",
        findPageMethodName: "findPage",
        findByFilterPageMethodName: "findByFilterPage",
        findDeletedByIdMethodName: "findDeletedById",
        findDeletedByFilterPageMethodName: "findDeletedByFilterPage",
        pageRequestType: "PageRequest",
        pageRequestParameterName: "pageRequest",
        pageResultType: "PageResult",
        deleteMethodName: "deleteById",
        deleteParameterName: "id",
        restoreMethodName: "restoreById",
      },
    });

    expect(artifacts).toEqual(expect.arrayContaining([
      expect.objectContaining({
        templateId: "core-find-deleted-usecase-by-id",
        model: expect.objectContaining({
          interfaceName: "FindDeletedWalletByIdUseCase",
          identifierType: "UUID",
          identifierParameterName: "id",
          executeMethodName: "execute",
        }),
      }),
      expect.objectContaining({
        templateId: "core-find-deleted-usecase-by-id-interactor",
        model: expect.objectContaining({
          className: "FindDeletedWalletByIdUseCaseInteractor",
          interfaceName: "FindDeletedWalletByIdUseCase",
          gatewayFindByIdMethodName: "findDeletedById",
        }),
      }),
      expect.objectContaining({
        templateId: "core-find-deleted-usecase-by-id-interactor-test",
        model: expect.objectContaining({
          className: "FindDeletedWalletByIdUseCaseInteractorTests",
          gatewayFindByIdMethodName: "findDeletedById",
        }),
      }),
      expect.objectContaining({
        templateId: "core-find-deleted-usecase-by-filter-page",
        model: expect.objectContaining({
          interfaceName: "FindDeletedWalletsByFilterPageUseCase",
          filterExpressionType: "FilterExpression",
          pageRequestType: "PageRequest",
          pageResultType: "PageResult",
        }),
      }),
      expect.objectContaining({
        templateId: "core-find-deleted-usecase-by-filter-page-interactor",
        model: expect.objectContaining({
          className: "FindDeletedWalletsByFilterPageUseCaseInteractor",
          interfaceName: "FindDeletedWalletsByFilterPageUseCase",
          gatewayFindByFilterPageMethodName: "findDeletedByFilterPage",
        }),
      }),
      expect.objectContaining({
        templateId: "core-find-deleted-usecase-by-filter-page-interactor-test",
        model: expect.objectContaining({
          className: "FindDeletedWalletsByFilterPageUseCaseInteractorTests",
          gatewayFindByFilterPageMethodName: "findDeletedByFilterPage",
        }),
      }),
      expect.objectContaining({
        templateId: "core-restore-command",
        model: expect.objectContaining({
          className: "RestoreWalletCommand",
          fields: [{ name: "id", type: "UUID", requiredMessageKey: "common.identifier.required", requiredDefaultMessage: "Identifier is required." }],
        }),
      }),
      expect.objectContaining({
        templateId: "core-restore-usecase",
        model: expect.objectContaining({
          interfaceName: "RestoreWalletUseCase",
          commandType: "RestoreWalletCommand",
          executeMethodName: "execute",
        }),
      }),
      expect.objectContaining({
        templateId: "core-restore-usecase-interactor",
        model: expect.objectContaining({
          className: "RestoreWalletUseCaseInteractor",
          interfaceName: "RestoreWalletUseCase",
          commandType: "RestoreWalletCommand",
          gatewayRestoreMethodName: "restoreById",
        }),
      }),
      expect.objectContaining({
        templateId: "core-restore-usecase-interactor-test",
        model: expect.objectContaining({
          className: "RestoreWalletUseCaseInteractorTests",
          commandType: "RestoreWalletCommand",
          gatewayRestoreMethodName: "restoreById",
        }),
      }),
    ]));

    const patchCommandArtifact = artifacts.find((artifact) => artifact.templateId === "core-patch-command");
    expect(patchCommandArtifact).toMatchObject({
      outputVariables: {
        packagePath: "io/github/jtsato/walletservice",
        domainName: "wallet",
        className: "PatchWalletCommand",
      },
      model: {
        packageName: "io.github.jtsato.walletservice.core.domains.wallet.usecase.patch",
        className: "PatchWalletCommand",
        fields: [
          {
            name: "id",
            type: "UUID",
            requiredMessageKey: "common.identifier.required",
            requiredDefaultMessage: "Identifier is required.",
          },
          {
            name: "balance",
            type: "BigDecimal",
            requiredMessageKey: "wallet.balance.required",
            requiredDefaultMessage: "Balance is required.",
          },
          {
            name: "balanceProvided",
            type: "boolean",
          },
        ],
        atLeastOneFieldMessageKey: "common.patch.field.required",
        atLeastOneFieldDefaultMessage: "At least one field must be provided.",
      },
    });

    const patchInteractorArtifact = artifacts.find((artifact) => artifact.templateId === "core-patch-usecase-interactor");
    expect(patchInteractorArtifact).toMatchObject({
      outputVariables: {
        packagePath: "io/github/jtsato/walletservice",
        domainName: "wallet",
        className: "PatchWalletUseCaseInteractor",
      },
      model: {
        packageName: "io.github.jtsato.walletservice.core.domains.wallet.usecase.patch",
        className: "PatchWalletUseCaseInteractor",
        interfaceName: "PatchWalletUseCase",
        commandType: "PatchWalletCommand",
        gatewayType: "WalletGateway",
        gatewayFieldName: "walletGateway",
        entityType: "Wallet",
        executeMethodName: "execute",
        gatewayFindByIdMethodName: "findById",
        gatewayUpdateMethodName: "update",
        imports: [
          "io.github.jtsato.walletservice.core.common.exception.FieldViolation",
          "io.github.jtsato.walletservice.core.common.exception.ValidationException",
          "io.github.jtsato.walletservice.core.domains.wallet.gateway.WalletGateway",
          "io.github.jtsato.walletservice.core.domains.wallet.model.Wallet",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.patch.PatchWalletCommand",
          "java.util.List",
        ],
      },
    });
  });

  it("models explicit null and omitted optional PATCH fields separately", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce({
      application: {
        schemaVersion: "1.0",
        name: "schedule-service",
        namespace: "io.github.jtsato.scheduleservice",
        entities: [{
          name: "Schedule",
          attributes: [
            { name: "id", type: "uuid", required: true, identifier: true },
            { name: "label", type: "string", required: false, identifier: false },
            { name: "status", type: "string", required: true, identifier: false },
          ],
        }],
      },
      profile: {
        id: "java-spring-clean-multimodule",
        version: "0.1.0",
        technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
        architecture: { style: "clean-architecture" },
        templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
        modules: [{ id: "core", requires: [] }],
      },
      modules: [{ id: "core", requires: [] }],
    });

    const patchTestArtifact = artifacts.find((artifact) => artifact.templateId === "core-patch-usecase-interactor-test");
    expect(patchTestArtifact?.model).toMatchObject({
      hasOptionalNullScenario: true,
      optionalNullFieldName: "Label",
      hasOmittedFieldScenario: true,
      omittedFieldName: "Label",
    });
    expect(patchTestArtifact?.model.optionalNullCommandArguments).toHaveLength(5);
    expect(patchTestArtifact?.model.omittedCommandArguments).toHaveLength(5);
    expect(patchTestArtifact?.model.optionalNullCommandArguments).toContain("null");
    expect(patchTestArtifact?.model.omittedCommandArguments).toContain("false");
  });

  it("emits the GetLocalDateTime port and implementation only when an entity is audited", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();

    const withoutAudited = producer.produce({
      application: {
        schemaVersion: "1.0",
        name: "wallet-service",
        namespace: "io.github.jtsato.walletservice",
        entities: [{
          name: "Wallet",
          attributes: [
            { name: "id", type: "uuid", required: true, identifier: true },
            { name: "balance", type: "decimal", required: true, identifier: false },
          ],
          audited: false,
        }],
      },
      profile: {
        id: "java-spring-clean-multimodule",
        version: "0.1.0",
        technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
        architecture: { style: "clean-architecture" },
        templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
        modules: [{ id: "core", requires: [] }],
      },
      modules: [{ id: "core", requires: [] }],
    });
    expect(withoutAudited.some((artifact) => artifact.templateId === "core-get-local-date-time")).toBe(false);
    expect(withoutAudited.some((artifact) => artifact.templateId === "core-get-local-date-time-impl")).toBe(false);

    const withAudited = producer.produce({
      application: {
        schemaVersion: "1.0",
        name: "wallet-service",
        namespace: "io.github.jtsato.walletservice",
        entities: [{
          name: "Wallet",
          attributes: [
            { name: "id", type: "uuid", required: true, identifier: true },
            { name: "balance", type: "decimal", required: true, identifier: false },
          ],
          audited: true,
        }],
      },
      profile: {
        id: "java-spring-clean-multimodule",
        version: "0.1.0",
        technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
        architecture: { style: "clean-architecture" },
        templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
        modules: [{ id: "core", requires: [] }],
      },
      modules: [{ id: "core", requires: [] }],
    });
    const port = withAudited.find((artifact) => artifact.templateId === "core-get-local-date-time");
    const impl = withAudited.find((artifact) => artifact.templateId === "core-get-local-date-time-impl");
    expect(port?.model).toMatchObject({ packageName: "io.github.jtsato.walletservice.core.common.time" });
    expect(port?.outputVariables).toMatchObject({ className: "GetLocalDateTime" });
    expect(impl?.model).toMatchObject({ packageName: "io.github.jtsato.walletservice.core.common.time" });
    expect(impl?.outputVariables).toMatchObject({ className: "GetLocalDateTimeImpl" });
  });

  it("adds createdAt/updatedAt to the Wallet model and tombstone only when audited", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce(buildRequest({ audited: true }));

    const domainEntity = artifacts.find((artifact) => artifact.templateId === "core-domain-entity");
    expect(domainEntity?.model).toMatchObject({
      fields: expect.arrayContaining([
        expect.objectContaining({ name: "createdAt", type: "LocalDateTime" }),
        expect.objectContaining({ name: "updatedAt", type: "LocalDateTime" }),
      ]),
    });
    expect((domainEntity?.model as { fields: { validationAnnotation?: string }[] }).fields.find((field) => field.name === "createdAt")?.validationAnnotation).toBeUndefined();

    const tombstone = artifacts.find((artifact) => artifact.templateId === "core-domain-tombstone");
    expect(tombstone?.model).toMatchObject({
      fields: expect.arrayContaining([
        expect.objectContaining({ name: "createdAt" }),
        expect.objectContaining({ name: "updatedAt" }),
        expect.objectContaining({ name: "deletedAt" }),
      ]),
    });
  });

  it("threads GetLocalDateTime into the create interactor only when audited", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainCreate = notAudited.find((artifact) => artifact.templateId === "core-create-usecase-interactor");
    expect((plainCreate?.model as { secondaryDependencyType?: string } | undefined)?.secondaryDependencyType).toBeUndefined();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedCreate = audited.find((artifact) => artifact.templateId === "core-create-usecase-interactor");
    expect(auditedCreate?.model).toMatchObject({
      secondaryDependencyType: "GetLocalDateTime",
      secondaryDependencyFieldName: "getLocalDateTime",
      preStatements: [
        "final LocalDateTime createdAt = getLocalDateTime.now();",
        "final LocalDateTime updatedAt = createdAt;",
      ],
      entityConstructorArguments: expect.arrayContaining(["createdAt", "updatedAt"]),
    });
  });

  it("threads GetLocalDateTime into the update interactor only when audited, deferring createdAt to infra", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainUpdate = notAudited.find((artifact) => artifact.templateId === "core-update-usecase-interactor");
    expect((plainUpdate?.model as { secondaryDependencyType?: string } | undefined)?.secondaryDependencyType).toBeUndefined();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedUpdate = audited.find((artifact) => artifact.templateId === "core-update-usecase-interactor");
    expect(auditedUpdate?.model).toMatchObject({
      secondaryDependencyType: "GetLocalDateTime",
      secondaryDependencyFieldName: "getLocalDateTime",
      preStatements: ["final LocalDateTime updatedAt = getLocalDateTime.now();"],
    });
    expect((auditedUpdate?.model as { entityConstructorArguments: readonly string[] }).entityConstructorArguments.slice(-2)).toEqual(["null", "updatedAt"]);
  });

  it("threads GetLocalDateTime into the patch interactor only when audited, deferring createdAt to infra", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainPatch = notAudited.find((artifact) => artifact.templateId === "core-patch-usecase-interactor");
    expect((plainPatch?.model as { secondaryDependencyType?: string } | undefined)?.secondaryDependencyType).toBeUndefined();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedPatch = audited.find((artifact) => artifact.templateId === "core-patch-usecase-interactor");
    expect(auditedPatch?.model).toMatchObject({
      secondaryDependencyType: "GetLocalDateTime",
      secondaryDependencyFieldName: "getLocalDateTime",
      preStatements: ["final LocalDateTime updatedAt = getLocalDateTime.now();"],
    });
    expect((auditedPatch?.model as { mergedEntityArguments: readonly string[] }).mergedEntityArguments.slice(-2)).toEqual(["null", "updatedAt"]);
  });

  it("appends audited fixture arguments to every direct Wallet-construction test fixture", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce(buildRequest({ audited: true }));

    const createTest = artifacts.find((artifact) => artifact.templateId === "core-create-usecase-interactor-test");
    expect((createTest?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(
      expect.arrayContaining(['LocalDateTime.parse("2026-01-15T10:30:00")', 'LocalDateTime.parse("2026-01-15T10:31:00")']),
    );

    const patchTest = artifacts.find((artifact) => artifact.templateId === "core-patch-usecase-interactor-test");
    expect((patchTest?.model as { currentEntityArguments: string[] }).currentEntityArguments).toEqual(
      expect.arrayContaining(['LocalDateTime.parse("2026-01-15T10:30:00")', 'LocalDateTime.parse("2026-01-15T10:31:00")']),
    );
  });

  it("pads the domain validation test's nullArguments by count only, without requiring a LocalDateTime import", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainValidationTest = notAudited.find((artifact) => artifact.templateId === "core-domain-validation-test");
    expect((plainValidationTest?.model as { nullArguments: readonly unknown[] }).nullArguments).toEqual([null, null]);

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedValidationTest = audited.find((artifact) => artifact.templateId === "core-domain-validation-test");
    const nullArguments = (auditedValidationTest?.model as { nullArguments: readonly unknown[] }).nullArguments;
    expect(nullArguments).toHaveLength(4);
    expect(nullArguments.every((argument) => argument === null)).toBe(true);
    expect(auditedValidationTest?.model).not.toHaveProperty("audited");
  });

  it("rejects a request without an application namespace", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const request = buildRequest();

    expect(() => producer.produce({ ...request, application: { ...request.application, namespace: undefined } }))
      .toThrow(JavaModelValidationError);
  });

  it("rejects an entity without exactly one identifier attribute", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const request = buildRequest();
    const [entity] = request.application.entities;

    expect(() => producer.produce({
      ...request,
      application: {
        ...request.application,
        entities: [{ ...entity!, attributes: entity!.attributes.map((attribute) => ({ ...attribute, identifier: false })) }],
      },
    })).toThrow("Cannot generate find-by-id use case for entity 'Wallet' without exactly one identifier attribute.");
  });

  it("rejects an entity without a non-identifier attribute for the PATCH use case", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const request = buildRequest();
    const [entity] = request.application.entities;

    expect(() => producer.produce({
      ...request,
      application: { ...request.application, entities: [{ ...entity!, attributes: [entity!.attributes[0]!] }] },
    })).toThrow("Cannot generate PATCH use case for entity 'Wallet' without a non-identifier attribute.");
  });

  it("prepares relationship domain fields, ID commands, gateway methods and validation fixtures", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce(buildRelationshipRequest());

    const domainEntity = artifacts.find((artifact) => artifact.templateId === "core-domain-entity" && artifact.outputVariables?.domainName === "order");
    expect(domainEntity?.model).toMatchObject({
      fields: [
        expect.objectContaining({ name: "id", type: "UUID", validationAnnotation: "@NotNull" }),
        expect.objectContaining({ name: "status", type: "String" }),
        expect.objectContaining({ name: "customer", type: "Customer", validationAnnotation: "@NotNull" }),
        expect.objectContaining({ name: "referrer", type: "Customer" }),
      ],
      constructorParameters: [
        { name: "id", type: "UUID" },
        { name: "status", type: "String" },
        { name: "customer", type: "Customer" },
        { name: "referrer", type: "Customer" },
      ],
    });
    const domainFields = (domainEntity?.model as { fields: { name: string }[] }).fields;
    expect(domainFields.map((field) => field.name)).not.toContain("customerId");

    const createCommand = artifacts.find((artifact) => artifact.templateId === "core-create-command" && artifact.outputVariables?.domainName === "order");
    expect(createCommand?.model).toMatchObject({
      imports: expect.arrayContaining(["java.util.UUID"]),
    });
    expect((createCommand?.model as { imports: string[] }).imports).not.toContain("io.github.jtsato.orderservice.core.domains.customer.model.Customer");
    expect((createCommand?.model as { fields: unknown[] }).fields).toEqual(expect.arrayContaining([
      { name: "id", type: "UUID", requiredMessageKey: "common.identifier.required", requiredDefaultMessage: "Identifier is required." },
      { name: "customerId", type: "UUID", requiredMessageKey: "order.customerId.required", requiredDefaultMessage: "customerId is required." },
      { name: "referrerId", type: "UUID" },
    ]));

    const patchCommand = artifacts.find((artifact) => artifact.templateId === "core-patch-command" && artifact.outputVariables?.domainName === "order");
    expect((patchCommand?.model as { fields: { name: string }[] }).fields.map((field) => field.name)).toEqual([
      "id",
      "status",
      "statusProvided",
      "customerId",
      "customerIdProvided",
      "referrerId",
      "referrerIdProvided",
    ]);
    expect(patchCommand?.model).toMatchObject({
      fields: expect.arrayContaining([
        { name: "customerId", type: "UUID", requiredMessageKey: "order.customerId.required", requiredDefaultMessage: "customerId is required." },
        { name: "customerIdProvided", type: "boolean" },
        { name: "referrerIdProvided", type: "boolean" },
      ]),
    });
    const patchValueFields = (patchCommand?.model as { valueFields: { name: string }[] }).valueFields;
    expect(patchValueFields.map((field) => field.name)).not.toContain("customerIdProvided");

    const gateway = artifacts.find((artifact) => artifact.templateId === "core-gateway" && artifact.outputVariables?.domainName === "order");
    expect(gateway?.model).toMatchObject({
      relationshipCommands: {
        createCommandType: "CreateOrderCommand",
        updateCommandType: "UpdateOrderCommand",
        patchCommandType: "PatchOrderCommand",
      },
      imports: expect.arrayContaining([
        "io.github.jtsato.orderservice.core.domains.order.usecase.create.CreateOrderCommand",
        "io.github.jtsato.orderservice.core.domains.order.usecase.patch.PatchOrderCommand",
        "io.github.jtsato.orderservice.core.domains.order.usecase.update.UpdateOrderCommand",
      ]),
    });

    const validationTest = artifacts.find((artifact) => artifact.templateId === "core-domain-validation-test" && artifact.outputVariables?.domainName === "order");
    expect(validationTest?.model).toMatchObject({
      entityType: "Order",
      nullArguments: [null, null, null, null],
      requiredFieldNames: ["customer", "id"],
    });

    const createTest = artifacts.find((artifact) => artifact.templateId === "core-create-usecase-interactor-test" && artifact.outputVariables?.domainName === "order");
    const createTestModel = createTest?.model as {
      entityConstructorArguments: string[];
      commandArguments: string[];
      requiredFields: { fieldName: string; nullArguments: string[]; messageKey: string }[];
    };
    expect(createTestModel.entityConstructorArguments).toEqual([
      'UUID.fromString("11111111-1111-1111-1111-111111111111")',
      '"sample-2"',
      'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2")',
      "null",
    ]);
    expect(createTestModel.commandArguments).toEqual([
      'UUID.fromString("11111111-1111-1111-1111-111111111111")',
      '"sample-2"',
      'UUID.fromString("11111111-1111-1111-1111-111111111112")',
      "null",
    ]);
    expect(createTestModel.requiredFields).toEqual([
      expect.objectContaining({
        fieldName: "id",
        messageKey: "common.identifier.required",
        nullArguments: ["null", '"sample-2"', 'UUID.fromString("11111111-1111-1111-1111-111111111112")', "null"],
      }),
      expect.objectContaining({
        fieldName: "customerId",
        messageKey: "order.customerId.required",
        nullArguments: [
          'UUID.fromString("11111111-1111-1111-1111-111111111111")',
          '"sample-2"',
          "null",
          "null",
        ],
      }),
    ]);

    const updateTest = artifacts.find((artifact) => artifact.templateId === "core-update-usecase-interactor-test" && artifact.outputVariables?.domainName === "order");
    const updateTestModel = updateTest?.model as {
      entityConstructorArguments: string[];
      commandArguments: string[];
      requiredFields: { fieldName: string; nullArguments: string[]; messageKey: string }[];
    };
    expect(updateTestModel.entityConstructorArguments).toEqual(createTestModel.entityConstructorArguments);
    expect(updateTestModel.commandArguments).toEqual(createTestModel.commandArguments);
    expect(updateTestModel.requiredFields).toEqual(createTestModel.requiredFields);
  });

  it("derives type-correct relationship fixtures for non-UUID target identifiers", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce(buildRelationshipRequest({ targetIdType: "int64" }));
    const createTest = artifacts.find((artifact) => artifact.templateId === "core-create-usecase-interactor-test" && artifact.outputVariables?.domainName === "order");
    expect(createTest?.model).toMatchObject({
      imports: expect.arrayContaining(["java.util.UUID"]),
      commandArguments: [
        'UUID.fromString("11111111-1111-1111-1111-111111111111")',
        '"sample-2"',
        "43L",
        "null",
      ],
      entityConstructorArguments: [
        'UUID.fromString("11111111-1111-1111-1111-111111111111")',
        '"sample-2"',
        'new Customer(43L, "sample-2")',
        "null",
      ],
    });
  });

  it("omits the audited clock dependency when an audited entity has relationships", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce(buildRelationshipRequest({ audited: true }));

    for (const templateId of ["core-create-usecase-interactor", "core-update-usecase-interactor", "core-patch-usecase-interactor"]) {
      const interactor = artifacts.find((artifact) => artifact.templateId === templateId && artifact.outputVariables?.domainName === "order");
      expect(interactor?.model, templateId).not.toHaveProperty("secondaryDependencyType");
      expect(interactor?.model, templateId).toMatchObject({
        relationshipAtomicMethod: templateId === "core-create-usecase-interactor"
          ? "createWithRelationships"
          : templateId === "core-update-usecase-interactor"
            ? "updateWithRelationships"
            : "patchWithRelationships",
      });
    }
    for (const templateId of ["core-create-usecase-interactor-test", "core-update-usecase-interactor-test", "core-patch-usecase-interactor-test"]) {
      const testArtifact = artifacts.find((artifact) => artifact.templateId === templateId && artifact.outputVariables?.domainName === "order");
      expect(testArtifact?.model, templateId).not.toHaveProperty("secondaryDependencyFixtureExpression");
    }

    const createTest = artifacts.find((artifact) => artifact.templateId === "core-create-usecase-interactor-test" && artifact.outputVariables?.domainName === "order");
    expect((createTest?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual([
      'UUID.fromString("11111111-1111-1111-1111-111111111111")',
      '"sample-2"',
      'LocalDateTime.parse("2026-01-15T10:30:00")',
      'LocalDateTime.parse("2026-01-15T10:31:00")',
      'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2")',
      "null",
    ]);

    const validationTest = artifacts.find((artifact) => artifact.templateId === "core-domain-validation-test" && artifact.outputVariables?.domainName === "order");
    expect(validationTest?.model).toMatchObject({
      nullArguments: [null, null, null, null, null, null],
      requiredFieldNames: ["customer", "id"],
    });
  });

  it("renders a domain validation test when only a relationship is required", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const request = buildRelationshipRequest();
    const [order, customer] = request.application.entities;
    const optionalOrder: Entity = {
      ...order!,
      attributes: order!.attributes.map((attribute) => ({ ...attribute, required: false })),
    };
    const artifacts = producer.produce({
      ...request,
      application: { ...request.application, entities: [optionalOrder, customer!] },
    });
    const validationTest = artifacts.find((artifact) => artifact.templateId === "core-domain-validation-test" && artifact.outputVariables?.domainName === "order");
    expect(validationTest?.model).toMatchObject({
      nullArguments: [null, null, null, null],
      requiredFieldNames: ["customer"],
    });
  });

  it("covers absent, explicit null and supplied optional relationships in the PATCH interactor tests", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce(buildRelationshipRequest());
    const patchTest = artifacts.find((artifact) => artifact.templateId === "core-patch-usecase-interactor-test" && artifact.outputVariables?.domainName === "order");
    const model = patchTest?.model as {
      relationshipAtomicMethod: string;
      currentEntityArguments: string[];
      requiredFields: { fieldName: string; messageKey: string; nullArguments: string[] }[];
      optionalRelationshipScenarios: {
        testMethodSuffix: string;
        accessorName: string;
        presenceAccessorName: string;
        suppliedIdentifierExpression: string;
        absentCommandArguments?: string[];
        nullCommandArguments: string[];
        suppliedCommandArguments: string[];
      }[];
    };
    expect(model.relationshipAtomicMethod).toBe("patchWithRelationships");
    expect(model.currentEntityArguments).toEqual([
      'UUID.fromString("11111111-1111-1111-1111-111111111111")',
      '"sample-2"',
      'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2")',
      "null",
    ]);
    expect(model.requiredFields).toEqual(expect.arrayContaining([
      expect.objectContaining({
        fieldName: "customerId",
        messageKey: "order.customerId.required",
        nullArguments: [
          'UUID.fromString("11111111-1111-1111-1111-111111111111")',
          '"sample-2"',
          "true",
          "null",
          "true",
          'UUID.fromString("11111111-1111-1111-1111-111111111113")',
          "true",
        ],
      }),
    ]));
    expect(model.optionalRelationshipScenarios).toEqual([
      {
        testMethodSuffix: "ReferrerId",
        accessorName: "referrerId",
        presenceAccessorName: "referrerIdProvided",
        suppliedIdentifierExpression: 'UUID.fromString("11111111-1111-1111-1111-111111111113")',
        absentCommandArguments: [
          'UUID.fromString("11111111-1111-1111-1111-111111111111")',
          '"sample-2"',
          "true",
          'UUID.fromString("11111111-1111-1111-1111-111111111112")',
          "true",
          "null",
          "false",
        ],
        nullCommandArguments: [
          'UUID.fromString("11111111-1111-1111-1111-111111111111")',
          '"sample-2"',
          "true",
          'UUID.fromString("11111111-1111-1111-1111-111111111112")',
          "true",
          "null",
          "true",
        ],
        suppliedCommandArguments: [
          'UUID.fromString("11111111-1111-1111-1111-111111111111")',
          '"sample-2"',
          "true",
          'UUID.fromString("11111111-1111-1111-1111-111111111112")',
          "true",
          'UUID.fromString("11111111-1111-1111-1111-111111111113")',
          "true",
        ],
      },
    ]);
  });

  it("orders create, update and patch commands identifier-first for non-first identifiers with relationships", () => {
    const producer = new JavaSpringCleanMultimoduleCoreArtifactProducer();
    const artifacts = producer.produce(buildNonFirstIdentifierRequest());
    const find = (templateId: string) => artifacts.find((artifact) =>
      artifact.templateId === templateId && artifact.outputVariables?.domainName === "shipment");

    const shipmentId = 'UUID.fromString("11111111-1111-1111-1111-111111111112")';
    const customerId = 'UUID.fromString("11111111-1111-1111-1111-111111111112")';
    const customerDomain = `new Customer(${customerId}, "sample-2")`;

    expect((find("core-create-command")?.model as { fields: { name: string }[] }).fields.map((field) => field.name))
      .toEqual(["id", "status", "note", "customerId"]);
    expect((find("core-update-command")?.model as { fields: { name: string }[] }).fields.map((field) => field.name))
      .toEqual(["id", "status", "note", "customerId"]);
    expect((find("core-patch-command")?.model as { fields: { name: string }[] }).fields.map((field) => field.name))
      .toEqual(["id", "status", "statusProvided", "note", "noteProvided", "customerId", "customerIdProvided"]);

    const createTest = find("core-create-usecase-interactor-test")?.model as {
      commandArguments: string[];
      entityConstructorArguments: string[];
      fieldAssertions: { accessorName: string; expectedExpression: string }[];
      requiredFields: { fieldName: string; nullArguments: string[] }[];
    };
    expect(createTest.commandArguments).toEqual([shipmentId, '"sample"', '"sample-3"', customerId]);
    expect(createTest.entityConstructorArguments).toEqual(['"sample"', shipmentId, '"sample-3"', customerDomain]);
    expect(createTest.fieldAssertions).toEqual([
      { accessorName: "getStatus", expectedExpression: '"sample"' },
      { accessorName: "getId", expectedExpression: shipmentId },
      { accessorName: "getNote", expectedExpression: '"sample-3"' },
    ]);
    expect(createTest.requiredFields).toEqual(expect.arrayContaining([
      expect.objectContaining({
        fieldName: "status",
        nullArguments: [shipmentId, "null", '"sample-3"', customerId],
      }),
      expect.objectContaining({
        fieldName: "customerId",
        nullArguments: [shipmentId, '"sample"', '"sample-3"', "null"],
      }),
    ]));

    const updateTest = find("core-update-usecase-interactor-test")?.model as {
      commandArguments: string[];
      entityConstructorArguments: string[];
    };
    expect(updateTest.commandArguments).toEqual([shipmentId, '"sample"', '"sample-3"', customerId]);
    expect(updateTest.entityConstructorArguments).toEqual(['"sample"', shipmentId, '"sample-3"', customerDomain]);

    const patchTest = find("core-patch-usecase-interactor-test")?.model as {
      commandArguments: string[];
      updatedCommandArguments: string[];
      emptyCommandArguments: string[];
      currentEntityArguments: string[];
      requiredFields: { fieldName: string; nullArguments: string[] }[];
    };
    expect(patchTest.commandArguments).toEqual([shipmentId, '"sample"', "true", '"sample-3"', "true", customerId, "true"]);
    expect(patchTest.updatedCommandArguments).toEqual([
      shipmentId,
      '"sample-2"',
      "true",
      '"sample-4"',
      "true",
      customerId,
      "true",
    ]);
    expect(patchTest.emptyCommandArguments).toEqual([shipmentId, "null", "false", "null", "false", "null", "false"]);
    expect(patchTest.currentEntityArguments).toEqual(['"sample"', shipmentId, '"sample-3"', customerDomain]);
    expect(patchTest.requiredFields).toEqual(expect.arrayContaining([
      expect.objectContaining({
        fieldName: "status",
        nullArguments: [shipmentId, "null", "true", '"sample-3"', "true", customerId, "true"],
      }),
    ]));
  });
});
