import { EventEmitter } from "node:events";
import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";

import { formatCliError } from "../CliErrorFormatter.js";
import { parseGenerateOptions } from "../CliArguments.js";
import { GenerateCommand } from "./GenerateCommand.js";

type BatchResponse =
  | {
    readonly id: string;
    readonly ok: true;
    readonly operations: readonly { readonly kind: string; readonly targetPath: string }[];
    readonly summary: { readonly operations: number; readonly create: number };
  }
  | { readonly id: string | null; readonly ok: false; readonly errors: readonly string[] };

class BatchUsageError extends Error { public readonly code = "CLI001"; }

/** One request produces one response; nothing from generation reaches stdout. */
export async function processBatchLine(line: string): Promise<BatchResponse> {
  let id: string | null = null;
  try {
    let request: unknown;
    try {
      request = JSON.parse(line);
    } catch {
      throw new BatchUsageError("Invalid JSON request.");
    }
    if (typeof request !== "object" || request === null || Array.isArray(request)) {
      throw new BatchUsageError("Request must be a JSON object.");
    }
    const candidate = request as { readonly id?: unknown; readonly args?: unknown };
    if (typeof candidate.id === "string" && candidate.id.trim().length > 0) id = candidate.id;
    if (id === null) throw new BatchUsageError("Request id must be a non-empty string.");
    if (!Array.isArray(candidate.args) || !candidate.args.every((arg) => typeof arg === "string")) {
      throw new BatchUsageError("Request args must be an array of strings.");
    }
    if (candidate.args[0] !== "generate") {
      throw new BatchUsageError("Batch requests support only 'generate'.");
    }
    let options;
    try {
      options = parseGenerateOptions(candidate.args.slice(1));
    } catch (error) {
      throw new BatchUsageError(error instanceof Error ? error.message : "Invalid command usage.");
    }
    const plan = await new GenerateCommand().generate(options);
    const operations = plan.operations.map(({ kind, targetPath }) => ({ kind, targetPath }));
    return {
      id,
      ok: true,
      operations,
      summary: {
        operations: operations.length,
        create: operations.filter(({ kind }) => kind === "CREATE").length,
      },
    };
  } catch (error) {
    return { id, ok: false, errors: formatCliError(error) };
  }
}

/** Serial NDJSON transport. EOF drains the active request; signals stop intake. */
export async function runBatch(
  input: Readable = process.stdin,
  output: Writable = process.stdout,
  signalSource: EventEmitter = process,
): Promise<number> {
  const lines = createInterface({ input, crlfDelay: Infinity });
  let failed = false;
  let signalExitCode = 0;
  const stop = (code: number): void => {
    if (signalExitCode !== 0) return;
    signalExitCode = code;
    lines.close();
  };
  const onSigInt = (): void => stop(130);
  const onSigTerm = (): void => stop(143);
  signalSource.on("SIGINT", onSigInt);
  signalSource.on("SIGTERM", onSigTerm);
  try {
    for await (const line of lines) {
      if (signalExitCode !== 0) break;
      if (line.trim().length === 0) continue;
      const response = await processBatchLine(line);
      // This write is the request's only output sink. Wait until it is flushed
      // before accepting the next response or completing a signal shutdown.
      await new Promise<void>((resolve, reject) => {
        output.write(`${JSON.stringify(response)}\n`, (error) => {
          if (error) reject(error);
          else resolve();
        });
      });
      if (!response.ok) failed = true;
    }
  } finally {
    lines.close();
    signalSource.off("SIGINT", onSigInt);
    signalSource.off("SIGTERM", onSigTerm);
  }
  return signalExitCode || (failed ? 1 : 0);
}
