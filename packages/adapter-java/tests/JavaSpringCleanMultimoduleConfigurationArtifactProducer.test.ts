import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { primitiveTypes, type PrimitiveType } from "@corporate-code-generator/core";
import { NunjucksTemplateEngine } from "../../template-engine-nunjucks/src/index.js";
import { JavaSpringCleanMultimoduleConfigurationArtifactProducer } from "../src/index.js";

const templatePack = join(import.meta.dirname, "..", "..", "..", "template-packs", "java-spring-clean-multimodule");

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
      modules: [{ id: "configuration", requires: [] }],
    },
    modules: [{ id: "configuration", requires: [] }],
  };
}

function buildNonFirstIdentifierRequest(identifierType: PrimitiveType = "uuid") {
  return {
    application: {
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "io.github.jtsato.walletservice",
      entities: [{
        name: "Wallet",
        attributes: [
          { name: "balance", type: "decimal" as const, required: true, identifier: false },
          { name: "id", type: identifierType, required: true, identifier: true },
        ],
      }],
    },
    profile: {
      id: "java-spring-clean-multimodule",
      version: "0.1.0",
      technology: { language: "java", languageVersion: "25", framework: "spring-boot" },
      architecture: { style: "clean-architecture" },
      templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" },
      modules: [{ id: "configuration", requires: [] }],
    },
    modules: [{ id: "configuration", requires: [] }],
  };
}

