import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const dotnetSmokeTimeoutMs = 300_000;

export interface DotNetResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
  /** Set when the process could not be started, for example `ENOENT`. */
  readonly spawnError?: string;
}

export type DotNetAvailability =
  | { readonly available: true; readonly version: string }
  | { readonly available: false; readonly reason: string };

/**
 * No telemetry, no banner, and no MSBuild node left running: on Windows a
 * surviving node holds the generated directory's files open and breaks cleanup.
 */
const dotnetEnvironment = {
  ...process.env,
  DOTNET_CLI_TELEMETRY_OPTOUT: "1",
  DOTNET_NOLOGO: "1",
  MSBUILDDISABLENODEREUSE: "1",
};

export async function runDotNet(cwd: string, args: readonly string[]): Promise<DotNetResult> {
  try {
    const result = await execFileAsync("dotnet", args, {
      cwd,
      env: dotnetEnvironment,
      timeout: dotnetSmokeTimeoutMs,
      maxBuffer: 16 * 1024 * 1024,
    });

    return { code: 0, stdout: result.stdout, stderr: result.stderr };
  } catch (error) {
    const failure = error as { code?: number | string; stdout?: string; stderr?: string };

    return {
      code: typeof failure.code === "number" ? failure.code : -1,
      stdout: failure.stdout ?? "",
      stderr: failure.stderr ?? "",
      ...(typeof failure.code === "string" ? { spawnError: failure.code } : {}),
    };
  }
}

/**
 * Asks the SDK what it would use in `cwd`, so the answer honours the `global.json`
 * generated there. Missing `dotnet`, or no installed SDK in the pinned band, means
 * the smoke cannot run; any other failure is a broken toolchain and must be loud.
 */
export async function detectDotNet(cwd: string): Promise<DotNetAvailability> {
  const result = await runDotNet(cwd, ["--version"]);

  if (result.code === 0) return { available: true, version: result.stdout.trim() };

  const output = `${result.stdout}\n${result.stderr}`;

  if (result.spawnError === "ENOENT") {
    return { available: false, reason: "the 'dotnet' executable was not found on PATH" };
  }

  if (output.includes("A compatible .NET SDK was not found")) {
    return { available: false, reason: "no installed SDK satisfies the generated global.json pin" };
  }

  throw new Error(
    `dotnet was found but 'dotnet --version' failed (code ${String(result.code)}).\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );
}

/**
 * What an unavailable SDK means: a failure when CI requires the smoke, a skip with
 * a warning otherwise, as for Maven.
 */
export function unavailableMessage(reason: string, required: boolean): string {
  return required
    ? `.NET build smoke requires the .NET SDK (CODEGEN_REQUIRE_DOTNET_SMOKE=true), but ${reason}.`
    : `.NET build smoke skipped: ${reason}. Set CODEGEN_REQUIRE_DOTNET_SMOKE=true to require the .NET SDK.`;
}

export function dotnetSmokeRequired(): boolean {
  return process.env.CODEGEN_REQUIRE_DOTNET_SMOKE === "true";
}
