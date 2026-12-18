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
 * `latestFeature` accepts a newer feature band when the generated Docker image
 * carries the current published SDK band, while still keeping the .NET 10 SDK
 * family selected by the generated global.json.
 */
export const DOTNET_SDK_ROLL_FORWARD = "latestFeature";

export const DOTNET_SDK_ALLOW_PRERELEASE = false;

export const DOTNET_TARGET_FRAMEWORK = "net10.0";

export const DOTNET_GITHUB_ACTIONS_CHECKOUT_REF =
  "actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6.1.0";
export const DOTNET_GITHUB_ACTIONS_SETUP_DOTNET_REF =
  "actions/setup-dotnet@0f4a354dd5547a28c70b7853dbd95d5b67886e73 # v6.1.0";

export const DOTNET_NUGET_AUDIT_ENABLED = true;
export const DOTNET_NUGET_AUDIT_MODE = "all";
export const DOTNET_NUGET_AUDIT_LEVEL = "low";
export const DOTNET_NUGET_AUDIT_PIPELINE_PROPERTY = "AuditPipeline";
export const DOTNET_NUGET_AUDIT_WARNING_CODES = [
  "NU1900",
  "NU1901",
  "NU1902",
  "NU1903",
  "NU1904",
  "NU1905",
] as const;
export const DOTNET_NUGET_AUDIT_ERROR_CODES = ["NU1900", "NU1903", "NU1904", "NU1905"] as const;

// Microsoft publishes .NET SDK container images by major/minor version, not by
// the SDK feature-band version used by global.json (for example, 10.0.115).
// global.json still sets the minimum SDK family selected inside the image via
// latestFeature.
export const DOTNET_CONTAINER_BUILDER_IMAGE = "mcr.microsoft.com/dotnet/sdk:10.0-alpine";
export const DOTNET_CONTAINER_RUNTIME_IMAGE = "mcr.microsoft.com/dotnet/aspnet:10.0-alpine";
export const DOTNET_CONTAINER_PORT = 8080;
export const DOTNET_CONTAINER_USER_NAME = "codegen";
export const DOTNET_CONTAINER_USER_ID = 10001;
export const DOTNET_CONTAINER_GROUP_NAME = "codegen";
export const DOTNET_CONTAINER_GROUP_ID = 10001;
export const DOTNET_CONTAINER_HEALTHCHECK_INTERVAL = "30s";
export const DOTNET_CONTAINER_HEALTHCHECK_TIMEOUT = "5s";
export const DOTNET_CONTAINER_HEALTHCHECK_START_PERIOD = "30s";
export const DOTNET_CONTAINER_HEALTHCHECK_RETRIES = 3;
export const DOTNET_CONTAINER_SERVICE_NAME = "app";
export const DOTNET_CONTAINER_RESTART_POLICY = "unless-stopped";
export const DOTNET_CONTAINER_DOCKERFILE = "Dockerfile";
export const DOTNET_CONTAINER_BUILD_WORKING_DIRECTORY = "/src";
export const DOTNET_CONTAINER_RUNTIME_WORKING_DIRECTORY = "/app";
export const DOTNET_CONTAINER_APPLICATION_SOURCE_DIRECTORY = "src/main";
export const DOTNET_CONTAINER_DOTNET_COMMAND = "dotnet";
export const DOTNET_CONTAINER_WGET_COMMAND = "wget --quiet --spider";
export const DOTNET_CONTAINER_PUBLISH_OUTPUT_PATH = "/app/publish";
export const DOTNET_CONTAINER_RUNTIME_PUBLISH_PATH = "/app";

export interface DotNetPackageVersion {
  readonly id: string;
  readonly version: string;
}

/**
 * Central Package Management catalog. Core and the web API reference only the
 * shared framework; only the test projects reference packages, and every version
 * lives here. xunit.v3 on the Microsoft Testing Platform brings its dependencies
 * transitively (ADR-103). Microsoft.AspNetCore.TestHost hosts the web API in
 * memory for the integration tests (ADR-105). Microsoft.AspNetCore.OpenApi
 * produces the OpenAPI document of Bootstrap and Microsoft.AspNetCore.Mvc.Testing
 * boots Bootstrap itself for IntegrationTest.Bootstrap (ADR-106).
 */
export const DOTNET_PACKAGE_VERSIONS: readonly DotNetPackageVersion[] = [
  { id: "Microsoft.AspNetCore.Mvc.Testing", version: "10.0.16" },
  { id: "Microsoft.AspNetCore.OpenApi", version: "10.0.16" },
  { id: "Microsoft.AspNetCore.TestHost", version: "10.0.16" },
  { id: "Microsoft.EntityFrameworkCore", version: "10.0.16" },
  { id: "Microsoft.EntityFrameworkCore.Sqlite", version: "10.0.16" },
  { id: "Npgsql.EntityFrameworkCore.PostgreSQL", version: "10.0.0" },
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

export const EFCORE_INFRA_PACKAGE_REFERENCES: readonly string[] = [
  "Microsoft.EntityFrameworkCore",
  "Npgsql.EntityFrameworkCore.PostgreSQL",
];

export const EFCORE_INTEGRATION_TEST_PACKAGE_REFERENCES: readonly string[] = [
  "Microsoft.EntityFrameworkCore.Sqlite",
  "xunit.v3",
];

/** Shared frameworks the EntryPoint.WebApi class library references; they carry no version. */
export const WEB_API_FRAMEWORK_REFERENCES: readonly string[] = ["Microsoft.AspNetCore.App"];

/** Package identifiers the web API integration-test project references; versions come from the catalog. */
export const WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES: readonly string[] = [
  "Microsoft.AspNetCore.TestHost",
  "xunit.v3",
];

/** Package identifiers the Bootstrap application project references; versions come from the catalog. */
export const BOOTSTRAP_PACKAGE_REFERENCES: readonly string[] = ["Microsoft.AspNetCore.OpenApi"];

/** Package identifiers the Bootstrap integration-test project references; versions come from the catalog. */
export const BOOTSTRAP_TEST_PACKAGE_REFERENCES: readonly string[] = [
  "Microsoft.AspNetCore.Mvc.Testing",
  "xunit.v3",
];

export const EFCORE_BOOTSTRAP_TEST_PACKAGE_REFERENCES: readonly string[] = [
  "Microsoft.AspNetCore.Mvc.Testing",
  "Microsoft.EntityFrameworkCore.Sqlite",
  "xunit.v3",
];

/**
 * Namespaces the Web SDK imports implicitly into the Bootstrap project, beyond
 * the ones every .NET SDK project imports (ADR-106 D4). Bootstrap imports no
 * framework namespace itself, so these are the framework names its generated
 * files can see; they are measured from the Bootstrap project's generated
 * `GlobalUsings.g.cs`.
 */
export const DOTNET_WEB_SDK_IMPLICIT_USINGS: readonly string[] = [
  "Microsoft.AspNetCore.Builder",
  "Microsoft.AspNetCore.Hosting",
  "Microsoft.AspNetCore.Http",
  "Microsoft.AspNetCore.Routing",
  "Microsoft.Extensions.Configuration",
  "Microsoft.Extensions.DependencyInjection",
  "Microsoft.Extensions.Hosting",
  "Microsoft.Extensions.Logging",
  "System.Net.Http.Json",
];
