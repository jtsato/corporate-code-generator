import { describe, expect, it } from "vitest";
import type { EntityModel, GenerationRequest } from "@corporate-code-generator/core";
import { JavaModelValidationError, JavaSpringCleanMultimoduleConfigurationArtifactProducer } from "../src/index.js";

const ns = "io.github.jtsato.walletservice";
const core = `${ns}.core`;
const infra = `${ns}.infra.database.domains.wallet`;
const useCase = `${core}.domains.wallet.usecase`;

const wallet: EntityModel = {
  name: "Wallet",
  attributes: [
    { name: "id", type: "uuid", required: true, identifier: true },
    { name: "balance", type: "decimal", required: true, identifier: false },
  ],
};
const auditedWallet: EntityModel = { ...wallet, audited: true };

const auditedSuffix = [
  'LocalDateTime.parse("2026-01-15T10:30:00")',
  'LocalDateTime.parse("2026-01-15T10:31:00")',
];

function produce(entities: readonly EntityModel[], schemaVersion = "1.0") {
  const request: GenerationRequest = {
    application: { schemaVersion, name: "wallet-service", namespace: ns, entities },
    profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules: [] },
    modules: [{ id: "configuration", requires: [] }],
  };
  return new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(request);
}

function modelOf<T = Record<string, unknown>>(artifacts: ReturnType<typeof produce>, templateId: string): T {
  const artifact = artifacts.find((candidate) => candidate.templateId === templateId);
  expect(artifact, templateId).toBeDefined();
  return artifact!.model as T;
}

const jpaEntity = `${infra}.entity.WalletEntity`;
const repository = `${infra}.repository.WalletRepository`;
const httpClientImports = ["java.net.URI", "java.net.http.HttpClient", "java.net.http.HttpRequest", "java.net.http.HttpResponse"];
const testImports = [
  "org.junit.jupiter.api.AfterEach",
  "org.junit.jupiter.api.Test",
  "org.springframework.beans.factory.annotation.Autowired",
  "org.springframework.boot.test.context.SpringBootTest",
];
const activeProfiles = "org.springframework.test.context.ActiveProfiles";
const serverPort = "org.springframework.boot.test.web.server.LocalServerPort";

const httpDeletedImports = [
  "com.fasterxml.jackson.databind.ObjectMapper", jpaEntity, repository,
  "java.math.BigDecimal", ...httpClientImports, "java.time.LocalDateTime", "java.util.UUID",
  ...testImports, serverPort, activeProfiles,
];

