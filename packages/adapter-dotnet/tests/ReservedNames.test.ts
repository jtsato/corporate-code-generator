import { describe, expect, it } from "vitest";

import {
  GENERATED_TYPE_LOCATIONS,
  RECORD_MEMBER_NAMES,
  RESERVED_LAYOUT_SEGMENTS,
  WEB_API_REFERENCED_FRAMEWORK_TYPES,
} from "../src/naming/ReservedNames.js";
import { WEB_API_TYPE_NAMES } from "../src/naming/WebApiTypeNames.js";

describe("ReservedNames", () => {
  it("lists the namespace segments the generated layout owns", () => {
    expect(RESERVED_LAYOUT_SEGMENTS).toHaveLength(20);
    expect(RESERVED_LAYOUT_SEGMENTS).toEqual(expect.arrayContaining(["Core", "Commons", "Commands", "UseCases", "UnitTest"]));
  });

  it("lists the members every record declares or inherits", () => {
    expect(RECORD_MEMBER_NAMES).toHaveLength(9);
    expect(RECORD_MEMBER_NAMES).toEqual(expect.arrayContaining(["Equals", "ToString", "EqualityContract"]));
  });

  it("maps the generated types to the namespace that declares them", () => {
    expect([...GENERATED_TYPE_LOCATIONS]).toEqual([
      ["CoreException", "Core.Commons.Exceptions"],
      ["FieldViolation", "Core.Commons.Exceptions"],
      ["NotFoundException", "Core.Commons.Exceptions"],
      ["ValidationException", "Core.Commons.Exceptions"],
      ["ResponseStatus", "EntryPoint.WebApi.Commons.Models"],
      ["ResponseStatusField", "EntryPoint.WebApi.Commons.Models"],
      ["WebApiExceptionHandler", "EntryPoint.WebApi.Commons.Exceptions"],
      ["InvariantText", "EntryPoint.WebApi.Commons.Presenters"],
      ["DateTimeOffsetJsonConverter", "EntryPoint.WebApi.Commons.Presenters"],
      ["WebApiTestHost", "IntegrationTest.EntryPoint.WebApi.Commons"],
      ["SelfRegisteredExtensions", "UnitTest.Core"],
    ]);
  });

  it("lists the 27 framework types the web API code refers to, each with the namespace WebApiTypeNames derives", () => {
    expect(WEB_API_REFERENCED_FRAMEWORK_TYPES.size).toBe(27);
    for (const [name, namespace] of WEB_API_REFERENCED_FRAMEWORK_TYPES) {
      const declaring = WEB_API_TYPE_NAMES.get(name) ?? WEB_API_TYPE_NAMES.get(`${name}Attribute`);

      expect(declaring, name).toBeDefined();
      expect(declaring?.[0], name).toBe(namespace);
    }
  });

  it.each([
    ["Created", "Microsoft.AspNetCore.Http.HttpResults"],
    ["Ok", "Microsoft.AspNetCore.Http.HttpResults"],
    ["TypedResults", "Microsoft.AspNetCore.Http"],
    ["StatusCodes", "Microsoft.AspNetCore.Http"],
    ["JsonPropertyName", "System.Text.Json.Serialization"],
    ["ILogger", "Microsoft.Extensions.Logging"],
    ["WebApplication", "Microsoft.AspNetCore.Builder"],
  ])("resolves the framework type %s to %s", (name, namespace) => {
    expect(WEB_API_REFERENCED_FRAMEWORK_TYPES.get(name)).toBe(namespace);
  });
});
