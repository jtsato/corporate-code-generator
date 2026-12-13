import { describe, expect, it } from "vitest";

import type {
  GenerationArtifactProducer,
  GenerationRequest,
} from "@corporate-code-generator/core";

import { NestJsMultimoduleArtifactProducer, NestJsMultimoduleBuildArtifactProducer } from "../src/generation/NestJsMultimoduleArtifactProducer.js";
import { packageRootsFor, workspacePackagesFor } from "../src/generation/NestJsMultimoduleLayout.js";

function requestWith(persistence: string): GenerationRequest {
  return {
    application: {
      schemaVersion: "1.0",
      name: "wallet-service",
      entities: [
        {
          name: "Wallet",
          audited: false,
          attributes: [
            { name: "id", type: "uuid", required: true, identifier: true },
          ],
        },
      ],
    },
    options: new Map([["persistence", persistence]]),
  } as GenerationRequest;
}

function delegate(moduleId: string): GenerationArtifactProducer {
  return {
    profileId: "nestjs-clean-architecture",
    moduleId,
    produce: () => [{ templateId: "source", model: { kept: true }, outputVariables: { a: "b" } }],
  } as GenerationArtifactProducer;
}

describe("NestJsMultimoduleLayout", () => {
  it("derives package roots from the application name", () => {
    expect(packageRootsFor("wallet-service")).toEqual({
      corePackage: "@wallet-service/core",
      infraPackage: "@wallet-service/infra-persistence",
      webApiPackage: "@wallet-service/web-api",
    });
  });

  it("declares ORM dependencies only for typeorm", () => {
    const names = (persistence: "memory" | "typeorm") =>
      workspacePackagesFor("app", persistence).flatMap((pkg) => pkg.dependencies.map((d) => d.name));

    expect(names("memory")).not.toContain("typeorm");
    expect(names("memory")).not.toContain("pg");
    expect(names("typeorm")).toEqual(expect.arrayContaining(["typeorm", "@nestjs/typeorm", "pg", "sql.js"]));
  });

  it("keeps the core free of runtime dependencies", () => {
    const core = workspacePackagesFor("app", "typeorm").find((pkg) => pkg.name === "core");

    expect(core).toEqual({ name: "core", dependencies: [], references: [] });
  });
});

describe("NestJsMultimoduleArtifactProducer", () => {
  it("exposes the delegate module id and the multimodule profile id", () => {
    const producer = new NestJsMultimoduleArtifactProducer(delegate("core"));

    expect(producer.moduleId).toBe("core");
    expect(producer.profileId).toBe("nestjs-clean-architecture-multimodule");
  });

  it("only adds package roots when no package templates are owned", () => {
    const invocations = new NestJsMultimoduleArtifactProducer(delegate("core")).produce(requestWith("memory"));

    expect(invocations).toEqual([
      {
        templateId: "source",
        model: { kept: true, ...packageRootsFor("wallet-service") },
        outputVariables: { a: "b" },
      },
    ]);
  });

  it("places the owned package scaffolding ahead of the delegated sources", () => {
    const invocations = new NestJsMultimoduleArtifactProducer(
      delegate("web-api"),
      ["web-api-package-json", "web-api-tsconfig-json"],
    ).produce(requestWith("memory"));

    expect(invocations.map((invocation) => invocation.templateId)).toEqual([
      "web-api-package-json",
      "web-api-tsconfig-json",
      "source",
    ]);
    expect(invocations[0]?.model).toMatchObject({
      packageName: "web-api",
      packageReferences: ["core"],
      webApiPackage: "@wallet-service/web-api",
    });
  });

  it("fails when the module owns no declared workspace package", () => {
    const producer = new NestJsMultimoduleArtifactProducer(delegate("unknown"), ["x"]);

    expect(() => producer.produce(requestWith("memory")))
      .toThrow("No workspace package is declared for module 'unknown'.");
  });
});

describe("NestJsMultimoduleBuildArtifactProducer", () => {
  it("adds packaging coordinates only to packaging templates", () => {
    const invocations = new NestJsMultimoduleBuildArtifactProducer().produce(requestWith("typeorm"));
    const byId = new Map(invocations.map((invocation) => [invocation.templateId, invocation.model]));

    expect(byId.get("build-dockerfile")).toMatchObject({ containerPort: 3000, nodeVersion: "22", persistence: "typeorm" });
    expect(byId.get("package-json")).not.toHaveProperty("containerPort");
    expect(byId.get("package-json")).toMatchObject({
      packages: [{ name: "core" }, { name: "infra-persistence" }, { name: "web-api" }, { name: "bootstrap" }],
    });
  });
});
