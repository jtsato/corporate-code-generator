import { ModelParser, type FilePlan, type FileSystemReader } from "@corporate-code-generator/core";
import { NodeFileSystemReader } from "@corporate-code-generator/file-writer-node";
import { DotNetModelValidationError } from "../../packages/adapter-dotnet/src/validation/DotNetModelValidationError.js";
import { DotNetModelValidator } from "../../packages/adapter-dotnet/src/validation/DotNetModelValidator.js";
import { GenerateCommand } from "../../packages/cli/src/commands/GenerateCommand.js";

export type DotNetPersistence = "memory" | "efcore";

export interface NamedAttribute {
  readonly name: string;
  readonly type: string;
  readonly identifier?: boolean;
  readonly required?: boolean;
  readonly unique?: boolean;
}

export interface NamedEntity {
  readonly name: string;
  readonly plural?: string;
  readonly audited?: boolean;
  readonly attributes: readonly NamedAttribute[];
  /** The names of the parents: each one is the target of a required many-to-one relationship. */
  readonly parents?: readonly string[];
}

/** An application model as a document, before it is parsed. */
export interface NameModel {
  readonly namespace: string;
  readonly entities: readonly NamedEntity[];
}

export const IDENTIFIER: NamedAttribute = { name: "id", type: "uuid", identifier: true, required: true };

function documentOf({ namespace, entities }: NameModel): Record<string, unknown> {
  return {
    schemaVersion: "1.1",
    application: { name: "names", namespace },
    entities: entities.map(({ parents = [], ...entity }) => ({
      ...entity,
      relationships: parents.map((target) => ({
        name: target.charAt(0).toLowerCase() + target.slice(1),
        target,
        cardinality: "many-to-one",
        required: true,
      })),
    })),
  };
}

/** The files of the whole .NET Golden Path for a model, by target path, without touching the file system. */
export async function generateNames(model: NameModel, persistence: DotNetPersistence): Promise<ReadonlyMap<string, string>> {
  const modelPath = "names-model";
  const files = new NodeFileSystemReader();
  const reader: FileSystemReader = {
    exists: (path) => files.exists(path),
    // The command resolves the path of the model, so only its end is known here.
    readText: async (path) => (path.endsWith(modelPath) ? JSON.stringify(documentOf(model)) : files.readText(path)),
  };
  let captured: FilePlan | undefined;

  await new GenerateCommand(async (plan) => { captured = plan; }, reader).generate({
    modelPath,
    profileId: "dotnet-clean-architecture",
    moduleIds: [],
    optionAssignments: new Map([["persistence", persistence]]),
    outputDirectory: "generated-in-memory",
    dryRun: false,
  });

  return new Map((captured as FilePlan).operations.map(({ targetPath, content }) => [targetPath, content]));
}

/** Whether the .NET Golden Path accepts the names of a model. */
export function acceptsNames(model: NameModel): boolean {
  try {
    new DotNetModelValidator().validate(new ModelParser().parse(documentOf(model) as never));
  } catch (error) {
    if (error instanceof DotNetModelValidationError) return false;
    throw error;
  }

  return true;
}

/**
 * Every name a segment could take away from the generated C#: its identifiers in
 * Pascal case, and the attribute classes the `[Name]` form stands for. A name the
 * source does not contain cannot change how the source resolves (ADR-136).
 */
export function segmentCandidates(files: ReadonlyMap<string, string>): readonly string[] {
  const names = [...files]
    .filter(([path]) => path.endsWith(".cs"))
    .flatMap(([, content]) => content.match(/\b[A-Z]\w*/g) ?? []);

  return [...new Set(names.flatMap((name) => [name, `${name}Attribute`]))].sort();
}
