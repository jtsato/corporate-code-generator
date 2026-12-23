import { afterEach, describe, expect, it, vi } from "vitest";
import {
  codedDiagnostics,
  dotnetSmokeRequired,
  isFeedUnavailable,
  parseTestSummary,
  postgresConnection,
  postgresSmokeRequired,
  postgresUnavailableMessage,
  unavailableMessage,
  type DotNetResult,
} from "./DotNetSmokeSupport.js";

function result(code: number, stdout: string, stderr = ""): DotNetResult {
  return { code, stdout, stderr };
}

const FEED_ERROR =
  "C:\\work\\src\\main\\Core\\Core.csproj : error NU1301: Unable to load the service index for source https://api.nuget.org/v3/index.json. [C:\\work\\wallet-service.slnx]";

describe("isFeedUnavailable", () => {
  it("is true when restore failed and every error is NU1301", () => {
    expect(isFeedUnavailable(result(1, `${FEED_ERROR}\n${FEED_ERROR}\nRestore failed in 2,1 sec`))).toBe(true);
  });

  it("is read from stderr as well", () => {
    expect(isFeedUnavailable(result(1, "", FEED_ERROR))).toBe(true);
  });

  it("is false when restore succeeded, even if NU1301 appears", () => {
    expect(isFeedUnavailable(result(0, FEED_ERROR))).toBe(false);
  });

  it("is false when another error accompanies NU1301", () => {
    const missing = "error NU1101: Unable to find package xunit.v3. No packages exist with this id in source(s): nuget.org";

    expect(isFeedUnavailable(result(1, `${FEED_ERROR}\n${missing}`))).toBe(false);
  });

  it("is false when restore failed with a different error only", () => {
    expect(isFeedUnavailable(result(1, "error NU1605: Detected package downgrade"))).toBe(false);
  });

  it("is false when restore failed without any coded error", () => {
    expect(isFeedUnavailable(result(1, "Unhandled exception"))).toBe(false);
  });
});

describe("codedDiagnostics", () => {
  it("lists warnings and errors that carry a code", () => {
    const output = [
      "Build succeeded.",
      "C:\\a\\Probe.cs(5,23): error CS8618: Non-nullable property 'Value' must contain a non-null value.",
      "NuGet.targets(1,1): warning NU1604: Project dependency does not contain an inclusive lower bound.",
      "C:\\a\\b.csproj : warning NU1903: Package 'x' 1.0.0 has a known high severity vulnerability",
      "    0 Warning(s)",
      "    0 Error(s)",
    ].join("\n");

    expect(codedDiagnostics(output)).toEqual([
      "C:\\a\\Probe.cs(5,23): error CS8618: Non-nullable property 'Value' must contain a non-null value.",
      "NuGet.targets(1,1): warning NU1604: Project dependency does not contain an inclusive lower bound.",
      "C:\\a\\b.csproj : warning NU1903: Package 'x' 1.0.0 has a known high severity vulnerability",
    ]);
  });

  it("tolerates NU1900, which only says the vulnerability check could not reach the feed", () => {
    expect(codedDiagnostics("x.csproj : warning NU1900: Error occurred while getting package vulnerability data")).toEqual([]);
  });

  it("does not list a diagnostic without a code", () => {
    expect(codedDiagnostics("NuGet.targets(196,5): warning : Unable to find a project to restore! [a.slnx]")).toEqual([]);
  });

  it("splits on both line endings", () => {
    expect(codedDiagnostics("a error CS0001: x\r\nb warning CS0002: y")).toHaveLength(2);
  });
});

describe("parseTestSummary", () => {
  const summary = [
    "Test run summary: Passed!",
    "  total: 6",
    "  failed: 0",
    "  succeeded: 6",
    "  skipped: 0",
    "  duration: 480ms",
  ].join("\r\n");

  it("reads the Microsoft Testing Platform summary", () => {
    expect(parseTestSummary(summary)).toEqual({ total: 6, failed: 0, succeeded: 6 });
  });

  it("reads a failing run", () => {
    expect(parseTestSummary("  total: 9\n  failed: 2\n  succeeded: 7\n")).toEqual({ total: 9, failed: 2, succeeded: 7 });
  });

  it("is undefined without a summary or with a partial one", () => {
    expect(parseTestSummary("Build succeeded.")).toBeUndefined();
    expect(parseTestSummary("  total: 6\n  failed: 0\n")).toBeUndefined();
  });
});

