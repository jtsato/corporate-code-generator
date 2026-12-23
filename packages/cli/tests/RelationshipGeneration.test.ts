import { describe, expect, it, vi } from "vitest";
import { GenerateCommand } from "../src/commands/GenerateCommand.js";
import { ValidateCommand } from "../src/commands/ValidateCommand.js";
import { NodeFileSystemReader } from "@corporate-code-generator/file-writer-node";
import { NunjucksTemplateEngine } from "@corporate-code-generator/template-engine-nunjucks";

const profiles = ["java-spring-clean", "java-spring-clean-multimodule", "nestjs-clean-architecture", "dotnet-clean-architecture"];
describe("unsupported model capabilities", () => {
  it("keeps the multiple-relationship fixture blocked before rendering a partial Java build", async () => {
    const writer = vi.fn(async () => undefined);
    const render = vi.spyOn(NunjucksTemplateEngine.prototype, "render");
    try {
      await expect(new GenerateCommand(writer).generate({ modelPath: "tests/fixtures/java-relationship-names.json", profileId: "java-spring-clean-multimodule", moduleIds: ["build"], optionAssignments: new Map(), outputDirectory: "unused", dryRun: false })).rejects.toMatchObject({ code: "GEN001" });
      expect(render).not.toHaveBeenCalled();
      expect(writer).not.toHaveBeenCalled();
    } finally { render.mockRestore(); }
  });
  it.each([["memory", 254], ["efcore", 259]] as const)("generates customer-order-service for .NET with %s persistence", async (persistence, files) => {
    const result = await new GenerateCommand().generate({ modelPath: "examples/customer-order-service/model.yaml", profileId: "dotnet-clean-architecture", moduleIds: [], optionAssignments: new Map([["persistence", persistence]]), outputDirectory: undefined, dryRun: true });
    const paths = result.operations.map((operation) => operation.targetPath);
    expect(paths).toHaveLength(files);
    expect(paths).toContain("src/main/Core/Domains/Orders/UseCases/GetOrderPageByCustomerUseCase.cs");
    expect(paths).toContain("src/main/Infra.Persistence/Commons/Transactions/PersistenceTransaction.cs");
    expect(paths).toContain("src/test/IntegrationTest.Bootstrap/Commons/GetOrderPageByCustomerHttpRuleTests.cs");
  });
  it("validates a semantically supported 1.1 model", async () => {
    const model = { schemaVersion: "1.1", application: { name: "app" }, entities: [
      { name: "Item", plural: "Items", attributes: [{ name: "id", type: "uuid" }], relationships: [{ name: "owner", target: "Owner", cardinality: "many-to-one" }] },
      { name: "Owner", attributes: [{ name: "id", type: "uuid" }] },
    ] };
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      expect((await new ValidateCommand({ readText: async () => JSON.stringify(model), exists: async () => true }).execute("model")).exitCode).toBe(0);
    } finally { log.mockRestore(); }
  });
  it("prints the relationship issue path during generation", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const writer = vi.fn(async () => undefined);
    try {
      const exitCode = await new GenerateCommand(writer).execute({ modelPath: "packages/cli/tests/invalid-relationship.yaml", profileId: "java-spring-clean", moduleIds: [], optionAssignments: new Map(), outputDirectory: undefined, dryRun: true });
      expect(exitCode).toBe(1);
      expect(error.mock.calls.flat()).toContain("  Location: entities[0].relationships[0].target");
      expect(error.mock.calls.flat().join("\n")).toContain("MODEL013");
      expect(writer).not.toHaveBeenCalled();
    } finally { error.mockRestore(); }
  });
  it.each(profiles)("generates identical 1.0 and 1.1 models for %s", async (profileId) => {
    const actualReader = new NodeFileSystemReader();
    const original = await actualReader.readText("examples/wallet-service/model.yaml");
    const reader = { ...actualReader, readText: async (path: string) => path === "model" ? original.replace('schemaVersion: "1.0"', 'schemaVersion: "1.1"') : actualReader.readText(path), exists: (path: string) => actualReader.exists(path) };
    const options = { modelPath: "examples/wallet-service/model.yaml", profileId, moduleIds: [], optionAssignments: new Map<string, string>(), outputDirectory: undefined, dryRun: true };
    const before = await new GenerateCommand().generate(options);
    const after = await new GenerateCommand(undefined, reader).generate({ ...options, modelPath: "model" });
    expect(after.operations).toEqual(before.operations);
  });
