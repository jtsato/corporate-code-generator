import { describe, expect, it } from "vitest";

import type { ApplicationModel } from "@corporate-code-generator/core";

import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

const id = { name: "id", type: "uuid", required: true, identifier: true } as const;

function transform(entities: ApplicationModel["entities"], persistence: "memory" | "efcore" = "memory") {
  return new DotNetApplicationTransformer().transform({
    schemaVersion: "1.0",
    name: "wallet-service",
    namespace: "io.github.jtsato.walletservice",
    entities,
  }, persistence);
}

describe("DotNetApplicationTransformer selections", () => {
  it("reports audited entities when only one of them is audited", () => {
    const model = transform([
      { name: "Wallet", audited: true, attributes: [id] },
      { name: "Account", attributes: [id] },
    ]);

    expect(model.bootstrap.hasAuditedEntities).toBe(true);
  });

  it("names the EF Core DbContext in the bootstrap only for EF Core", () => {
    const entities = [{ name: "Wallet", attributes: [id] }];

    expect(transform(entities).bootstrap).not.toHaveProperty("efCoreDbContextType");
    expect(transform(entities).bootstrap).not.toHaveProperty("efCoreDbContextNamespace");
    expect(transform(entities, "efcore").bootstrap).toHaveProperty("efCoreDbContextType", "ApplicationDbContext");
  });

  it("names the rejected patch of an entity that has nothing but its identifier", () => {
    const [entity] = transform([{ name: "Wallet", attributes: [id] }]).entities;

    expect(entity!.patchMissingIdentifierTest.methodName).toBe("RejectsAMissingId");
  });
});
