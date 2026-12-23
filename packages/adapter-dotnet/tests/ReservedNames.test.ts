import { describe, expect, it } from "vitest";

import {
  BOOTSTRAP_REFERENCED_TYPE_LOCATIONS,
  GENERATED_TYPE_LOCATIONS,
  RECORD_MEMBER_NAMES,
  RESERVED_LAYOUT_SEGMENTS,
  RELATIONSHIP_IMPORTED_TYPE_LOCATIONS,
  RELATIONSHIP_REFERENCED_TYPE_LOCATIONS,
  WEB_API_REFERENCED_FRAMEWORK_TYPES,
} from "../src/naming/ReservedNames.js";
import { IMPLICIT_USING_TYPE_NAMES } from "../src/naming/ImplicitUsingTypeNames.js";
import { TEST_FRAMEWORK_TYPE_NAMES } from "../src/naming/TestFrameworkTypeNames.js";
import { WEB_API_TYPE_NAMES } from "../src/naming/WebApiTypeNames.js";

describe("ReservedNames", () => {
  it("lists the namespace segments the generated layout owns", () => {
    expect(RESERVED_LAYOUT_SEGMENTS).toHaveLength(21);
    expect(RESERVED_LAYOUT_SEGMENTS).toEqual(expect.arrayContaining(["Core", "Commons", "Commands", "UseCases", "UnitTest", "Localization"]));
  });

  it("lists the members every record declares or inherits", () => {
    expect(RECORD_MEMBER_NAMES).toHaveLength(9);
    expect(RECORD_MEMBER_NAMES).toEqual(expect.arrayContaining(["Equals", "ToString", "EqualityContract"]));
  });

  it("maps the generated types to the namespace that declares them", () => {
    expect([...GENERATED_TYPE_LOCATIONS]).toEqual([
      ["ConflictException", "Core.Commons.Exceptions"],
      ["CoreException", "Core.Commons.Exceptions"],
      ["FieldViolation", "Core.Commons.Exceptions"],
      ["NotFoundException", "Core.Commons.Exceptions"],
      ["ValidationException", "Core.Commons.Exceptions"],
      ["PageRequest", "Core.Commons.Paging"],
      ["PageResult", "Core.Commons.Paging"],
      ["SortDirection", "Core.Commons.Paging"],
      ["SortOrder", "Core.Commons.Paging"],
      ["FilterOperator", "Core.Commons.Filters"],
      ["FilterCondition", "Core.Commons.Filters"],
      ["FilterExpression", "Core.Commons.Filters"],
      ["InMemoryFilter", "Infra.Persistence.Commons.Filters"],
      ["InMemorySort", "Infra.Persistence.Commons.Sorting"],
      ["ResponseStatus", "EntryPoint.WebApi.Commons.Models"],
      ["ResponseStatusField", "EntryPoint.WebApi.Commons.Models"],
      ["WebApiExceptionHandler", "EntryPoint.WebApi.Commons.Exceptions"],
      ["InvariantText", "EntryPoint.WebApi.Commons.Presenters"],
      ["DateTimeOffsetJsonConverter", "EntryPoint.WebApi.Commons.Presenters"],
      ["FilterValueKind", "EntryPoint.WebApi.Commons.Presenters"],
      ["FilterFieldDefinition", "EntryPoint.WebApi.Commons.Presenters"],
      ["FilterParser", "EntryPoint.WebApi.Commons.Presenters"],
      ["SortParser", "EntryPoint.WebApi.Commons.Presenters"],
      ["LocaleNegotiation", "EntryPoint.WebApi.Commons.Localization"],
      ["MessageCatalog", "EntryPoint.WebApi.Commons.Localization"],
      ["WebApiTestHost", "IntegrationTest.EntryPoint.WebApi.Commons"],
      ["SelfRegisteredExtensions", "UnitTest.Core"],
    ]);
  });

  it("declares no shared generated name that the implicit usings, the test framework or the web API packages already declare", () => {
    const shared = [
      "PageRequest",
      "PageResult",
      "FilterExpression",
      "FilterCondition",
      "FilterOperator",
      "FilterFieldDefinition",
      "FilterValueKind",
      "FilterParser",
      "SortDirection",
      "SortOrder",
      "SortParser",
      "InMemorySort",
      "LocaleNegotiation",
      "MessageCatalog",
      "InMemoryFilter",
      "Slot",
    ];

    for (const name of shared) {
      expect(IMPLICIT_USING_TYPE_NAMES.has(name), name).toBe(false);
      expect(TEST_FRAMEWORK_TYPE_NAMES.has(name), name).toBe(false);
      expect(WEB_API_TYPE_NAMES.has(name), name).toBe(false);
    }
  });

  it("lists the 31 framework types the web API code refers to, each with the namespace WebApiTypeNames derives", () => {
    expect(WEB_API_REFERENCED_FRAMEWORK_TYPES.size).toBe(31);
    for (const [name, namespace] of WEB_API_REFERENCED_FRAMEWORK_TYPES) {
      const declaring = WEB_API_TYPE_NAMES.get(name) ?? WEB_API_TYPE_NAMES.get(`${name}Attribute`);

      expect(declaring, name).toBeDefined();
      expect(declaring?.[0], name).toBe(namespace);
    }
  });

  it.each([
    ["Created", "Microsoft.AspNetCore.Http.HttpResults"],
    ["Ok", "Microsoft.AspNetCore.Http.HttpResults"],
    ["NoContent", "Microsoft.AspNetCore.Http.HttpResults"],
    ["JsonIgnore", "System.Text.Json.Serialization"],
    ["TypedResults", "Microsoft.AspNetCore.Http"],
    ["StatusCodes", "Microsoft.AspNetCore.Http"],
    ["JsonPropertyName", "System.Text.Json.Serialization"],
    ["ILogger", "Microsoft.Extensions.Logging"],
    ["WebApplication", "Microsoft.AspNetCore.Builder"],
  ])("resolves the framework type %s to %s", (name, namespace) => {
    expect(WEB_API_REFERENCED_FRAMEWORK_TYPES.get(name)).toBe(namespace);
  });
});