const relationshipModel = { schemaVersion: "1.1", application: { name: "app", namespace: "io.example" }, entities: [
    { name: "Item", attributes: [{ name: "id", type: "uuid", identifier: true, required: true }, { name: "label", type: "string", required: true }], relationships: [{ name: "owner", target: "Owner", cardinality: "many-to-one", required: true }] },
    { name: "Owner", attributes: [{ name: "id", type: "uuid", identifier: true, required: true }, { name: "name", type: "string", required: true }] },
  ] };
  const relationshipReader = () => {
    const actual = new NodeFileSystemReader();
    return { readText: vi.fn(async (path: string) => path === "model" ? JSON.stringify(relationshipModel) : actual.readText(path)), exists: vi.fn((path: string) => actual.exists(path)) };
  };
  const rejectedSelections = [
    ...["java-spring-clean", "nestjs-clean-architecture"].map((profileId) => ({ profileId, moduleIds: [] as string[] })),
    ...[["build"], ["core"], ["core", "entrypoints-rest"], ["core", "infra-database"], ["build", "core", "entrypoints-rest", "infra-database"]]
      .map((moduleIds) => ({ profileId: "java-spring-clean-multimodule", moduleIds })),
    // `bootstrap` requires the other three modules, so a selection with it is complete.
    ...[["build"], ["core"], ["infra-persistence"], ["web-api"], ["build", "infra-persistence", "web-api"]]
      .map((moduleIds) => ({ profileId: "dotnet-clean-architecture", moduleIds })),
  ];
  it.each(rejectedSelections.map((selection) => ({ ...selection, label: `${selection.profileId} [${selection.moduleIds.join(",")}]` })))(
    "rejects relationships for $label with GEN001 and writes nothing",
    async ({ profileId, moduleIds }) => {
      const writer = vi.fn(async () => undefined);
      const render = vi.spyOn(NunjucksTemplateEngine.prototype, "render");
      try {
        await expect(new GenerateCommand(writer, relationshipReader()).generate({ modelPath: "model", profileId, moduleIds, optionAssignments: new Map(), outputDirectory: "output", dryRun: false }))
          .rejects.toMatchObject({ code: "GEN001" });
        expect(writer).not.toHaveBeenCalled();
        expect(render).not.toHaveBeenCalled();
      } finally { render.mockRestore(); }
    },
  );
  it("plans a relationship model for the complete java-spring-clean-multimodule profile", async () => {
    const result = await new GenerateCommand(undefined, relationshipReader()).generate({ modelPath: "model", profileId: "java-spring-clean-multimodule", moduleIds: [], optionAssignments: new Map(), outputDirectory: undefined, dryRun: true });
    const paths = result.operations.map((operation) => operation.targetPath);
    expect(paths).toContain("infra/database/src/main/java/io/example/infra/database/domains/item/entity/ItemEntity.java");
    expect(paths).toContain("entrypoints/rest/src/main/java/io/example/entrypoint/rest/domains/item/OwnerItemsController.java");
    expect(paths).toContain("core/src/main/java/io/example/core/domains/item/usecase/find/FindItemsByOwnerUseCase.java");
  });
  it.each(profiles.flatMap((profileId) => [true, false].map((dryRun) => ({ profileId, dryRun, kind: "relationship" }))))
  ("rejects $kind for $profileId (dryRun=$dryRun) without writing", async ({ profileId, dryRun, kind }) => {
    const model = { schemaVersion: "1.1", application: { name: "app", namespace: "io.example" }, entities: [
      { name: "Item", attributes: [{ name: "id", type: "uuid" }], ...(kind === "plural" ? { plural: "Items" } : { relationships: [{ name: "owner", target: "Owner", cardinality: "many-to-one" }] }) },
      { name: "Owner", attributes: [{ name: "id", type: "uuid" }] },
    ] };
    const actual = new NodeFileSystemReader();
    const reader = { readText: vi.fn(async (path: string) => path === "model" ? JSON.stringify(model) : actual.readText(path)), exists: vi.fn((path: string) => actual.exists(path)) };
    const writer = vi.fn(async () => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const render = vi.spyOn(NunjucksTemplateEngine.prototype, "render");
    try {
      const result = await new GenerateCommand(writer, reader).execute({ modelPath: "model", profileId, moduleIds: ["build"], optionAssignments: new Map(), outputDirectory: dryRun ? undefined : "output", dryRun });
      expect(result).toBe(1); expect(writer).not.toHaveBeenCalled();
      expect(render).not.toHaveBeenCalled();
      expect(error.mock.calls.flat().join(" ")).toContain("does not support");
      expect(reader.readText).toHaveBeenCalledWith("model");
    } finally { error.mockRestore(); render.mockRestore(); }
  });
});