// Exact import lists of an audited entity (`insertUriImport` puts URI before the
// HTTP client types; the collector alone sorts it after them). A plain entity gets the same list
// without the two audit-only `java.time` imports.
const auditedImports: Readonly<Record<string, readonly string[]>> = {
  "configuration-http-persistence-read-test": [
    "com.fasterxml.jackson.databind.JsonNode", "com.fasterxml.jackson.databind.ObjectMapper", jpaEntity, repository,
    "java.math.BigDecimal", ...httpClientImports, "java.time.LocalDateTime", "java.util.UUID",
    ...testImports, serverPort, activeProfiles,
  ],
  "configuration-find-by-id-persistence-test": [
    `${core}.common.exception.NotFoundException`, `${core}.domains.wallet.model.Wallet`, `${useCase}.find.FindWalletByIdUseCase`,
    jpaEntity, repository, "java.math.BigDecimal", "java.time.LocalDateTime", "java.util.UUID", ...testImports, activeProfiles,
  ],
  "configuration-http-find-by-id-test": [
    "com.fasterxml.jackson.databind.JsonNode", "com.fasterxml.jackson.databind.ObjectMapper", jpaEntity, repository,
    "java.math.BigDecimal", ...httpClientImports.slice(1), "java.net.URI", "java.time.format.DateTimeFormatter", "java.time.LocalDateTime", "java.util.UUID",
    ...testImports, serverPort, activeProfiles,
  ],
  "configuration-update-persistence-test": [
    `${core}.common.exception.NotFoundException`, `${useCase}.update.UpdateWalletCommand`, `${useCase}.update.UpdateWalletUseCase`,
    jpaEntity, repository, "java.math.BigDecimal", "java.time.LocalDateTime", "java.util.UUID", ...testImports, activeProfiles,
  ],
  "configuration-delete-persistence-test": [
    `${core}.common.exception.NotFoundException`, `${useCase}.delete.DeleteWalletCommand`, `${useCase}.delete.DeleteWalletUseCase`,
    jpaEntity, repository, "java.math.BigDecimal", "java.time.LocalDateTime", "java.util.UUID", ...testImports, activeProfiles,
  ],
  "configuration-deleted-query-persistence-test": [
    `${core}.common.filter.FilterExpression`, `${core}.common.paging.PageRequest`, `${core}.domains.wallet.model.WalletTombstone`,
    `${useCase}.delete.DeleteWalletCommand`, `${useCase}.delete.DeleteWalletUseCase`,
    `${useCase}.find.FindDeletedWalletByIdUseCase`, `${useCase}.find.FindDeletedWalletsByFilterPageUseCase`,
    jpaEntity, repository, "java.math.BigDecimal", "java.time.LocalDateTime", "java.util.List", "java.util.UUID",
    ...testImports, activeProfiles,
  ],
  "configuration-restore-persistence-test": [
    `${core}.common.exception.ConflictException`, `${core}.common.exception.NotFoundException`,
    `${useCase}.delete.DeleteWalletCommand`, `${useCase}.delete.DeleteWalletUseCase`,
    `${useCase}.restore.RestoreWalletCommand`, `${useCase}.restore.RestoreWalletUseCase`,
    jpaEntity, repository, "java.math.BigDecimal", "java.time.LocalDateTime", "java.util.UUID", ...testImports, activeProfiles,
  ],
  "configuration-http-deleted-query-test": httpDeletedImports,
  "configuration-http-restore-test": httpDeletedImports,
};

