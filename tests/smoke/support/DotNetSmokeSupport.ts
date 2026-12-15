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
 * No telemetry (of the CLI and of the Microsoft Testing Platform), no banner, an
 * English UI so output can be matched, and no MSBuild node left running: on
 * Windows a surviving node holds the generated directory's files open and breaks
 * cleanup.
 */
const dotnetEnvironment = {
  ...process.env,
  DOTNET_CLI_TELEMETRY_OPTOUT: "1",
  DOTNET_CLI_UI_LANGUAGE: "en",
  DOTNET_NOLOGO: "1",
  MSBUILDDISABLENODEREUSE: "1",
  TESTINGPLATFORM_TELEMETRY_OPTOUT: "1",
};

export async function runDotNet(
  cwd: string,
  args: readonly string[],
  timeoutMs: number = dotnetSmokeTimeoutMs,
): Promise<DotNetResult> {
  try {
    const result = await execFileAsync("dotnet", args, {
      cwd,
      env: dotnetEnvironment,
      timeout: timeoutMs,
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
 * What an unavailable toolchain means: a failure when CI requires the smoke, a
 * skip with a warning otherwise, as for Maven. The toolchain is the SDK and the
 * NuGet feed, since a generated solution cannot restore without either.
 */
export function unavailableMessage(reason: string, required: boolean): string {
  return required
    ? `.NET build smoke requires the .NET SDK and NuGet feed access (CODEGEN_REQUIRE_DOTNET_SMOKE=true), but ${reason}.`
    : `.NET build smoke skipped: ${reason}. Set CODEGEN_REQUIRE_DOTNET_SMOKE=true to require the .NET SDK and NuGet feed access.`;
}

export function dotnetSmokeRequired(): boolean {
  return process.env.CODEGEN_REQUIRE_DOTNET_SMOKE === "true";
}

const ERROR_CODE = /\berror ([A-Za-z]+\d+)\b/g;

/**
 * Whether a failed `dotnet restore` failed only because the feed could not be
 * reached: it failed, and every error it reported is NU1301. Any other restore
 * failure (a missing package, a version conflict, an advisory) is a real defect
 * and must never be mistaken for an unavailable feed.
 */
export function isFeedUnavailable(restore: DotNetResult): boolean {
  if (restore.code === 0) return false;

  const codes = [...`${restore.stdout}\n${restore.stderr}`.matchAll(ERROR_CODE)].map((match) => match[1]);

  return codes.length > 0 && codes.every((code) => code === "NU1301");
}

const CODED_DIAGNOSTIC = /\b(?:warning|error) [A-Za-z]+\d+\b/;

/** NU1900 means the vulnerability check could not reach the feed; restore itself still worked. */
const TOLERATED_CODE = /\b(?:warning|error) NU1900\b/;

/**
 * Every line of restore, build or test output that carries a diagnostic code
 * (`warning CS8618`, `error NU1301`, ...), except NU1900. A diagnostic without a
 * code, such as the SDK's "Unable to find a project to restore!" for a solution
 * with no project, is not listed.
 */
export function codedDiagnostics(output: string): readonly string[] {
  return output
    .split(/\r?\n/)
    .filter((line) => CODED_DIAGNOSTIC.test(line) && !TOLERATED_CODE.test(line));
}

export interface TestSummary {
  readonly total: number;
  readonly failed: number;
  readonly succeeded: number;
}

/**
 * Reads the Microsoft Testing Platform summary (`total: 6`, `failed: 0`,
 * `succeeded: 6`), or undefined when the output has none.
 */
export function parseTestSummary(output: string): TestSummary | undefined {
  const figure = (name: string): number | undefined => {
    const match = new RegExp(`^\\s*${name}: (\\d+)\\s*$`, "m").exec(output);

    return match === null ? undefined : Number(match[1]);
  };
  const total = figure("total");
  const failed = figure("failed");
  const succeeded = figure("succeeded");

  return total === undefined || failed === undefined || succeeded === undefined
    ? undefined
    : { total, failed, succeeded };
}
