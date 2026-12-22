import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { FilePlan, FileSystemReader } from "@corporate-code-generator/core";
import { NodeFileSystemReader } from "@corporate-code-generator/file-writer-node";
import { GenerateCommand } from "../../packages/cli/src/commands/GenerateCommand.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PROFILE_PATH = /[\\/]dotnet-clean-architecture[\\/]profile\.yaml$/;
const CAPABILITY = `
capabilities:
  - id: relationships.many-to-one
    modules:
      - core
      - infra-persistence
      - web-api
      - bootstrap
`;

/**
 * Reads the repository as it is, and adds the many-to-one capability to the .NET profile in
 * memory only. The committed profile declares it in milestone 8.26; until then every other
 * generation rejects a relationship with GEN001. Once the profile declares the capability
 * this reader fails, so the overlay cannot outlive its purpose.
 */
class RelationshipOverlayReader implements FileSystemReader {
  private readonly files = new NodeFileSystemReader();

  public async readText(path: string): Promise<string> {
    const text = await this.files.readText(path);
    if (!PROFILE_PATH.test(path)) return text;
    if (/^capabilities:/m.test(text)) throw new Error("The .NET profile declares its capabilities: remove this overlay.");

    return text + CAPABILITY;
  }

  public exists(path: string): Promise<boolean> {
    return this.files.exists(path);
  }
}

export type DotNetPersistence = "memory" | "efcore";

/** The files the .NET Golden Path generates for a relationship model, by target path. Writes nothing. */
export async function generateDotNetRelationships(
  modelPath: string,
  persistence: DotNetPersistence,
): Promise<ReadonlyMap<string, string>> {
  let captured: FilePlan | undefined;
  await new GenerateCommand(async (plan) => { captured = plan; }, new RelationshipOverlayReader()).generate({
    modelPath: resolve(repoRoot, modelPath),
    profileId: "dotnet-clean-architecture",
    moduleIds: [],
    optionAssignments: new Map([["persistence", persistence]]),
    outputDirectory: "generated-in-memory",
    dryRun: false,
  });

  return new Map((captured as unknown as FilePlan).operations.map(({ targetPath, content }) => [targetPath, content]));
}

export async function writeDotNetRelationships(
  modelPath: string,
  persistence: DotNetPersistence,
  outputDirectory: string,
): Promise<void> {
  for (const [targetPath, content] of await generateDotNetRelationships(modelPath, persistence)) {
    const path = join(outputDirectory, targetPath);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, "utf8");
  }
}
