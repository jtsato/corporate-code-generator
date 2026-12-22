import { describe, expect, it } from "vitest";

import type { GenerationRequest } from "@corporate-code-generator/core";

import { DotNetCleanArchitectureInfraPersistenceArtifactProducer } from "../src/generation/DotNetCleanArchitectureInfraPersistenceArtifactProducer.js";

const id = { name: "id", type: "uuid", required: true, identifier: true };

function invocations() {
  return new DotNetCleanArchitectureInfraPersistenceArtifactProducer().produce({
    application: {
      schemaVersion: "1.0",
      name: "shop-service",
      namespace: "io.github.jtsato.shopservice",
      entities: [
        { name: "Wallet", attributes: [id, { name: "balance", type: "decimal", required: true, identifier: false }] },
        {
          name: "OrderItem",
          attributes: [
            id,
            { name: "code", type: "string", required: true, identifier: false },
            { name: "quantity", type: "int32", required: true, identifier: false },
          ],
          uniqueGroups: [["code", "quantity"]],
        },
      ],
    },
    profile: {
      id: "dotnet-clean-architecture",
      version: "0.1.0",
      technology: { language: "csharp", languageVersion: "14", framework: "aspnetcore" },
    },
    modules: [{ id: "infra-persistence", requires: [] }],
    options: new Map([["persistence", "efcore"]]),
  } as unknown as GenerationRequest);
}

describe("EF Core persistence invocations", () => {
  it("maps every entity of the DbContext from its own attributes", () => {
    const context = invocations().find((invocation) => invocation.templateId === "infra-persistence-efcore-db-context");

    expect(context!.model).toMatchObject({
      entities: [
        {
          tableName: "wallets",
          properties: [
            { name: "Id", primitiveType: "uuid" },
            { name: "Balance", primitiveType: "decimal" },
          ],
          uniqueGroups: [],
        },
        {
          tableName: "order_items",
          properties: [
            { name: "Id", primitiveType: "uuid" },
            { name: "Code", primitiveType: "string" },
            { name: "Quantity", primitiveType: "int32" },
          ],
          uniqueGroups: [["Code", "Quantity"]],
        },
      ],
    });
  });

  it("hands the DbContext only to the repository of each entity", () => {
    const perEntity = invocations().filter((invocation) => invocation.outputVariables.featureName !== undefined);
    const withContext = perEntity
      .filter((invocation) => "efCoreDbContextType" in (invocation.model as object))
      .map((invocation) => invocation.templateId);

    expect(withContext).toEqual(["infra-persistence-efcore-repository", "infra-persistence-efcore-repository"]);
  });
});
