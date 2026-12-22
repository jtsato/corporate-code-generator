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
function readme(moduleIds: readonly string[], context: { container?: typeof container; ci?: typeof ci } = {}) {
  return new DotNetApplicationTransformer().transformReadme(
    {
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "io.github.jtsato.walletservice",
      entities: [{ name: "Wallet", attributes: [{ name: "id", type: "uuid", required: true, identifier: true }] }],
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

  it("promises no conflict answers for a web API without persistence", () => {
    expect(readme(["core", "web-api"]).api).not.toHaveProperty("conflictContract");
    expect(readme(["core", "infra-persistence", "web-api"]).api).toHaveProperty("conflictContract");
  });
});
