import { describe, expect, it, vi } from "vitest";
import { NodeFileSystemReader } from "@corporate-code-generator/file-writer-node";
import { GenerateCommand } from "../src/commands/GenerateCommand.js";
import { NunjucksTemplateEngine } from "@corporate-code-generator/template-engine-nunjucks";

const profiles = ["java-spring-clean", "java-spring-clean-multimodule", "nestjs-clean-architecture", "dotnet-clean-architecture"];
const model = (plural?: string) => JSON.stringify({ schemaVersion: "1.1", application: { name: "people-service", namespace: "io.example.people" }, entities: [{ name: "Person", ...(plural === undefined ? {} : { plural }), attributes: [{ name: "id", type: "uuid", identifier: true, required: true }, { name: "label", type: "string" }] }] });
function reader(content: string) {
  const fs = new NodeFileSystemReader();
  return { readText: (path: string) => path === "test-model" ? Promise.resolve(content) : fs.readText(path), exists: (path: string) => fs.exists(path) };
}
const options = (profileId: string, ef = false) => ({ modelPath: "test-model", profileId, moduleIds: [] as string[], optionAssignments: new Map(ef ? [["persistence", "efcore"]] : []), outputDirectory: undefined, dryRun: true });
describe("transversal plurals", () => {
  it.each([
    ["first-name", "JAVA010", "Invalid Java property"],
    ["Class", "JAVA011", "getClass"],
  ])("rejects emitted invalid Java attribute %s before partial rendering", async (name, code, message) => {
    const content = model().replace('"name":"label"', `"name":"${name}"`);
    const writer = vi.fn(async () => undefined);
    const render = vi.spyOn(NunjucksTemplateEngine.prototype, "render");
    try {
      await expect(new GenerateCommand(writer, reader(content)).generate({ ...options("java-spring-clean-multimodule"), moduleIds: ["build"], dryRun: false, outputDirectory: "unused" })).rejects.toMatchObject({ issues: expect.arrayContaining([expect.objectContaining({ code, path: "entities[0].attributes[1].name", message: expect.stringContaining(message) })]) });
      expect(render).not.toHaveBeenCalled();
      expect(writer).not.toHaveBeenCalled();
    } finally { render.mockRestore(); }
  });
  it("does not add the attribute restriction to schema 1.0", async () => {
    const content = model().replace('"schemaVersion":"1.1"', '"schemaVersion":"1.0"').replace('"name":"label"', '"name":"first-name"');
    const plan = await new GenerateCommand(undefined, reader(content)).generate({ ...options("java-spring-clean-multimodule"), moduleIds: ["build"] });
    expect(plan.operations.length).toBeGreaterThan(0);
  });
  it("rejects a schema 1.1 reserved SQL attribute before a partial Java build renders or writes", async () => {
    const content = model().replace('"name":"label"', '"name":"select"');
    const writer = vi.fn(async () => undefined);
    const render = vi.spyOn(NunjucksTemplateEngine.prototype, "render");
    try {
      await expect(new GenerateCommand(writer, reader(content)).generate({ ...options("java-spring-clean-multimodule"), moduleIds: ["build"], dryRun: false, outputDirectory: "unused" })).rejects.toMatchObject({ issues: expect.arrayContaining([expect.objectContaining({ code: "JAVA010", path: "entities[0].attributes[1].name" })]) });
      expect(render).not.toHaveBeenCalled();
      expect(writer).not.toHaveBeenCalled();
    } finally { render.mockRestore(); }
  });
  it("accepts underscore in .NET entity and explicit plural", async () => {
    const content = model("Team_Members").replace('"Person"', '"Team_Member"');
    const plan = await new GenerateCommand(undefined, reader(content)).generate(options("dotnet-clean-architecture", true));
    expect(plan.operations.some((operation) => operation.content.includes('.ToTable("team_members")'))).toBe(true);
  });
  it.each(profiles.flatMap((profile) => [true, false].map((dryRun) => ({ profile, dryRun }))))("rejects normalized plural collisions for $profile before writes", async ({ profile, dryRun }) => {
    const content = JSON.stringify({ schemaVersion: "1.1", application: { name: "example", namespace: "io.example" }, entities: [
      { name: "Person", plural: "People", attributes: [{ name: "id", type: "uuid", identifier: true }] },
      { name: "Member", plural: "people", attributes: [{ name: "id", type: "uuid", identifier: true }] },
    ] });
    const writer = vi.fn(async () => undefined);
    const command = new GenerateCommand(writer, reader(content));
    const code = profile.startsWith("java-") ? "JAVA009" : profile.startsWith("nestjs-") ? "NESTJS005" : "DOTNET022";
    await expect(command.generate({ ...options(profile), dryRun, outputDirectory: dryRun ? undefined : "unused" })).rejects.toMatchObject({ issues: expect.arrayContaining([expect.objectContaining({ code, path: "entities[1].plural" })]) });
    expect(writer).not.toHaveBeenCalled();
  });
  it.each(profiles)("rejects derived collisions in partial build selection for %s", async (profileId) => {
    const content = JSON.stringify({ schemaVersion: "1.1", application: { name: "example", namespace: "io.example" }, entities: [
      { name: "Person", plural: "AB", attributes: [{ name: "id", type: "uuid", identifier: true }] },
      { name: "Member", plural: profileId === "dotnet-clean-architecture" ? "AB" : "A_B", attributes: [{ name: "id", type: "uuid", identifier: true }] },
    ] });
    const writer = vi.fn(async () => undefined);
    const render = vi.spyOn(NunjucksTemplateEngine.prototype, "render");
    const code = profileId.startsWith("java-") ? "JAVA009" : profileId.startsWith("nestjs-") ? "NESTJS005" : "DOTNET022";
    try {
      await expect(new GenerateCommand(writer, reader(content)).generate({ ...options(profileId), moduleIds: ["build"], dryRun: false, outputDirectory: "unused" })).rejects.toMatchObject({ issues: expect.arrayContaining([expect.objectContaining({ code, path: "entities[1].plural" })]) });
      expect(writer).not.toHaveBeenCalled();
      expect(render).not.toHaveBeenCalled();
    } finally { render.mockRestore(); }
  });
  it.each([
    ["java-spring-clean-multimodule", "JAVA008"],
    ["nestjs-clean-architecture", "NESTJS004"],
    ["dotnet-clean-architecture", "DOTNET021"],
  ])("rejects reserved table before partial build rendering in %s", async (profile, code) => {
    const writer = vi.fn(async () => undefined);
    const render = vi.spyOn(NunjucksTemplateEngine.prototype, "render");
    try {
      await expect(new GenerateCommand(writer, reader(model("Select"))).generate({ ...options(profile), moduleIds: ["build"], dryRun: false, outputDirectory: "unused" })).rejects.toMatchObject({ issues: expect.arrayContaining([expect.objectContaining({ code, path: "entities[0].plural" })]) });
      expect(render).not.toHaveBeenCalled();
      expect(writer).not.toHaveBeenCalled();
    } finally { render.mockRestore(); }
  });
  it("allows SQL reserved plural in Java simple, which has no database", async () => {
    const plan = await new GenerateCommand(undefined, reader(model("Select"))).generate(options("java-spring-clean"));
    expect(plan.operations.some((operation) => operation.content.includes('/select'))).toBe(true);
  });
  it.each(["API_PERSON", "API_PERSON".toLowerCase(), "apiPerson"])("uses the semantic name consistently in Java multimodule for %s", async (name) => {
    const content = model().replace('"Person"', JSON.stringify(name));
    const plan = await new GenerateCommand(undefined, reader(content)).generate(options("java-spring-clean-multimodule"));
    const paths = plan.operations.map((op) => op.targetPath.replaceAll("\\\\", "/"));
    const find = (suffix: string) => {
      const matches = plan.operations.filter((op) => op.targetPath.replaceAll("\\\\", "/").endsWith(suffix));
      expect(matches, suffix).toHaveLength(1);
      return matches[0]!.content;
    };
    const entity = plan.operations.find((op) => op.targetPath.endsWith("Entity.java") && op.content.includes("@Table(name ="));
    const sql = plan.operations.find((op) => op.targetPath.endsWith("GatewayProviderTests.sql"));
    expect(entity).toBeDefined();
    expect(sql).toBeDefined();
    const table = /@Table\(name = "([^"]+)"/.exec(entity!.content)?.[1];
    expect(table).toBeDefined();
    expect(table).toContain("people");
    expect(sql!.content).toContain(`INSERT INTO ${table} (`);
    const useCase = paths.find((path) => /\/Find.*PeopleUseCase\.java$/i.test(path));
    expect(useCase).toBeDefined();
    const className = useCase!.split("/").at(-1)!.replace(".java", "");
    expect(find(`/${className}.java`)).toContain(`interface ${className}`);
    expect(plan.operations.some((op) => op.targetPath.endsWith("Controller.java") && op.content.includes(className.replace("UseCase", "ByFilterPageUseCase")))).toBe(true);
    expect(plan.operations.some((op) => op.targetPath.endsWith("Controller.java") && /@RequestMapping\("\/[^"/]*people"\)/i.test(op.content))).toBe(true);
  });
  it("plans string filter, paging and OpenAPI assertions from the actual model", async () => {
    const plan = await new GenerateCommand(undefined, reader(model().replace('"type":"string"', '"type":"string","required":true'))).generate(options("java-spring-clean-multimodule"));
    const file = (suffix: string) => {
      const result = plan.operations.find((op) => op.targetPath.endsWith(suffix));
      expect(result, suffix).toBeDefined();
      return result!.content;
    };
    expect(file("PersonRestFilterDefinition.java")).toContain('RestFilterFieldDefinition.of("label", "label", List.of(RestFilterOperator.EQ, RestFilterOperator.NE, RestFilterOperator.CONTAINS');
    expect(file("PersonQuerydslFilterPagingPersistenceTests.java")).toContain('FilterOperator.IN, List.of("sample-3", "sample-4", "sample-5")');
    expect(file("PersonHttpFilterTests.java")).toContain('label:gt:1');
    const openapi = file("PersonOpenApiSmokeTests.java");
    expect(openapi.match(/properties"\)\.has\("label"\)\)\.isTrue\(\)/g)).toHaveLength(2);
    expect(openapi).not.toContain('properties").has("balance")');
  });
  it.each(profiles)("renders override in individual files for %s", async (profile) => {
    const opts = options(profile, profile === "dotnet-clean-architecture");
    if (profile === "nestjs-clean-architecture") opts.optionAssignments.set("persistence", "typeorm");
    const plan = await new GenerateCommand(undefined, reader(model("Members"))).generate(opts);
    const file = (suffix: string): string => {
      const op = plan.operations.find((item) => item.targetPath.replaceAll("\\\\", "/").endsWith(suffix));
      expect(op, suffix).toBeDefined();
      return op!.content;
    };
    if (profile === "java-spring-clean") expect(file("/api/PersonController.java")).toContain('@RequestMapping("/members")');
    if (profile === "java-spring-clean-multimodule") {
      expect(file("/entrypoint/rest/domains/person/PersonController.java")).toContain('@RequestMapping("/members")');
      expect(file("/domains/person/entity/PersonEntity.java")).toContain('@Table(name = "members")');
      expect(file("/usecase/find/FindMembersUseCase.java")).toContain("FindMembersUseCase");
    }
    if (profile === "nestjs-clean-architecture") {
      expect(file("/entrypoints/members/person.controller.ts")).toContain("@Controller('/members')");
      expect(file("/infra/models/person-entity.model.ts")).toContain("@Entity({ name: 'members' })");
    }
    if (profile === "dotnet-clean-architecture") {
      expect(file("/Domains/Members/EntryPoints/PersonEndpoints.cs")).toContain('MapGroup("/members")');
      expect(file("/Database/ApplicationDbContext.cs")).toContain('.ToTable("members")');
    }
  });
  it.each(profiles.flatMap((profile) => [undefined, "Members"].map((plural) => ({ profile, plural }))))("uses $plural in $profile consistently and deterministically", async ({ profile, plural }) => {
    const command = new GenerateCommand(undefined, reader(model(plural)));
    const plan = await command.generate(options(profile, profile === "dotnet-clean-architecture"));
    const again = await command.generate(options(profile, profile === "dotnet-clean-architecture"));
    expect(plan.operations).toEqual(again.operations);
    const text = plan.operations.map((operation) => operation.content).join("\n");
    const word = plural === undefined ? "people" : "members";
    expect(text.toLowerCase()).toContain(`/${word}`);
    if (profile === "java-spring-clean-multimodule") {
      expect(text).toContain(`@Table(name = "${word}"`);
      expect(text).toContain(`Find${plural ?? "People"}`);
    }
    if (profile === "nestjs-clean-architecture") expect(text).toContain(`/${word}`);
    if (profile === "dotnet-clean-architecture") expect(text).toContain(`.ToTable("${word}")`);
  });
});
