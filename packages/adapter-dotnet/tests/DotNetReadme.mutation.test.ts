import type { Attribute } from "@corporate-code-generator/core";
import { describe, expect, it } from "vitest";

import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

const container = {
  imageReference: "wallet-service:0.1.0",
  port: 8080,
  healthPath: "/health-check/ready",
  buildCommand: "docker build -t wallet-service:0.1.0 .",
  composeCommand: "docker compose up --build",
};

const ci = {
  workflowPath: ".github/workflows/dotnet-ci.yml",
  auditMode: "all",
  auditLevel: "low",
  blockingAuditCodes: "NU1903",
};

// The producers only ask for selections that satisfy the module dependencies; the
// transformer itself accepts any list, so partial ones are exercised directly here.
function readme(
  moduleIds: readonly string[],
  { attributes = [], ...context }: {
    container?: typeof container;
    ci?: typeof ci;
    persistence?: "memory" | "efcore";
    attributes?: readonly Attribute[];
  } = {},
) {
  return new DotNetApplicationTransformer().transformReadme(
    {
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "io.github.jtsato.walletservice",
      entities: [{ name: "Wallet", attributes: [{ name: "id", type: "uuid", required: true, identifier: true }, ...attributes] }],
    },
    { sdkVersion: "10.0.100", targetFramework: "net10.0", languageVersion: "14", moduleIds, ...context },
  );
}

describe("generated README per selection", () => {
  it.each(["infra-persistence", "web-api", "bootstrap"])("documents build commands when only %s has a project", (moduleId) => {
    expect(readme([moduleId]).commands).toHaveProperty("restore", "dotnet restore wallet-service.slnx");
  });

  it("documents no commands when no selected module has a project", () => {
    expect(readme(["build"])).not.toHaveProperty("commands");
  });

  it("omits the run command without the host", () => {
    expect(readme(["core"]).commands).toStrictEqual({
      restore: "dotnet restore wallet-service.slnx",
      build: "dotnet build wallet-service.slnx",
      test: "dotnet test --solution wallet-service.slnx --no-build",
    });
  });

  it("documents the container only for a host that has one", () => {
    expect(readme(["core", "bootstrap"])).not.toHaveProperty("container");
    expect(readme(["core"], { container })).not.toHaveProperty("container");
    expect(readme(["core", "bootstrap"], { container })).toHaveProperty("container", container);
  });

  it("documents the workflow only when both build and bootstrap are selected", () => {
    expect(readme(["build"], { ci })).not.toHaveProperty("ci");
    expect(readme(["bootstrap"], { ci })).not.toHaveProperty("ci");
    expect(readme(["build", "bootstrap"])).not.toHaveProperty("ci");
    expect(readme(["build", "bootstrap"], { ci })).toHaveProperty("ci", ci);
  });

  it("refuses a module it cannot document", () => {
    expect(() => readme(["nope"])).toThrow("Module 'nope' has no .NET README documentation definition.");
  });

  it("describes the order of text, and the index for it, only for efcore models that have text", () => {
    const note: Attribute = { name: "note", type: "string", required: false, identifier: false };
    const persistence = (option: "memory" | "efcore", attributes: readonly Attribute[]) =>
      readme(["core", "infra-persistence"], { persistence: option, attributes }).persistence;
    const relational = "The generated persistence adapter uses EF Core with PostgreSQL at runtime; local development uses the generated Compose database.";

    expect(persistence("efcore", [note])).toBe(
      `${relational} A sort on text follows the character codes (\`COLLATE "C"\`), so \`B\` comes before \`a\`, whatever the collation of the database. No index is generated for it: a table that needs one for a required attribute can have \`CREATE INDEX ON <table> ("<Attribute>" COLLATE "C", "<Identifier>")\`.`,
    );
    expect(persistence("efcore", [])).toBe(relational);
    expect(persistence("memory", [note])).toBe("The generated persistence adapter is in memory and needs no external service.");
  });

  it("promises no conflict answers for a web API without persistence", () => {
    expect(readme(["core", "web-api"]).api).not.toHaveProperty("conflictContract");
    expect(readme(["core", "infra-persistence", "web-api"]).api).toHaveProperty("conflictContract");
  });
});