describe("JavaSpringCleanMultimoduleConfigurationArtifactProducer (mutation coverage)", () => {
  it("applies the persistence naming rules to the application", () => {
    const longName = `A${"b".repeat(70)}`;

    let error: unknown;
    try {
      produce([{ ...wallet, name: longName }]);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(JavaModelValidationError);
    expect((error as JavaModelValidationError).issues.map((issue) => issue.code)).toContain("JAVA008");
  });

  it("imports exactly what each audited and plain persistence or HTTP test needs", () => {
    const audited = produce([auditedWallet]);
    const plain = produce([wallet]);

    for (const [templateId, imports] of Object.entries(auditedImports)) {
      expect(modelOf(audited, templateId).imports, templateId).toEqual(imports);
      expect(modelOf(plain, templateId).imports, templateId).toEqual(
        imports.filter((value) => value !== "java.time.LocalDateTime" && value !== "java.time.format.DateTimeFormatter"),
      );
    }
  });

  it("declares complete audit fixtures and constructor arguments", () => {
    const audited = produce([auditedWallet]);

    expect(modelOf<{ fixtures: unknown[] }>(audited, "configuration-find-by-id-persistence-test").fixtures.slice(-2)).toEqual([
      { constantName: "WALLET_CREATED_AT", type: "LocalDateTime", javaExpression: auditedSuffix[0], accessorName: "getCreatedAt" },
      { constantName: "WALLET_UPDATED_AT", type: "LocalDateTime", javaExpression: auditedSuffix[1], accessorName: "getUpdatedAt" },
    ]);
    expect(modelOf(audited, "configuration-deleted-query-persistence-test").entityConstructorArguments)
      .toEqual(["WALLET_ID", "WALLET_BALANCE", ...auditedSuffix]);
  });

  it("declares one time configuration as soon as any entity is audited", () => {
    const ledger: EntityModel = { ...wallet, name: "Ledger" };

    const times = produce([ledger, auditedWallet]).filter((artifact) => artifact.templateId === "configuration-time");

    expect(times).toEqual([{
      templateId: "configuration-time",
      model: {
        packageName: `${ns}.configuration.time`,
        imports: [
          `${core}.common.time.GetLocalDateTime`,
          `${core}.common.time.GetLocalDateTimeImpl`,
          "org.springframework.context.annotation.Bean",
          "org.springframework.context.annotation.Configuration",
        ],
        className: "TimeConfiguration",
        timeProviderBeanMethodName: "getLocalDateTime",
        timeProviderType: "GetLocalDateTime",
        timeProviderImplementationType: "GetLocalDateTimeImpl",
      },
      outputVariables: { packagePath: "io/github/jtsato/walletservice", className: "TimeConfiguration" },
    }]);
  });

  it("imports the time provider only into audited domain wiring and omits empty relationship lists", () => {
    const timeImport = `${core}.common.time.GetLocalDateTime`;
    const audited = modelOf<{ imports: string[] }>(produce([auditedWallet]), "configuration-domain-wiring");
    const plain = modelOf<{ imports: string[] }>(produce([wallet]), "configuration-domain-wiring");

    expect(audited.imports).toContain(timeImport);
    expect(plain.imports).not.toContain(timeImport);
    expect(plain).not.toHaveProperty("gatewayDependencies");
    expect(plain).not.toHaveProperty("subResources");
  });

  it("merges relationship messages without repeating the static keys", () => {
    const transfer: EntityModel = {
      name: "Transfer",
      attributes: [{ name: "id", type: "uuid", required: true, identifier: true }],
      relationships: [{ name: "wallet", target: wallet, cardinality: "many-to-one", required: true, onDelete: "restrict" }],
    };
    const artifacts = produce([wallet, transfer], "1.1");

    for (const [templateId, notFound] of [
      ["configuration-messages", "Wallet was not found."],
      ["configuration-messages-pt-br", "Carteira não encontrada."],
    ] as const) {
      const { messages } = modelOf<{ messages: { key: string; value: string }[] }>(artifacts, templateId);
      const keys = messages.map((message) => message.key);
      expect(new Set(keys).size, templateId).toBe(keys.length);
      expect(messages.filter((message) => message.key === "wallet.not-found"), templateId)
        .toEqual([{ key: "wallet.not-found", value: notFound }]);
      expect(keys, templateId).toContain("wallet.has-transfers");
    }
  });

  it("rejects an entity without an identifier", () => {
    const entity: EntityModel = { name: "Wallet", attributes: [{ name: "balance", type: "decimal", required: true }] };

    expect(() => produce([entity])).toThrow("Cannot generate OpenAPI find-by-id smoke test for entity 'Wallet' without an identifier.");
  });

  it("conflicts only on unique values when seeding the restore conflict", () => {
    const account: EntityModel = {
      name: "Account",
      attributes: [
        { name: "code", type: "string", required: true, unique: true },
        { name: "id", type: "uuid", required: true, identifier: true },
        { name: "note", type: "string", required: true },
        { name: "region", type: "string", required: true },
        { name: "branch", type: "string", required: true },
      ],
      uniqueGroups: [["region", "branch"]],
    };
    const expected = [
      "ACCOUNT_CODE",
      'UUID.fromString("11111111-1111-1111-1111-111111111112")',
      '"sample-4"',
      "ACCOUNT_REGION",
      "ACCOUNT_BRANCH",
    ];

    expect(modelOf(produce([account]), "configuration-restore-persistence-test").conflictingEntityConstructorArguments)
      .toEqual(expected);
    expect(modelOf(produce([{ ...account, audited: true }]), "configuration-restore-persistence-test").conflictingEntityConstructorArguments)
      .toEqual([...expected, ...auditedSuffix]);
  });

  it("flags a restore conflict for a unique attribute or a unique group only", () => {
    const hasUnique = (entity: EntityModel) =>
      modelOf(produce([entity]), "configuration-restore-persistence-test").hasUniqueAttribute;
    const [id, balance] = wallet.attributes;

    expect(hasUnique(wallet)).toBe(false);
    expect(hasUnique({ ...wallet, attributes: [id!, { ...balance!, unique: true }] })).toBe(true);
    expect(hasUnique({ ...wallet, uniqueGroups: [["balance"]] })).toBe(true);
  });
});
