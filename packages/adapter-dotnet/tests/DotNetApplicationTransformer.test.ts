import { describe, expect, it } from "vitest";

import type { ApplicationModel, Attribute, PrimitiveType } from "@corporate-code-generator/core";

import { DotNetModelValidationError } from "../src/validation/DotNetModelValidationError.js";
import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

const identifier: Attribute = { name: "id", type: "uuid", required: true, identifier: true };

function applicationWith(...attributes: Attribute[]): ApplicationModel {
  return {
    schemaVersion: "1.0",
    name: "wallet-service",
    namespace: "io.github.jtsato.walletservice",
    entities: [{ name: "Wallet", attributes: [identifier, ...attributes] }],
  };
}

describe("DotNetApplicationTransformer", () => {
  it("derives the root namespace, names and namespace of an entity", () => {
    const model = new DotNetApplicationTransformer().transform(applicationWith());

    expect(model.rootNamespace).toBe("Io.Github.Jtsato.Walletservice");
    expect(model.entities[0]).toMatchObject({
      name: "Wallet",
      typeName: "Wallet",
      featureName: "Wallets",
      namespace: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models",
    });
  });

  it.each<[PrimitiveType, string]>([
    ["string", "string"],
    ["boolean", "bool"],
    ["int32", "int"],
    ["int64", "long"],
    ["decimal", "decimal"],
    ["uuid", "Guid"],
    ["date", "DateOnly"],
    ["datetime", "DateTimeOffset"],
  ])("renders a required %s as a required %s and an optional one as nullable", (type, csharp) => {
    const model = new DotNetApplicationTransformer().transform(applicationWith(
      { name: "mandatory", type, required: true, identifier: false },
      { name: "optional", type, required: false, identifier: false },
    ));

    expect(model.entities[0]?.properties.slice(1)).toEqual([
      { name: "Mandatory", type: csharp, required: true, modifiers: "public required" },
      { name: "Optional", type: `${csharp}?`, required: false, modifiers: "public" },
    ]);
  });

  it("keeps the identifier required and non-nullable whatever its own flag says", () => {
    const application: ApplicationModel = {
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "wallets",
      entities: [{
        name: "Wallet",
        attributes: [{ name: "id", type: "int64", required: false, identifier: true }],
      }],
    };

    expect(new DotNetApplicationTransformer().transform(application).entities[0]?.properties).toEqual([
      { name: "Id", type: "long", required: true, modifiers: "public required" },
    ]);
  });

  it("preserves the order of entities and attributes", () => {
    const application: ApplicationModel = {
      ...applicationWith(),
      entities: [
        { name: "Wallet", attributes: [
          { name: "zeta", type: "string", required: true, identifier: false },
          identifier,
          { name: "alpha", type: "string", required: true, identifier: false },
        ] },
        { name: "Account", attributes: [identifier] },
      ],
    };
    const model = new DotNetApplicationTransformer().transform(application);

    expect(model.entities.map((entity) => entity.typeName)).toEqual(["Wallet", "Account"]);
    expect(model.entities[0]?.properties.map((property) => property.name)).toEqual(["Zeta", "Id", "Alpha"]);
  });

  it("validates before transforming", () => {
    const { namespace: _namespace, ...withoutNamespace } = applicationWith();

    expect(() => new DotNetApplicationTransformer().transform(withoutNamespace)).toThrow(
      DotNetModelValidationError,
    );
  });
});
