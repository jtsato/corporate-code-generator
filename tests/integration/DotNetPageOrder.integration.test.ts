import { resolve } from "node:path";
import type { FilePlan } from "@corporate-code-generator/core";
import { describe, expect, it } from "vitest";
import { GenerateCommand } from "../../packages/cli/src/commands/GenerateCommand.js";

const INFRA = "src/main/Infra.Persistence";
const INFRA_TEST = "src/test/IntegrationTest.Infra.Persistence/Domains";
/** Identifiers of the fixture: SQLite cannot show a missing last sort key for the integer one, so it is pinned here. */
const IDENTIFIERS = [["Counter", "Number"], ["Flag", "Value"], ["Moment", "At"]] as const;
/** Entities whose identifier is text. */
const STRINGS = "tests/fixtures/dotnet-relationships-strings-model.yaml";

async function generate(persistence: "memory" | "efcore", model = "tests/fixtures/dotnet-page-order-model.yaml"): Promise<(path: string) => string> {
  let captured: FilePlan | undefined;
  await new GenerateCommand(async (plan) => { captured = plan; }).generate({
    modelPath: resolve(model),
    profileId: "dotnet-clean-architecture",
    moduleIds: [],
    optionAssignments: new Map([["persistence", persistence]]),
    outputDirectory: "generated-in-memory",
    dryRun: false,
  });
  const files = new Map((captured as unknown as FilePlan).operations.map(({ targetPath, content }) => [targetPath, content]));

  return (path) => {
    const content = files.get(path);
    if (content === undefined) throw new Error(`${path} was not generated.`);

    return content;
  };
}

const pageTests = (entity: string) => `${INFRA_TEST}/${entity}s/Providers/Get${entity}PageProviderTests.cs`;
const repository = (entity: string) => `${INFRA}/Domains/${entity}s/Repositories/${entity}Repository.cs`;

describe("order of a .NET page", () => {
  it.each(IDENTIFIERS)("ends with the identifier of %s in efcore, with and without a sort", async (entity, identifier) => {
    const content = (await generate("efcore"))(repository(entity));

    expect(content).toContain([
      "        return ordered is null",
      `            ? query.OrderBy(value => value.${identifier})`,
      `            : ordered.ThenBy(value => value.${identifier});`,
    ].join("\n"));
    expect(content).not.toContain("ordered ?? query");
  });

  it.each(IDENTIFIERS)("sorts both pages of %s and reads none past the last record, whose offset may not fit an Int32", async (entity) => {
    const content = (await generate("efcore"))(repository(entity));

    expect(content.match(/query = ApplySort\(query, page\.Sort\);\n {8}var items = page\.Offset >= totalItems \? \[\] : await query\.Skip\(\(int\)page\.Offset\)/g)).toHaveLength(2);
    expect(content.match(/query\.Skip\(/g)).toHaveLength(2);
  });

  it("orders text by its character codes in efcore, and leaves the identifier as the last key to the index", async () => {
    const [memory, efcore] = [await generate("memory", STRINGS), await generate("efcore", STRINGS)];
    const content = efcore(`${INFRA}/Domains/Countries/Repositories/CountryRepository.cs`);

    expect(content).toContain('private readonly string collation = context.Database.IsNpgsql() ? "C" : "BINARY";');
    expect(content).toContain('"code" => ApplyOrder(query, ordered, order, value => global::Microsoft.EntityFrameworkCore.EF.Functions.Collate(value.Code, collation)),');
    expect(content).toContain("    private IQueryable<CountryEntity> ApplySort(");
    expect(content).toContain("            ? query.OrderBy(value => value.Code)\n            : ordered.ThenBy(value => value.Code);");
    expect(memory(`${INFRA}/Domains/Countries/Repositories/CountryRepository.cs`)).not.toContain("ollat");
    // An entity without text keeps its repository as it was.
    const moment = (await generate("efcore"))(repository("Moment"));
    expect(moment).not.toContain("ollat");
    expect(moment).toContain("    private static IQueryable<MomentEntity> ApplySort(");
  });

  it("stores every date and time in UTC, by one convention of the DbContext", async () => {
    const content = (await generate("efcore"))(`${INFRA}/Database/ApplicationDbContext.cs`);

    expect(content).toContain("configurationBuilder.Properties<DateTimeOffset>().HaveConversion<UtcConverter>();");
    expect(content).toContain("value => value.UtcDateTime,");
  });

  it("tests the order each option promises", async () => {
    const [memory, efcore] = [await generate("memory"), await generate("efcore")];

    for (const [entity] of IDENTIFIERS) {
      expect(memory(pageTests(entity)), entity).toContain("ReturnsThePageInInsertionOrder");
      expect(memory(pageTests(entity)), entity).not.toContain("ByInstantAndReadsItInUtc");
      expect(efcore(pageTests(entity)), entity).toContain("ReturnsThePageInTheOrderOfTheIdentifiers");
      expect(efcore(pageTests(entity)), entity).not.toContain("InsertionOrder");
    }
    expect(efcore(pageTests("Moment"))).toContain("SortsEndsAtByInstantAndReadsItInUtc");
    expect(efcore(pageTests("Moment"))).not.toContain("SortsAtByInstantAndReadsItInUtc");
  });
});