describe("JavaSpringCleanMultimoduleConfigurationArtifactProducer", () => {
  it("produces the root application followed by deterministic domain wiring", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();
    const artifacts = producer.produce({
      application: {
        schemaVersion: "1.0",
        name: "wallet-service",
        namespace: "io.github.jtsato.walletservice",
        entities: [{
          name: "Wallet",
          attributes: [
            { name: "id", type: "uuid", required: true, identifier: true },
            { name: "balance", type: "decimal", required: false, identifier: false },
          ],
        }],
      },
      profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
      modules: [{ id: "configuration", requires: [] }],
    });
    expect(producer.profileId).toBe("java-spring-clean-multimodule");
    expect(producer.moduleId).toBe("configuration");
    expect(artifacts.map((artifact) => artifact.templateId)).toEqual([
      "configuration-application", "configuration-domain-wiring", "configuration-global-exception-handler",
      "configuration-locale-configuration",
      "configuration-cors-properties", "configuration-cors-web-configuration", "configuration-rest-filter-web-configuration",
      "configuration-openapi-configuration",
      "configuration-application-yaml", "configuration-application-local-yaml", "configuration-application-test-yaml", "configuration-application-prod-yaml",
      "configuration-messages", "configuration-messages-pt-br", "configuration-application-test", "configuration-layer-dependency-architecture-test", "configuration-framework-isolation-architecture-test", "configuration-package-structure-architecture-test",
      "configuration-global-exception-handler-test", "configuration-locale-negotiation-test", "configuration-cors-smoke-test", "configuration-openapi-smoke-test", "configuration-http-smoke-test", "configuration-actuator-health-smoke-test", "configuration-http-persistence-read-test", "configuration-find-by-id-persistence-test", "configuration-create-persistence-test", "configuration-http-find-by-id-test", "configuration-http-create-test", "configuration-http-update-test", "configuration-http-patch-test", "configuration-http-delete-test", "configuration-querydsl-filter-persistence-test", "configuration-http-filter-test", "configuration-paging-persistence-test", "configuration-querydsl-filter-paging-persistence-test", "configuration-update-persistence-test", "configuration-delete-persistence-test", "configuration-deleted-query-persistence-test", "configuration-restore-persistence-test", "configuration-http-deleted-query-test", "configuration-http-restore-test",
    ]);
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-locale-configuration")).toMatchObject({
      model: {
        packageName: "io.github.jtsato.walletservice.configuration.i18n",
        className: "LocaleConfiguration",
        defaultLocaleExpression: "Locale.ENGLISH",
        supportedLocaleExpressions: ["Locale.ENGLISH", 'Locale.forLanguageTag("pt-BR")'],
        messageSourceBasename: "classpath:messages",
        messageSourceEncoding: "UTF-8",
        fallbackToSystemLocale: false,
      },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-locale-negotiation-test")).toMatchObject({
      model: {
        packageName: "io.github.jtsato.walletservice.smoke",
        className: "LocaleNegotiationTests",
        defaultLocaleExpression: "Locale.ENGLISH",
        supportedLocaleExpression: 'Locale.forLanguageTag("pt-BR")',
        acceptLanguageHeaderName: "Accept-Language",
        supportedAcceptLanguage: "pt-BR",
        unsupportedAcceptLanguage: "fr-FR",
        messageKey: "common.error.invalid-request",
        supportedMessage: "Requisição inválida.",
        defaultMessage: "Invalid request.",
      },
    });
    expect(artifacts[4]).toMatchObject({
      model: { packageName: "io.github.jtsato.walletservice.configuration.web", className: "CorsProperties" },
    });
    expect(artifacts[20]).toMatchObject({
      model: { className: "WalletCorsSmokeTests", endpointPath: "/wallets", expectedStatusCode: 200 },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-find-by-id-persistence-test")).toMatchObject({
      model: { className: "WalletFindByIdPersistenceTests", useCaseType: "FindWalletByIdUseCase", identifierConstantName: "WALLET_ID" },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-find-by-id-test")).toMatchObject({
      model: { className: "WalletHttpFindByIdTests", endpointPath: "/wallets", identifierConstantName: "WALLET_ID" },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-create-test")).toMatchObject({
      model: { className: "WalletHttpCreateTests", endpointPath: "/wallets", entityType: "WalletEntity", repositoryType: "WalletRepository" },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-update-test")).toMatchObject({
      model: { className: "WalletHttpUpdateTests", endpointPath: "/wallets", entityType: "WalletEntity", repositoryType: "WalletRepository" },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-patch-test")).toMatchObject({
      model: {
        className: "WalletHttpPatchTests",
        validPatchPayloadExpression: "\"{\\\"balance\\\":124.45}\"",
        emptyPatchPayloadExpression: "\"{}\"",
        hasRequiredNullScenario: false,
        hasOptionalNullScenario: true,
      },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-delete-test")).toMatchObject({
      model: { className: "WalletHttpDeleteTests", endpointPath: "/wallets", repositoryType: "WalletRepository", persistenceEntityType: "WalletEntity" },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-domain-wiring")).toMatchObject({
      model: {
        patchUseCaseBeanMethodName: "patchWalletUseCase",
        patchUseCaseType: "PatchWalletUseCase",
        patchUseCaseImplementationType: "PatchWalletUseCaseInteractor",
        imports: expect.arrayContaining([
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.patch.PatchWalletUseCase",
          "io.github.jtsato.walletservice.core.domains.wallet.usecase.patch.PatchWalletUseCaseInteractor",
        ]),
      },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-openapi-smoke-test")).toMatchObject({
      model: { updateRequestSchemaName: "UpdateWalletRequest", patchRequestSchemaName: "PatchWalletRequest" },
    });
  });

  it("prepares ordered non-null fixtures and the complete expected JSON expression", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();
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
            { name: "alternateLabel", type: "string", required: false, identifier: false },
            { name: "scheduledOn", type: "date", required: false, identifier: false },
            { name: "processedAt", type: "datetime", required: false, identifier: false },
          ],
        }],
      },
      profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
      modules: [{ id: "configuration", requires: [] }],
    });

    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-persistence-read-test")).toMatchObject({
      templateId: "configuration-http-persistence-read-test",
      model: {
        imports: expect.arrayContaining([
          "java.time.LocalDate",
          "java.time.OffsetDateTime",
          "java.util.UUID",
        ]),
        fixtures: [
          { constantName: "SCHEDULE_ID", type: "UUID", javaExpression: "UUID.fromString(\"11111111-1111-1111-1111-111111111111\")" },
          { constantName: "SCHEDULE_LABEL", type: "String", javaExpression: "\"sample\"" },
          { constantName: "SCHEDULE_ALTERNATE_LABEL", type: "String", javaExpression: "\"sample-2\"" },
          { constantName: "SCHEDULE_SCHEDULED_ON", type: "LocalDate", javaExpression: "LocalDate.parse(\"2026-01-15\")" },
          { constantName: "SCHEDULE_PROCESSED_AT", type: "OffsetDateTime", javaExpression: "OffsetDateTime.parse(\"2026-01-15T10:30:00Z\")" },
        ],
        entityConstructorArguments: [
          "SCHEDULE_ID",
          "SCHEDULE_LABEL",
          "SCHEDULE_ALTERNATE_LABEL",
          "SCHEDULE_SCHEDULED_ON",
          "SCHEDULE_PROCESSED_AT",
        ],
          expectedItemsBodyExpression: "\"[{\\\"id\\\":\\\"11111111-1111-1111-1111-111111111111\\\",\\\"label\\\":\\\"sample\\\",\\\"alternateLabel\\\":\\\"sample-2\\\",\\\"scheduledOn\\\":\\\"2026-01-15\\\",\\\"processedAt\\\":\\\"2026-01-15T10:30:00Z\\\"}]\"",
      },
    });
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-patch-test")).toMatchObject({
      model: {
        className: "ScheduleHttpPatchTests",
        hasOptionalNullScenario: true,
        hasOmittedFieldScenario: true,
        omittedFieldName: "label",
        omittedAccessorName: "getLabel",
      },
    });
  });

  it("prepares a reuse payload when an entity has an active unique attribute", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();
    const artifacts = producer.produce({
      application: {
        schemaVersion: "1.0",
        name: "catalog-service",
        namespace: "example.catalog",
        entities: [{ name: "Product", attributes: [
          { name: "id", type: "uuid", required: true, identifier: true },
          { name: "name", type: "string", required: true, identifier: false, unique: true },
        ] }],
      },
      profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
      modules: [{ id: "configuration", requires: [] }],
    });

    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-create-test")?.model).toMatchObject({
      hasUniqueAttribute: true,
      uniqueReusePayloadExpression: expect.stringContaining("11111111-1111-1111-1111-111111111112"),
    });
  });

  it("prepares deleted-query and restore behavior tests", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();
    const artifacts = producer.produce({
      application: { schemaVersion: "1.0", name: "wallet-service", namespace: "io.github.jtsato.walletservice", entities: [
        { name: "Wallet", attributes: [{ name: "id", type: "uuid", identifier: true }, { name: "balance", type: "decimal", identifier: false, unique: true }] },
      ] },
      profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
      modules: [{ id: "configuration", requires: ["core", "entrypoints-rest", "infra-database"] }],
    });

    expect(artifacts.map((artifact) => artifact.templateId)).toEqual(expect.arrayContaining([
      "configuration-deleted-query-persistence-test",
      "configuration-restore-persistence-test",
      "configuration-http-deleted-query-test",
      "configuration-http-restore-test",
    ]));
    expect(artifacts.find((artifact) => artifact.templateId === "configuration-http-restore-test")?.model).toMatchObject({
      endpointPath: "/wallets",
      restoreResponseStatus: 204,
    });
  });

  it("threads a GetLocalDateTime parameter into create/update/patch when audited, without redeclaring the bean per entity", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedWiring = audited.find((artifact) => artifact.templateId === "configuration-domain-wiring");
    expect(auditedWiring?.model).toMatchObject({
      audited: true,
      timeProviderType: "GetLocalDateTime",
      timeProviderParameterName: "getLocalDateTime",
    });
    expect((auditedWiring?.model as { readonly timeProviderBeanMethodName?: string })).not.toHaveProperty("timeProviderBeanMethodName");
    expect((auditedWiring?.model as { readonly timeProviderImplementationType?: string })).not.toHaveProperty("timeProviderImplementationType");

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainWiring = notAudited.find((artifact) => artifact.templateId === "configuration-domain-wiring");
    expect(plainWiring?.model).toMatchObject({ audited: false });
    expect((plainWiring?.model as { readonly timeProviderType?: string } | undefined)?.timeProviderType).toBeUndefined();
  });

  it("emits a single application-level GetLocalDateTime bean (configuration-time) only when at least one entity is audited", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const timeArtifacts = audited.filter((artifact) => artifact.templateId === "configuration-time");
    expect(timeArtifacts).toHaveLength(1);
    expect(timeArtifacts[0]?.model).toMatchObject({
      className: "TimeConfiguration",
      timeProviderBeanMethodName: "getLocalDateTime",
      timeProviderType: "GetLocalDateTime",
      timeProviderImplementationType: "GetLocalDateTimeImpl",
    });

    const notAudited = producer.produce(buildRequest({ audited: false }));
    expect(notAudited.filter((artifact) => artifact.templateId === "configuration-time")).toHaveLength(0);
  });

  it("emits exactly one configuration-time bean-declaring artifact when two entities are audited (no Spring bean-name collision)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();
    const request = buildRequest({ audited: true });
    const twoAuditedEntitiesRequest = {
      ...request,
      application: {
        ...request.application,
        entities: [
          ...request.application.entities,
          {
            name: "Ledger",
            attributes: [
              { name: "id", type: "uuid" as const, required: true, identifier: true },
              { name: "amount", type: "decimal" as const, required: true, identifier: false },
            ],
            audited: true,
          },
        ],
      },
    };

    const artifacts = producer.produce(twoAuditedEntitiesRequest);

    const timeArtifacts = artifacts.filter((artifact) => artifact.templateId === "configuration-time");
    expect(timeArtifacts).toHaveLength(1);

    const domainWirings = artifacts.filter((artifact) => artifact.templateId === "configuration-domain-wiring");
    expect(domainWirings).toHaveLength(2);
    for (const wiring of domainWirings) {
      expect(wiring.model).not.toHaveProperty("timeProviderBeanMethodName");
      expect(wiring.model).not.toHaveProperty("timeProviderImplementationType");
    }
  });

  const auditedSuffix = [
    'LocalDateTime.parse("2026-01-15T10:30:00")',
    'LocalDateTime.parse("2026-01-15T10:31:00")',
  ];

  it("extends entityConstructorArguments and the expected JSON body with createdAt/updatedAt only when audited (configuration-http-persistence-read-test)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedRead = audited.find((artifact) => artifact.templateId === "configuration-http-persistence-read-test");
    expect((auditedRead?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual([
      "WALLET_ID", "WALLET_BALANCE", ...auditedSuffix,
    ]);
    expect(JSON.parse((auditedRead?.model as { expectedItemsBodyExpression: string }).expectedItemsBodyExpression)).toBe(
      '[{"id":"11111111-1111-1111-1111-111111111111","balance":123.45,"createdAt":"2026-01-15T10:30:00","updatedAt":"2026-01-15T10:31:00"}]',
    );

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainRead = notAudited.find((artifact) => artifact.templateId === "configuration-http-persistence-read-test");
    expect((plainRead?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
    expect(JSON.parse((plainRead?.model as { expectedItemsBodyExpression: string }).expectedItemsBodyExpression)).toBe(
      '[{"id":"11111111-1111-1111-1111-111111111111","balance":123.45}]',
    );
  });

  it("declares createdAt/updatedAt fixtures with accessor assertions only when audited (configuration-find-by-id-persistence-test)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedFindById = audited.find((artifact) => artifact.templateId === "configuration-find-by-id-persistence-test");
    expect((auditedFindById?.model as { fixtures: unknown[] }).fixtures).toEqual(expect.arrayContaining([
      expect.objectContaining({ constantName: "WALLET_CREATED_AT", accessorName: "getCreatedAt", javaExpression: 'LocalDateTime.parse("2026-01-15T10:30:00")' }),
      expect.objectContaining({ constantName: "WALLET_UPDATED_AT", accessorName: "getUpdatedAt", javaExpression: 'LocalDateTime.parse("2026-01-15T10:31:00")' }),
    ]));

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainFindById = notAudited.find((artifact) => artifact.templateId === "configuration-find-by-id-persistence-test");
    expect((plainFindById?.model as { fixtures: { constantName: string }[] }).fixtures.map((fixture) => fixture.constantName)).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
  });

  it("declares createdAt/updatedAt json-name fixtures with formatter-based JSON text assertions only when audited (configuration-http-find-by-id-test)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedHttpFindById = audited.find((artifact) => artifact.templateId === "configuration-http-find-by-id-test");
    expect((auditedHttpFindById?.model as { imports: string[] }).imports).toContain("java.time.format.DateTimeFormatter");
    expect((auditedHttpFindById?.model as { fixtures: unknown[] }).fixtures).toEqual(expect.arrayContaining([
      expect.objectContaining({
        constantName: "WALLET_CREATED_AT",
        jsonName: "createdAt",
        javaExpression: 'LocalDateTime.parse("2026-01-15T10:30:00")',
        expectedJsonTextExpression: "DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(WALLET_CREATED_AT)",
      }),
      expect.objectContaining({
        constantName: "WALLET_UPDATED_AT",
        jsonName: "updatedAt",
        javaExpression: 'LocalDateTime.parse("2026-01-15T10:31:00")',
        expectedJsonTextExpression: "DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(WALLET_UPDATED_AT)",
      }),
    ]));

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainHttpFindById = notAudited.find((artifact) => artifact.templateId === "configuration-http-find-by-id-test");
    expect((plainHttpFindById?.model as { imports: string[] }).imports).not.toContain("java.time.format.DateTimeFormatter");
    expect((plainHttpFindById?.model as { fixtures: { jsonName: string }[] }).fixtures.map((fixture) => fixture.jsonName)).toEqual(["id", "balance"]);
  });

  it("extends originalEntityConstructorArguments but leaves commandArguments untouched only when audited (configuration-update-persistence-test)", () => {
    // UpdateWalletCommand never gains createdAt/updatedAt parameters (updatedAt is server-recomputed,
    // createdAt is preserved by infra) — only the pre-seeded WalletEntity construction needs the fixtures.
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedUpdate = audited.find((artifact) => artifact.templateId === "configuration-update-persistence-test");
    expect((auditedUpdate?.model as { originalEntityConstructorArguments: string[] }).originalEntityConstructorArguments).toEqual([
      "WALLET_ID", "WALLET_BALANCE", ...auditedSuffix,
    ]);
    expect((auditedUpdate?.model as { commandArguments: string[] }).commandArguments).toHaveLength(2);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainUpdate = notAudited.find((artifact) => artifact.templateId === "configuration-update-persistence-test");
    expect((plainUpdate?.model as { originalEntityConstructorArguments: string[] }).originalEntityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
  });

  it("extends entityConstructorArguments only when audited (configuration-delete-persistence-test)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedDelete = audited.find((artifact) => artifact.templateId === "configuration-delete-persistence-test");
    expect((auditedDelete?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual([
      "WALLET_ID", "WALLET_BALANCE", ...auditedSuffix,
    ]);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainDelete = notAudited.find((artifact) => artifact.templateId === "configuration-delete-persistence-test");
    expect((plainDelete?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
  });

  it("extends entityConstructorArguments and conflictingEntityConstructorArguments across the deleted-query/restore family only when audited", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();
    const templateIds = [
      "configuration-deleted-query-persistence-test",
      "configuration-restore-persistence-test",
      "configuration-http-deleted-query-test",
      "configuration-http-restore-test",
    ];

    const audited = producer.produce(buildRequest({ audited: true }));
    for (const templateId of templateIds) {
      const artifact = audited.find((candidate) => candidate.templateId === templateId);
      expect((artifact?.model as { entityConstructorArguments: string[] }).entityConstructorArguments.slice(-2)).toEqual(auditedSuffix);
    }
    const auditedRestore = audited.find((artifact) => artifact.templateId === "configuration-restore-persistence-test");
    expect((auditedRestore?.model as { conflictingEntityConstructorArguments: string[] }).conflictingEntityConstructorArguments.slice(-2)).toEqual(auditedSuffix);
    const auditedHttpRestore = audited.find((artifact) => artifact.templateId === "configuration-http-restore-test");
    expect((auditedHttpRestore?.model as { conflictingEntityConstructorArguments: string[] }).conflictingEntityConstructorArguments.slice(-2)).toEqual(auditedSuffix);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    for (const templateId of templateIds) {
      const artifact = notAudited.find((candidate) => candidate.templateId === templateId);
      expect((artifact?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
    }
  });

  it("extends entityConstructorArguments but not the create-response fixtures only when audited (createJavaHttpCreateTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedCreate = audited.find((artifact) => artifact.templateId === "configuration-http-create-test");
    expect((auditedCreate?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual([
      "WALLET_ID", "WALLET_BALANCE", ...auditedSuffix,
    ]);
    // createdAt/updatedAt are server-generated on create, so the JSON/accessor assertion fixtures
    // must NOT include them (they'd assert a fixed literal against a real GetLocalDateTime.now() value).
    expect((auditedCreate?.model as { fixtures: unknown[] }).fixtures).toHaveLength(2);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainCreate = notAudited.find((artifact) => artifact.templateId === "configuration-http-create-test");
    expect((plainCreate?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
  });

  it("extends entityConstructorArguments but not fixtures/updatedFixtures only when audited (createJavaHttpUpdateTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedUpdate = audited.find((artifact) => artifact.templateId === "configuration-http-update-test");
    expect((auditedUpdate?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual([
      "WALLET_ID", "WALLET_BALANCE", ...auditedSuffix,
    ]);
    expect((auditedUpdate?.model as { fixtures: unknown[] }).fixtures).toHaveLength(2);
    expect((auditedUpdate?.model as { updatedFixtures: unknown[] }).updatedFixtures).toHaveLength(1);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainUpdate = notAudited.find((artifact) => artifact.templateId === "configuration-http-update-test");
    expect((plainUpdate?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
  });

  it("extends entityConstructorArguments but not fixtures/updatedFixtures only when audited (createJavaHttpPatchTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedPatch = audited.find((artifact) => artifact.templateId === "configuration-http-patch-test");
    expect((auditedPatch?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual([
      "WALLET_ID", "WALLET_BALANCE", ...auditedSuffix,
    ]);
    expect((auditedPatch?.model as { fixtures: unknown[] }).fixtures).toHaveLength(2);
    expect((auditedPatch?.model as { updatedFixtures: unknown[] }).updatedFixtures).toHaveLength(1);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainPatch = notAudited.find((artifact) => artifact.templateId === "configuration-http-patch-test");
    expect((plainPatch?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
  });

  it("extends entityConstructorArguments only when audited (createJavaHttpDeleteTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedDelete = audited.find((artifact) => artifact.templateId === "configuration-http-delete-test");
    expect((auditedDelete?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual([
      "WALLET_ID", "WALLET_BALANCE", ...auditedSuffix,
    ]);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainDelete = notAudited.find((artifact) => artifact.templateId === "configuration-http-delete-test");
    expect((plainDelete?.model as { entityConstructorArguments: string[] }).entityConstructorArguments).toEqual(["WALLET_ID", "WALLET_BALANCE"]);
  });

  it("extends every seeded record's constructorArguments only when audited (createJavaHttpFilterTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedFilter = audited.find((artifact) => artifact.templateId === "configuration-http-filter-test");
    const auditedRecords = (auditedFilter?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(auditedRecords.length).toBeGreaterThan(0);
    for (const record of auditedRecords) expect(record.constructorArguments.slice(-2)).toEqual(auditedSuffix);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainFilter = notAudited.find((artifact) => artifact.templateId === "configuration-http-filter-test");
    const plainRecords = (plainFilter?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(plainRecords.length).toBeGreaterThan(0);
    for (const record of plainRecords) expect(record.constructorArguments).toHaveLength(2);
  });

  it("extends every seeded record's constructorArguments only when audited (createJavaPagingPersistenceTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedPaging = audited.find((artifact) => artifact.templateId === "configuration-paging-persistence-test");
    const auditedRecords = (auditedPaging?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(auditedRecords.length).toBeGreaterThan(0);
    for (const record of auditedRecords) expect(record.constructorArguments.slice(-2)).toEqual(auditedSuffix);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainPaging = notAudited.find((artifact) => artifact.templateId === "configuration-paging-persistence-test");
    const plainRecords = (plainPaging?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(plainRecords.length).toBeGreaterThan(0);
    for (const record of plainRecords) expect(record.constructorArguments).toHaveLength(2);
  });

  it("extends every seeded record's constructorArguments only when audited (createJavaFilteredPagingPersistenceTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedFilteredPaging = audited.find((artifact) => artifact.templateId === "configuration-querydsl-filter-paging-persistence-test");
    const auditedRecords = (auditedFilteredPaging?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(auditedRecords.length).toBeGreaterThan(0);
    for (const record of auditedRecords) expect(record.constructorArguments.slice(-2)).toEqual(auditedSuffix);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainFilteredPaging = notAudited.find((artifact) => artifact.templateId === "configuration-querydsl-filter-paging-persistence-test");
    const plainRecords = (plainFilteredPaging?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(plainRecords.length).toBeGreaterThan(0);
    for (const record of plainRecords) expect(record.constructorArguments).toHaveLength(2);
  });

  it("orders create and update persistence command arguments identifier-first for non-first identifiers", () => {
    const artifacts = new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(buildNonFirstIdentifierRequest());

    expect(artifacts.find((artifact) => artifact.templateId === "configuration-create-persistence-test")?.model).toMatchObject({
      commandArguments: ["WALLET_ID", "WALLET_BALANCE"],
      conflictCommandArguments: ["WALLET_ID", 'new BigDecimal("124.45")'],
      fixtures: [
        { constantName: "WALLET_BALANCE", javaExpression: 'new BigDecimal("123.45")' },
        { constantName: "WALLET_ID", javaExpression: 'UUID.fromString("11111111-1111-1111-1111-111111111112")' },
      ],
    });
    const update = artifacts.find((artifact) => artifact.templateId === "configuration-update-persistence-test")?.model as {
      commandArguments: string[];
      missingCommandArguments: string[];
      originalEntityConstructorArguments: string[];
      assertionFixtures: { constantName: string; accessorName: string }[];
    };
    expect(update.commandArguments).toEqual(["WALLET_ID", "WALLET_UPDATED_BALANCE"]);
    expect(update.missingCommandArguments).toEqual(["WALLET_MISSING_ID", "WALLET_UPDATED_BALANCE"]);
    expect(update.originalEntityConstructorArguments).toEqual(["WALLET_BALANCE", "WALLET_ID"]);
    expect(update.assertionFixtures).toEqual([
      { constantName: "WALLET_UPDATED_BALANCE", accessorName: "getBalance" },
      { constantName: "WALLET_ID", accessorName: "getId" },
    ]);
  });

  it("propagates type-aware identifier rejection into configuration HTTP tests", async () => {
    const expectedPaths: Record<PrimitiveType, { readonly requiresParsing: boolean; readonly pathLiteral: string; readonly invalidJsonLiteral: string }> = {
      string: { requiresParsing: false, pathLiteral: "", invalidJsonLiteral: "[]" },
      boolean: { requiresParsing: true, pathLiteral: "not-a-boolean", invalidJsonLiteral: '"not-a-boolean"' },
      int32: { requiresParsing: true, pathLiteral: "not-a-number", invalidJsonLiteral: '"not-a-number"' },
      int64: { requiresParsing: true, pathLiteral: "not-a-number", invalidJsonLiteral: '"not-a-number"' },
      decimal: { requiresParsing: true, pathLiteral: "not-a-decimal", invalidJsonLiteral: '"not-a-decimal"' },
      uuid: { requiresParsing: true, pathLiteral: "not-a-uuid", invalidJsonLiteral: '"not-a-uuid"' },
      date: { requiresParsing: true, pathLiteral: "not-a-date", invalidJsonLiteral: '"not-a-date"' },
      datetime: { requiresParsing: true, pathLiteral: "not-a-datetime", invalidJsonLiteral: '"not-a-datetime"' },
    };
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();
    const engine = new NunjucksTemplateEngine([templatePack]);

    for (const identifierType of primitiveTypes) {
      const expected = expectedPaths[identifierType];
      const artifacts = producer.produce(buildNonFirstIdentifierRequest(identifierType));
      const find = (templateId: string) => artifacts.find((artifact) => artifact.templateId === templateId)?.model as Record<string, unknown>;

      for (const templateId of [
        "configuration-http-find-by-id-test",
        "configuration-http-delete-test",
        "configuration-http-update-test",
        "configuration-http-patch-test",
      ]) {
        expect(find(templateId), templateId).toMatchObject({
          identifierRequiresParsing: expected.requiresParsing,
          invalidIdentifierPathLiteral: expected.pathLiteral,
        });
      }
      expect(find("configuration-http-create-test").invalidIdentifierPayloadExpression)
        .toBe(JSON.stringify(`{"balance":123.45,"id":${expected.invalidJsonLiteral}}`));
    }

    const stringArtifacts = producer.produce(buildNonFirstIdentifierRequest("string"));
    for (const [templateId, template] of [
      ["configuration-http-find-by-id-test", "configuration/http-find-by-id-test.java.njk"],
      ["configuration-http-delete-test", "configuration/http-delete-test.java.njk"],
      ["configuration-http-update-test", "configuration/http-update-test.java.njk"],
      ["configuration-http-patch-test", "configuration/http-patch-test.java.njk"],
    ] as const) {
      const model = stringArtifacts.find((artifact) => artifact.templateId === templateId)!.model;
      const source = await engine.render(template, model);
      expect(source, template).not.toContain("shouldRejectInvalidPathIdentifier");
      expect(source, template).not.toContain("shouldRejectInvalidIdentifier");
      expect(source, template).not.toContain("not-a-uuid");
    }
  });

  it("uses ISO formatter JSON text assertions for datetime identifiers and datetime attributes across configuration HTTP tests", async () => {
    const request = buildNonFirstIdentifierRequest("datetime");
    request.application.entities[0]!.attributes.push(
      { name: "recordedAt", type: "datetime", required: true, identifier: false },
    );
    const artifacts = new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(request);
    const find = (templateId: string) => artifacts.find((artifact) => artifact.templateId === templateId)?.model as {
      imports: string[];
      fixtures: { constantName: string; expectedJsonTextExpression: string }[];
      updatedFixtures?: { constantName: string; expectedJsonTextExpression: string }[];
    };
    const engine = new NunjucksTemplateEngine([templatePack]);
    const templates = [
      ["configuration-http-create-test", "configuration/http-create-test.java.njk"],
      ["configuration-http-find-by-id-test", "configuration/http-find-by-id-test.java.njk"],
      ["configuration-http-update-test", "configuration/http-update-test.java.njk"],
      ["configuration-http-patch-test", "configuration/http-patch-test.java.njk"],
    ] as const;

    for (const [templateId, template] of templates) {
      const model = find(templateId);
      expect(model.imports, templateId).toContain("java.time.format.DateTimeFormatter");
      expect(model.fixtures, templateId).toEqual(expect.arrayContaining([
        expect.objectContaining({
          constantName: "WALLET_BALANCE",
          expectedJsonTextExpression: templateId === "configuration-http-find-by-id-test" || templateId === "configuration-http-create-test"
            ? "String.valueOf(WALLET_BALANCE)"
            : "String.valueOf(WALLET_UPDATED_BALANCE)",
        }),
        expect.objectContaining({
          constantName: "WALLET_ID",
          expectedJsonTextExpression: "DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(WALLET_ID)",
        }),
        expect.objectContaining({
          constantName: "WALLET_RECORDED_AT",
          expectedJsonTextExpression: templateId === "configuration-http-find-by-id-test" || templateId === "configuration-http-create-test"
            ? "DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(WALLET_RECORDED_AT)"
            : "DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(WALLET_UPDATED_RECORDED_AT)",
        }),
      ]));
      if (model.updatedFixtures !== undefined) {
        expect(model.updatedFixtures, templateId).toEqual(expect.arrayContaining([
          expect.objectContaining({
            constantName: "WALLET_UPDATED_BALANCE",
            expectedJsonTextExpression: "String.valueOf(WALLET_UPDATED_BALANCE)",
          }),
          expect.objectContaining({
            constantName: "WALLET_UPDATED_RECORDED_AT",
            expectedJsonTextExpression: "DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(WALLET_UPDATED_RECORDED_AT)",
          }),
        ]));
      }
      const source = await engine.render(template, model);
      expect(source, templateId).toContain('assertThat(body.path("id").asText()).isEqualTo(DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(WALLET_ID));');
      expect(source, templateId).not.toContain("String.valueOf(WALLET_ID)");
    }
  });

  it("extends every seeded record's constructorArguments only when audited (createJavaQuerydslFilterPersistenceTestModel)", () => {
    const producer = new JavaSpringCleanMultimoduleConfigurationArtifactProducer();

    const audited = producer.produce(buildRequest({ audited: true }));
    const auditedQuerydsl = audited.find((artifact) => artifact.templateId === "configuration-querydsl-filter-persistence-test");
    const auditedRecords = (auditedQuerydsl?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(auditedRecords.length).toBeGreaterThan(0);
    for (const record of auditedRecords) expect(record.constructorArguments.slice(-2)).toEqual(auditedSuffix);

    const notAudited = producer.produce(buildRequest({ audited: false }));
    const plainQuerydsl = notAudited.find((artifact) => artifact.templateId === "configuration-querydsl-filter-persistence-test");
    const plainRecords = (plainQuerydsl?.model as { records: { constructorArguments: string[] }[] }).records;
    expect(plainRecords.length).toBeGreaterThan(0);
    for (const record of plainRecords) expect(record.constructorArguments).toHaveLength(2);
  });
});
