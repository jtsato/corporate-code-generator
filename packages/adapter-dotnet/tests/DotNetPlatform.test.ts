import { describe, expect, it } from "vitest";

import {
  DOTNET_NUGET_SOURCE,
  DOTNET_PACKAGE_VERSIONS,
  DOTNET_TEST_RUNNER,
  INTEGRATION_TEST_PACKAGE_REFERENCES,
  UNIT_TEST_PACKAGE_REFERENCES,
  WEB_API_FRAMEWORK_REFERENCES,
  WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES,
} from "../src/platform/DotNetPlatform.js";

describe("DotNetPlatform", () => {
  it("pins the web API test host before xunit.v3 as the only catalog packages", () => {
    expect(DOTNET_PACKAGE_VERSIONS).toEqual([
      { id: "Microsoft.AspNetCore.TestHost", version: "10.0.16" },
      { id: "xunit.v3", version: "4.0.4" },
    ]);
  });

  it("references from the unit-test project only packages the catalog pins", () => {
    const catalog = DOTNET_PACKAGE_VERSIONS.map((entry) => entry.id);

    expect(UNIT_TEST_PACKAGE_REFERENCES).toEqual(["xunit.v3"]);
    for (const reference of UNIT_TEST_PACKAGE_REFERENCES) {
      expect(catalog).toContain(reference);
    }
  });

  it("references from the integration-test project only packages the catalog pins", () => {
    const catalog = DOTNET_PACKAGE_VERSIONS.map((entry) => entry.id);

    expect(INTEGRATION_TEST_PACKAGE_REFERENCES).toEqual(["xunit.v3"]);
    for (const reference of INTEGRATION_TEST_PACKAGE_REFERENCES) {
      expect(catalog).toContain(reference);
    }
  });

  it("references the shared ASP.NET Core framework from the web API and only pinned packages from its test project", () => {
    const catalog = DOTNET_PACKAGE_VERSIONS.map((entry) => entry.id);

    expect(WEB_API_FRAMEWORK_REFERENCES).toEqual(["Microsoft.AspNetCore.App"]);
    expect(WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES).toEqual(["Microsoft.AspNetCore.TestHost", "xunit.v3"]);
    for (const reference of WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES) {
      expect(catalog).toContain(reference);
    }
  });

  it("runs tests on the Microsoft Testing Platform and restores from nuget.org alone", () => {
    expect(DOTNET_TEST_RUNNER).toBe("Microsoft.Testing.Platform");
    expect(DOTNET_NUGET_SOURCE).toEqual({ key: "nuget.org", url: "https://api.nuget.org/v3/index.json" });
  });
});
