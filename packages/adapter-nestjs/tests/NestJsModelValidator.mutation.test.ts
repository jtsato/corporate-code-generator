import { describe, expect, it } from "vitest";

import type { ApplicationModel, Entity } from "@corporate-code-generator/core";

import { NestJsModelValidationError, NestJsModelValidator } from "../src/index.js";

function issuesOf(...entities: readonly Pick<Entity, "name" | "plural">[]): readonly unknown[] {
  const model: ApplicationModel = {
    schemaVersion: "1.0",
    name: "example",
    entities: entities.map((entity) => ({ ...entity, attributes: [] })),
  };

  try {
    new NestJsModelValidator().validate(model);
  } catch (error) {
    expect(error).toBeInstanceOf(NestJsModelValidationError);

    return (error as NestJsModelValidationError).issues;
  }

  return [];
}

/** A table name of the two words joined by '_', derived from a two-word plural. */
function words(first: number, second: number): { plural: string; table: string } {
  const table = `${"a".repeat(first)}_${"b".repeat(second)}`;

  return { plural: table, table };
}

describe("NestJsModelValidator derived names", () => {
  it("accepts a derived table of exactly 63 characters", () => {
    expect(issuesOf({ name: "Wallet", plural: words(31, 31).plural })).toEqual([]);
  });

  it("rejects a derived table of 64 characters, counting the word separator", () => {
    const { plural, table } = words(31, 32);

    expect(issuesOf({ name: "Wallet", plural })).toEqual([{
      code: "NESTJS004",
      message: `Derived table '${table}' is reserved or exceeds 63 characters.`,
      path: "entities[0].plural",
    }]);
  });

  it("points at the entity name when no plural is declared", () => {
    const name = "a".repeat(63);

    expect(issuesOf({ name })).toEqual([{
      code: "NESTJS004",
      message: `Derived table '${name}s' is reserved or exceeds 63 characters.`,
      path: "entities[0].name",
    }]);
  });

  it("reports a plural that cannot be turned into a name", () => {
    expect(issuesOf({ name: "Wallet", plural: "!!" })).toEqual([{
      code: "NESTJS004",
      message: "Invalid plural for entity 'Wallet'.",
      path: "entities[0].plural",
    }]);
  });

  it("names the scope, the value and the first entity of each collision", () => {
    expect(issuesOf({ name: "Person", plural: "people" }, { name: "Member", plural: "people" })).toEqual(
      ["route", "table", "type"].map((scope) => ({
        code: "NESTJS005",
        message: `Derived ${scope} 'people' conflicts with entity 'Person'.`,
        path: "entities[1].plural",
      })),
    );
  });
});
