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
 * Central Package Management catalog. Milestone 8.1 generates Core only, and
 * Core references the base class library alone, so the catalog is empty.
 */
export const DOTNET_PACKAGE_VERSIONS: readonly DotNetPackageVersion[] = [];
