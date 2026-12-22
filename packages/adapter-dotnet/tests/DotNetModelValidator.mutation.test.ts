import { describe, expect, it } from "vitest";

import type { ApplicationModel } from "@corporate-code-generator/core";

import { DotNetModelValidationError } from "../src/validation/DotNetModelValidationError.js";
import { DotNetModelValidator, IMPORTED_NAMESPACE_GROUPS } from "../src/validation/DotNetModelValidator.js";

type Entity = ApplicationModel["entities"][number];

const identifier = { name: "id", type: "uuid", required: true, identifier: true } as const;

function entity(name: string, plural?: string): Entity {
  return { name, attributes: [identifier], ...(plural === undefined ? {} : { plural }) };
}

function issuesOf(
  entities: readonly Entity[],
  schemaVersion: "1.0" | "1.1" = "1.0",
  validator = new DotNetModelValidator(),
): readonly { readonly code: string; readonly path?: string; readonly message: string }[] {
  try {
    validator.validate({ schemaVersion, name: "wallet-service", namespace: "io.github.jtsato.walletservice", entities });
    return [];
  } catch (error) {
    if (error instanceof DotNetModelValidationError) return error.issues;
    throw error;
  }
}

const codesOf = (entities: readonly Entity[]): readonly string[] => issuesOf(entities).map((issue) => issue.code);

const tableIssue = (table: string) => ({
  code: "DOTNET021",
  path: "entities[0].plural",
  message: `Derived table '${table}' is reserved or exceeds 63 characters.`,
});

describe("DotNetModelValidator plurals", () => {
  it("reports an invalid plural as the only issue of the entity", () => {
    expect(issuesOf([entity("Person", "peo ple")])).toEqual([{
      code: "DOTNET021",
      path: "entities[0].plural",
      message: "Invalid plural 'peo ple' for C# generation.",
    }]);
  });

  it("does not look for name ambiguities when the plural is invalid", () => {
    expect(codesOf([entity("Task", "ta sks")])).toEqual(["DOTNET021"]);
  });

  it("looks for name ambiguities when the plural is valid", () => {
    expect(codesOf([entity("Task", "Jobs")])).toEqual(["DOTNET007"]);
  });

  it("does not report an entity whose plural is its own name as colliding with itself", () => {
    expect(issuesOf([entity("Series", "Series")])).toEqual([]);
  });

  it("reports the feature namespace of another entity that is named like the type", () => {
    expect(codesOf([entity("Note", "Ledger"), entity("Ledger")])).toEqual(["DOTNET003"]);
  });

  it("ignores the feature name of another entity whose plural is invalid", () => {
    expect(codesOf([entity("Note", "led ger"), entity("LedGer")])).toEqual(["DOTNET021"]);
  });
});

describe("DotNetModelValidator derived names", () => {
  it("points at the name when a name without a plural derives the rejected table", () => {
    expect(issuesOf([entity("A".repeat(63))])).toContainEqual(expect.objectContaining({
      code: "DOTNET021",
      path: "entities[0].name",
    }));
  });

  it("accepts a table of 63 characters and rejects one of 64", () => {
    expect(issuesOf([entity("Person", "A".repeat(63))])).toEqual([]);
    expect(issuesOf([entity("Person", "A".repeat(64))])).toEqual([tableIssue("a".repeat(64))]);
  });

  it("counts the underscore of a word boundary in the table length", () => {
    const plural = `A${"a".repeat(30)}B${"b".repeat(31)}`;

    expect(issuesOf([entity("Person", plural)])).toEqual([tableIssue(`${"a".repeat(31)}_${"b".repeat(32)}`)]);
  });

  it("rejects a PostgreSQL reserved table only from schema 1.1", () => {
    expect(issuesOf([entity("Person", "Order")], "1.0")).toEqual([]);
    expect(issuesOf([entity("Person", "Order")], "1.1")).toEqual([tableIssue("order")]);
  });

  it("explains a DbSet that conflicts with a DbContext member", () => {
    expect(issuesOf([entity("Person", "Set")])).toContainEqual({
      code: "DOTNET021",
      path: "entities[0].plural",
      message: "DbSet 'Set' conflicts with a generated or inherited DbContext member used by generated code.",
    });
  });

  it("names every derived name two entities share", () => {
    expect(issuesOf([entity("Person", "Folk"), entity("Human", "Folk")]).map((issue) => issue.message)).toEqual([
      "Derived feature 'folk' conflicts with entity 'Person'.",
      "Derived route 'folk' conflicts with entity 'Person'.",
      "Derived table 'folk' conflicts with entity 'Person'.",
    ]);
  });
});

describe("DotNetModelValidator imported namespaces", () => {
  it.each([
    "Microsoft.AspNetCore.Builder",
    "Microsoft.AspNetCore.Http.HttpResults",
    "Microsoft.AspNetCore.Routing",
  ])("rejects a generated type the web API endpoints would also find in %s", (namespace) => {
    const validator = new DotNetModelValidator(IMPORTED_NAMESPACE_GROUPS, new Map([["WalletResponse", [namespace]]]));

    expect(issuesOf([entity("Wallet")], "1.0", validator)).toContainEqual(expect.objectContaining({
      code: "DOTNET020",
      message: expect.stringContaining(`web API endpoints refer to by its simple name while importing '${namespace}'`),
    }));
  });
});
