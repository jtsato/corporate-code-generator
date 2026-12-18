import { resolve } from "node:path";

import type { GenerateOptions } from "./commands/GenerateOptions.js";

/**
 * Runs the CLI for a full `process.argv`-shaped array and returns the process
 * exit code. Kept out of `index.ts` so it can be exercised without spawning a
 * process; `index.ts` only forwards `process.argv` and sets `process.exitCode`.
 */
export async function run(argv: readonly string[]): Promise<number> {
  const [, , command, ...args] = argv;

  if (command === undefined) {
    printUsage();
    return 1;
  }

  switch (command) {
    case "validate":
      return executeValidate(args);

    case "generate":
      return executeGenerate(args);

    case "batch":
      return executeBatch(args);

    case "--help":
    case "-h":
    case "help":
      printUsage();
      return 0;

    default:
      console.error(`Unknown command: ${command}`);
      console.error();
      printUsage();
      return 1;
  }
}

async function executeBatch(args: readonly string[]): Promise<number> {
  if (args.length > 0) {
    console.error("Error CLI001: 'batch' takes no command-line options; send generate requests on stdin.");
    return 1;
  }
  try {
    const { runBatch } = await import("./commands/BatchCommand.js");
    return await runBatch();
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : "Batch transport failed."}`);
    return 1;
  }
}

async function executeValidate(args: readonly string[]): Promise<number> {
  const modelPath = args[0];

  if (modelPath === undefined) {
    console.error("Missing application model path.");
    console.error();
    printUsage();
    return 1;
  }

  // Loaded on demand so `--help` and usage errors do not pay for the command graph.
  const { ValidateCommand } = await import("./commands/ValidateCommand.js");
  const command = new ValidateCommand();

  const result = await command.execute(
    resolve(process.cwd(), modelPath),
  );

  return result.exitCode;
}

async function executeGenerate(args: readonly string[]): Promise<number> {
  try {
    const options = parseGenerateOptions(args);
    const { GenerateCommand } = await import("./commands/GenerateCommand.js");
    return await new GenerateCommand().execute(options);
  } catch (error) {
    console.error(`Error CLI001: ${error instanceof Error ? error.message : "Invalid command usage."}`);
    return 1;
  }
}

export function parseGenerateOptions(args: readonly string[]): GenerateOptions {
  const modelPath = args[0];
  if (modelPath === undefined || modelPath.startsWith("-")) throw new Error("Missing application model path.");
  let profileId: string | undefined;
  let outputDirectory: string | undefined;
  const moduleIds: string[] = [];
  const optionAssignments = new Map<string, string>();
  let dryRun = false;
  for (let index = 1; index < args.length; index += 1) {
    const option = args[index];
    if (option === "--dry-run") { dryRun = true; continue; }
    if (option === "--profile" || option === "--output" || option === "--module" || option === "--option") {
      const value = optionValue(args, index, option);
      index += 1;
      if (option === "--profile") profileId = value;
      else if (option === "--output") outputDirectory = value;
      else if (option === "--module") moduleIds.push(value);
      else assignOption(optionAssignments, value);
      continue;
    }
    throw new Error(`Unknown option '${option}'.`);
  }
  if (profileId === undefined) throw new Error("Option '--profile' is required.");
  return { modelPath: resolve(process.cwd(), modelPath), profileId, moduleIds, optionAssignments, outputDirectory, dryRun };
}

function optionValue(args: readonly string[], optionIndex: number, option: string): string {
  const value = args[optionIndex + 1];
  if (value === undefined || value.startsWith("-")) throw new Error(`Option '${option}' requires a value.`);
  return value;
}

/**
 * Assignments are `id=value`. Which ids and values exist is the profile's to
 * say, so this only rejects the shapes no profile could accept; `OptionResolver`
 * rejects the rest with the allowed values in the message.
 */
function assignOption(assignments: Map<string, string>, assignment: string): void {
  const separatorIndex = assignment.indexOf("=");
  if (separatorIndex <= 0) throw new Error(`Option '--option' expects 'id=value', received '${assignment}'.`);
  const id = assignment.slice(0, separatorIndex);
  const value = assignment.slice(separatorIndex + 1);
  if (value === "") throw new Error(`Option '--option' expects 'id=value', received '${assignment}'.`);
  if (assignments.has(id)) throw new Error(`Option '${id}' is assigned more than once.`);
  assignments.set(id, value);
}

export function printUsage(): void {
  console.log(`
Corporate Code Generator

Usage:
  codegen validate <model>
  codegen generate <model> --profile <profile-id> [--module <module-id> ...] [--option <id>=<value> ...] [--output <directory>] [--dry-run]
  codegen batch            Read generate requests as NDJSON from stdin

Commands:
  validate <model>    Validate an application model
  generate <model>    Generate files or print a dry-run plan
  batch               Run serial generate requests in one process

Options:
  --option <id>=<v>   Select a profile technology option
  -h, --help          Show help
`);
}
