import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { readShards, shardOwns } from "../../scripts/mutation-shard.mjs";
import { renderSummary, scores, summarize } from "../../scripts/mutation-summary.mjs";

interface MutationShard {
  readonly id: string;
  readonly mutate: readonly string[];
}

const root = fileURLToPath(new URL("../..", import.meta.url));
const shards = readShards() as MutationShard[];

function listTypeScriptFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listTypeScriptFiles(path);
    return entry.name.endsWith(".ts") ? [relative(root, path).replaceAll("\\", "/")] : [];
  });
}

function mutatedSources(): string[] {
  const config = JSON.parse(readFileSync(join(root, "stryker.config.json"), "utf8")) as { mutate: string[] };
  expect(config.mutate).toEqual(["packages/*/src/**/*.ts", "!packages/core/src/schema/**/*.validator.ts"]);
  const packages = readdirSync(join(root, "packages"), { withFileTypes: true }).filter((entry) => entry.isDirectory());
  return packages
    .flatMap((entry) => listTypeScriptFiles(join(root, "packages", entry.name, "src")))
    .filter((file) => !(file.startsWith("packages/core/src/schema/") && file.endsWith(".validator.ts")));
}

describe("mutation shards", () => {
  it("declares unique shard ids", () => {
    const ids = shards.map((shard) => shard.id);
    expect(ids).toEqual([
      "core",
      "java-generation-core",
      "java-generation-configuration",
      "java-generation-other",
      "java-model",
      "dotnet",
      "nestjs",
      "platform",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("assigns every mutated source file to exactly one shard", () => {
    const files = mutatedSources();
    expect(files.length).toBeGreaterThan(100);
    const unowned = files.filter((file) => shards.filter((shard) => shardOwns(shard, file)).length !== 1);
    expect(unowned).toEqual([]);
  });

  it("leaves the generated schema validator out of every shard", () => {
    const validator = "packages/core/src/schema/1.1/model.schema.validator.ts";
    expect(shards.filter((shard) => shardOwns(shard, validator))).toEqual([]);
    expect(shardOwns(shards[0], "packages/core/src/schema/ModelSchemaRegistry.ts")).toBe(true);
  });

  it("splits the Java adapter between producers and the rest", () => {
    const owner = (file: string) => shards.filter((shard) => shardOwns(shard, file)).map((shard) => shard.id);
    expect(owner("packages/adapter-java/src/generation/JavaSpringCleanMultimoduleCoreArtifactProducer.ts")).toEqual([
      "java-generation-core",
    ]);
    expect(owner("packages/adapter-java/src/generation/JavaSpringCleanMultimoduleConfigurationArtifactProducer.ts")).toEqual([
      "java-generation-configuration",
    ]);
    expect(owner("packages/adapter-java/src/generation/JavaSpringCleanApiRestArtifactProducer.ts")).toEqual([
      "java-generation-other",
    ]);
    expect(owner("packages/adapter-java/src/rules/compareText.ts")).toEqual(["java-model"]);
  });

  it("rejects globs it cannot check", () => {
    expect(() => shardOwns({ id: "bad", mutate: ["packages/core/src/*.ts"] }, "packages/core/src/index.ts")).toThrow(
      "Unsupported mutation shard glob 'packages/core/src/*.ts'.",
    );
  });
});

describe("mutation summary", () => {
  const report = {
    files: {
      "a.ts": { mutants: [{ status: "Killed" }, { status: "Killed" }, { status: "Timeout" }, { status: "Survived" }] },
      "b.ts": { mutants: [{ status: "NoCoverage" }, { status: "CompileError" }, { status: "Ignored" }] },
    },
  };

  it("counts mutants by status and scores them both ways", () => {
    const counts = summarize(report);
    expect(counts).toEqual({ Killed: 2, Timeout: 1, Survived: 1, NoCoverage: 1, total: 7 });
    expect(scores(counts)).toEqual({ score: 60, scoreWithoutTimeouts: 40 });
    expect(scores({ Killed: 0, Timeout: 0, Survived: 0, NoCoverage: 0, total: 0 })).toEqual({
      score: undefined,
      scoreWithoutTimeouts: undefined,
    });
  });

  it("renders one row per shard, a total and missing reports", () => {
    expect(renderSummary([["core", report], ["dotnet", undefined], ["platform", report]])).toBe(
      [
        "## Mutation testing by layer",
        "",
        "| Shard | Mutants | Killed | Timeout | Survived | No coverage | Score | Score, timeouts undetected |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
        "| core | 7 | 2 | 1 | 1 | 1 | 60.00% | 40.00% |",
        "| dotnet | no report | | | | | | |",
        "| platform | 7 | 2 | 1 | 1 | 1 | 60.00% | 40.00% |",
        "| **Total (1 shard(s) without a report)** | 14 | 4 | 2 | 2 | 2 | 60.00% | 40.00% |",
        "",
      ].join("\n"),
    );
  });
});