describe("ReservedNames Bootstrap", () => {
  it("maps the one Bootstrap type generated code refers to by its simple name, apart from the entity-colliding generated types", () => {
    expect([...BOOTSTRAP_REFERENCED_TYPE_LOCATIONS]).toEqual([["Program", "Bootstrap"]]);
    expect(GENERATED_TYPE_LOCATIONS.has("Program")).toBe(false);
  });

  it.each([
    ["IApplicationBuilder", "Microsoft.AspNetCore.Builder"],
    ["JsonDocument", "System.Text.Json"],
  ])("resolves the framework type %s to %s", (name, namespace) => {
    expect(WEB_API_REFERENCED_FRAMEWORK_TYPES.get(name)).toBe(namespace);
  });
});

describe("ReservedNames of relationships", () => {
  it("maps the generated types a relationship imports next to the record of an entity", () => {
    expect([...RELATIONSHIP_IMPORTED_TYPE_LOCATIONS]).toEqual([
      ["PersistenceTransaction", "Infra.Persistence.Commons.Transactions"],
      ["ApplicationDbContext", "Infra.Persistence.Database"],
      ["PostgreSqlTestDatabase", "IntegrationTest.Infra.Persistence.Commons"],
    ]);
  });

  it("maps the types only the code and tests of a relationship refer to", () => {
    expect([...RELATIONSHIP_REFERENCED_TYPE_LOCATIONS]).toEqual([
      ["PersistenceTransaction", "Infra.Persistence.Commons.Transactions"],
      ["PostgreSqlTestDatabase", "IntegrationTest.Infra.Persistence.Commons"],
      ["ActivatorUtilities", "Microsoft.Extensions.DependencyInjection"],
      ["CoreEventId", "Microsoft.EntityFrameworkCore.Diagnostics"],
      ["DeleteBehavior", "Microsoft.EntityFrameworkCore"],
      ["IDatabaseProvider", "Microsoft.EntityFrameworkCore.Storage"],
      ["IDbContextOptions", "Microsoft.EntityFrameworkCore.Infrastructure"],
      ["IsolationLevel", "System.Data"],
      ["NpgsqlCommand", "Npgsql"],
      ["NpgsqlConnection", "Npgsql"],
      ["NpgsqlConnectionStringBuilder", "Npgsql"],
    ]);
  });

  it("repeats no name that is rejected in every model, so one segment is reported once", () => {
    const always = [GENERATED_TYPE_LOCATIONS, BOOTSTRAP_REFERENCED_TYPE_LOCATIONS, WEB_API_REFERENCED_FRAMEWORK_TYPES, IMPLICIT_USING_TYPE_NAMES, TEST_FRAMEWORK_TYPE_NAMES];

    expect([...RELATIONSHIP_REFERENCED_TYPE_LOCATIONS.keys()].filter((name) => always.some((names) => names.has(name)))).toEqual([]);
  });
});