describe("unavailableMessage", () => {
  it("fails with the requirement when CI requires the smoke", () => {
    expect(unavailableMessage("the NuGet feed could not be reached", true)).toBe(
      ".NET build smoke requires the .NET SDK and NuGet feed access (CODEGEN_REQUIRE_DOTNET_SMOKE=true), but the NuGet feed could not be reached.",
    );
  });

  it("skips with the way to require it otherwise", () => {
    expect(unavailableMessage("the NuGet feed could not be reached", false)).toBe(
      ".NET build smoke skipped: the NuGet feed could not be reached. Set CODEGEN_REQUIRE_DOTNET_SMOKE=true to require the .NET SDK and NuGet feed access.",
    );
  });
});

describe("unavailableMessage subject", () => {
  it("names the smoke that could not run, in both forms", () => {
    expect(unavailableMessage("no SDK", true, ".NET generated project smoke")).toBe(
      ".NET generated project smoke requires the .NET SDK and NuGet feed access (CODEGEN_REQUIRE_DOTNET_SMOKE=true), but no SDK.",
    );
    expect(unavailableMessage("no SDK", false, ".NET generated project smoke")).toBe(
      ".NET generated project smoke skipped: no SDK. Set CODEGEN_REQUIRE_DOTNET_SMOKE=true to require the .NET SDK and NuGet feed access.",
    );
  });
});

describe("dotnetSmokeRequired", () => {
  const original = process.env.CODEGEN_REQUIRE_DOTNET_SMOKE;

  afterEach(() => {
    if (original === undefined) delete process.env.CODEGEN_REQUIRE_DOTNET_SMOKE;
    else process.env.CODEGEN_REQUIRE_DOTNET_SMOKE = original;
  });

  it("is true only for the exact value true", () => {
    process.env.CODEGEN_REQUIRE_DOTNET_SMOKE = "true";
    expect(dotnetSmokeRequired()).toBe(true);
    process.env.CODEGEN_REQUIRE_DOTNET_SMOKE = "1";
    expect(dotnetSmokeRequired()).toBe(false);
    delete process.env.CODEGEN_REQUIRE_DOTNET_SMOKE;
    expect(dotnetSmokeRequired()).toBe(false);
  });
});

describe("PostgreSQL smoke requirements", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it("reads the connection and treats a blank one as not set", () => {
    vi.stubEnv("CODEGEN_POSTGRES_CONNECTION", " Host=127.0.0.1 ");
    expect(postgresConnection()).toBe("Host=127.0.0.1");
    vi.stubEnv("CODEGEN_POSTGRES_CONNECTION", "  ");
    expect(postgresConnection()).toBeUndefined();
    vi.stubEnv("CODEGEN_POSTGRES_CONNECTION", undefined);
    expect(postgresConnection()).toBeUndefined();
  });

  it("is required only for the exact value true", () => {
    vi.stubEnv("CODEGEN_REQUIRE_POSTGRES_SMOKE", "true");
    expect(postgresSmokeRequired()).toBe(true);
    vi.stubEnv("CODEGEN_REQUIRE_POSTGRES_SMOKE", "1");
    expect(postgresSmokeRequired()).toBe(false);
    vi.stubEnv("CODEGEN_REQUIRE_POSTGRES_SMOKE", undefined);
    expect(postgresSmokeRequired()).toBe(false);
  });

  it("names every requirement when it fails and when it skips", () => {
    expect(postgresUnavailableMessage("CODEGEN_POSTGRES_CONNECTION is not set", true)).toBe(
      ".NET PostgreSQL smoke requires the .NET SDK, NuGet feed access and a PostgreSQL server named by CODEGEN_POSTGRES_CONNECTION (CODEGEN_REQUIRE_POSTGRES_SMOKE=true), but CODEGEN_POSTGRES_CONNECTION is not set.",
    );
    expect(postgresUnavailableMessage("no SDK", false)).toBe(
      ".NET PostgreSQL smoke skipped: no SDK. Set CODEGEN_REQUIRE_POSTGRES_SMOKE=true to require the .NET SDK, NuGet feed access and a PostgreSQL server named by CODEGEN_POSTGRES_CONNECTION.",
    );
  });
});
