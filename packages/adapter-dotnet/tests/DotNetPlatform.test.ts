import { describe, expect, it } from "vitest";

import {
  BOOTSTRAP_PACKAGE_REFERENCES,
  BOOTSTRAP_TEST_PACKAGE_REFERENCES,
  DOTNET_NUGET_SOURCE,
  DOTNET_PACKAGE_VERSIONS,
  DOTNET_TEST_RUNNER,
  DOTNET_WEB_SDK_IMPLICIT_USINGS,
  INTEGRATION_TEST_PACKAGE_REFERENCES,
  UNIT_TEST_PACKAGE_REFERENCES,
  WEB_API_FRAMEWORK_REFERENCES,
  WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES,
} from "../src/platform/DotNetPlatform.js";

describe("DotNetPlatform", () => {
  it("pins the Bootstrap and web API test packages, ordinally, with xunit.v3 last", () => {
    expect(DOTNET_PACKAGE_VERSIONS).toEqual([
      { id: "Microsoft.AspNetCore.Mvc.Testing", version: "10.0.16" },
      { id: "Microsoft.AspNetCore.OpenApi", version: "10.0.16" },
      { id: "Microsoft.AspNetCore.TestHost", version: "10.0.16" },
      { id: "Microsoft.EntityFrameworkCore", version: "10.0.16" },
      { id: "Microsoft.EntityFrameworkCore.Sqlite", version: "10.0.16" },
      { id: "Npgsql.EntityFrameworkCore.PostgreSQL", version: "10.0.0" },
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

describe("DotNetPlatform Bootstrap", () => {
  it("references the OpenAPI package from Bootstrap and the Mvc.Testing and xunit.v3 packages from its tests, all pinned", () => {
    const catalog = DOTNET_PACKAGE_VERSIONS.map((entry) => entry.id);

    expect(BOOTSTRAP_PACKAGE_REFERENCES).toEqual(["Microsoft.AspNetCore.OpenApi"]);
    expect(BOOTSTRAP_TEST_PACKAGE_REFERENCES).toEqual(["Microsoft.AspNetCore.Mvc.Testing", "xunit.v3"]);
    for (const reference of [...BOOTSTRAP_PACKAGE_REFERENCES, ...BOOTSTRAP_TEST_PACKAGE_REFERENCES]) {
      expect(catalog).toContain(reference);
    }
  });

  it("keeps the catalog in ordinal order", () => {
    const ids = DOTNET_PACKAGE_VERSIONS.map((entry) => entry.id);

    expect(ids).toEqual([...ids].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)));
  });

  it("lists the nine namespaces the Web SDK imports into Bootstrap, in ordinal order", () => {
    expect(DOTNET_WEB_SDK_IMPLICIT_USINGS).toEqual([
      "Microsoft.AspNetCore.Builder",
      "Microsoft.AspNetCore.Hosting",
      "Microsoft.AspNetCore.Http",
      "Microsoft.AspNetCore.Routing",
      "Microsoft.Extensions.Configuration",
      "Microsoft.Extensions.DependencyInjection",
      "Microsoft.Extensions.Hosting",
      "Microsoft.Extensions.Logging",
      "System.Net.Http.Json",
    ]);
  });
});
