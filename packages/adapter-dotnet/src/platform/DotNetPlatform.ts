/**
 * Values that belong to the .NET technology rather than to the profile or the
 * model. Generated build files restate them, so they are declared once here.
 *
 * `DOTNET_SDK_VERSION` is also what the repository's own CI installs: the
 * workflow reads the generated golden `global.json`, and the golden integration
 * test asserts that golden equals this adapter's output (ADR-102).
 */
export const DOTNET_SDK_VERSION = "10.0.115";

/**
 * `latestPatch` accepts a newer patch of the pinned feature band, which a CI
 * runner may have preinstalled; only `disable` would guarantee the exact SDK.
 */
export const DOTNET_SDK_ROLL_FORWARD = "latestPatch";

export const DOTNET_SDK_ALLOW_PRERELEASE = false;

export const DOTNET_TARGET_FRAMEWORK = "net10.0";

export interface DotNetPackageVersion {
  readonly id: string;
  readonly version: string;
}

/**
 * Central Package Management catalog. Core and the web API reference only the
 * shared framework; only the test projects reference packages, and every version
 * lives here. xunit.v3 on the Microsoft Testing Platform brings its dependencies
 * transitively (ADR-103). Microsoft.AspNetCore.TestHost hosts the web API in
 * memory for the integration tests (ADR-105).
 */
export const DOTNET_PACKAGE_VERSIONS: readonly DotNetPackageVersion[] = [
  { id: "Microsoft.AspNetCore.TestHost", version: "10.0.16" },
  { id: "xunit.v3", version: "4.0.4" },
];

/**
 * The runner `dotnet test` uses, declared in the `test` section of the generated
 * `global.json`. Without it the .NET 10 SDK fails to run xunit.v3 test projects.
 */
export const DOTNET_TEST_RUNNER = "Microsoft.Testing.Platform";

export interface DotNetNuGetSource {
  readonly key: string;
  readonly url: string;
}

/**
 * The only package source of a generated solution: the generated `nuget.config`
 * clears every inherited source, so restore depends on declared inputs alone.
 */
export const DOTNET_NUGET_SOURCE: DotNetNuGetSource = {
  key: "nuget.org",
  url: "https://api.nuget.org/v3/index.json",
};

/** Package identifiers the unit-test projects reference; versions come from the catalog. */
export const UNIT_TEST_PACKAGE_REFERENCES: readonly string[] = ["xunit.v3"];

/** Package identifiers the integration-test projects reference; versions come from the catalog. */
export const INTEGRATION_TEST_PACKAGE_REFERENCES: readonly string[] = ["xunit.v3"];

/** Shared frameworks the EntryPoint.WebApi class library references; they carry no version. */
export const WEB_API_FRAMEWORK_REFERENCES: readonly string[] = ["Microsoft.AspNetCore.App"];

/** Package identifiers the web API integration-test project references; versions come from the catalog. */
export const WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES: readonly string[] = [
  "Microsoft.AspNetCore.TestHost",
  "xunit.v3",
];
