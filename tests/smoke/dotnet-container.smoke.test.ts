import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { detectDockerCli, execDocker } from "./support/MavenSmokeSupport.js";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");
const modelPath = join(repoRoot, "examples", "wallet-service", "model.yaml");
const profileId = "dotnet-clean-architecture";
const fullExpectedCount = 153;
const buildExpectedCount = 10;
const buildCoreExpectedCount = 82;

interface GeneratedProject {
  readonly root: string;
  readonly files: ReadonlyMap<string, string>;
}

async function listFiles(root: string): Promise<readonly string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1).replaceAll("\\", "/"))
    .sort();
}

async function generateProject(moduleIds: readonly string[] = []): Promise<GeneratedProject> {
  const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-container-"));
  const args = ["generate", modelPath, "--profile", profileId, "--output", root];
  for (const moduleId of moduleIds) args.push("--module", moduleId);

  await execFileAsync(process.execPath, [cliEntryPoint, ...args], { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 });
  const files = new Map<string, string>();
  for (const path of await listFiles(root)) files.set(path, await readFile(join(root, path), "utf8"));

  return { root, files };
}

async function removeProject(project: GeneratedProject | undefined): Promise<void> {
  if (project !== undefined) await rm(project.root, { recursive: true, force: true });
}

describe(".NET container packaging smoke", () => {
  it("keeps full and partial packaging structural, deterministic and non-vacuous", async () => {
    let full: GeneratedProject | undefined;
    let secondFull: GeneratedProject | undefined;
    let build: GeneratedProject | undefined;
    let buildCore: GeneratedProject | undefined;
    let buildBootstrap: GeneratedProject | undefined;

    try {
      full = await generateProject();
      secondFull = await generateProject();
      build = await generateProject(["build"]);
      buildCore = await generateProject(["build", "core"]);
      buildBootstrap = await generateProject(["build", "bootstrap"]);

      expect(full.files.size).toBe(fullExpectedCount);
      expect(secondFull.files.size).toBe(fullExpectedCount);
      expect(build.files.size).toBe(buildExpectedCount);
      expect(buildCore.files.size).toBe(buildCoreExpectedCount);
      expect(buildBootstrap.files.size).toBe(fullExpectedCount);

      const packagingPaths = ["Dockerfile", ".dockerignore", "docker-compose.yml"];
      for (const path of packagingPaths) {
        expect(full.files.has(path), path).toBe(true);
        expect(build.files.has(path), path).toBe(true);
        expect(buildCore.files.has(path), path).toBe(true);
        expect(buildBootstrap.files.has(path), path).toBe(true);
      }
      expect(existsSync(join(repoRoot, "tests", "golden", "dotnet-clean-architecture", "build", "dockerignore"))).toBe(true);

      expect([...full.files.keys()]).toEqual([...secondFull.files.keys()]);
      for (const [path, content] of full.files) expect(secondFull.files.get(path), path).toBe(content);

      const dockerfile = full.files.get("Dockerfile") as string;
      const workflow = full.files.get(".github/workflows/dotnet-ci.yml") as string;
      expect(parse(workflow)).toMatchObject({ jobs: { build: { steps: expect.any(Array) } } });
      expect(workflow).toContain("actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6.1.0");
      expect(workflow).toContain("actions/setup-dotnet@0f4a354dd5547a28c70b7853dbd95d5b67886e73 # v6.1.0");
      for (const [, reference = "", trailing = ""] of workflow.matchAll(/uses:\s*(\S+)(.*)$/gm)) {
        expect(reference).toMatch(/@[0-9a-f]{40}$/);
        expect(trailing).toMatch(/#\s*v\d/);
      }
      expect(workflow).toContain("dotnet restore wallet-service.slnx -p:AuditPipeline=true");
      expect(workflow).toContain("dotnet build wallet-service.slnx --no-restore --configuration Release -p:AuditPipeline=true");
      expect(workflow).toContain("dotnet test --solution wallet-service.slnx --no-build --no-restore --no-ansi --configuration Release\n");
      expect(workflow).toContain("docker run --rm -d --name wallet-service-ci -p 127.0.0.1:8080:8080 wallet-service:ci");
      expect(workflow).toContain("http://127.0.0.1:8080/health-check/ready");
      expect(workflow).toContain("trap cleanup EXIT");
      expect(workflow).toContain("seq 1 30");
      expect(workflow).toContain("docker rm -f wallet-service-ci");
      expect(dockerfile).toContain("FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build");
      expect(dockerfile).toContain("FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine AS runtime");
      expect(dockerfile).toContain("WORKDIR /src");
      for (const descriptor of ["global.json", "Directory.Build.props", "Directory.Packages.props", "nuget.config"]) {
        expect(dockerfile).toContain(`COPY ${descriptor} ./`);
      }

      const productionProjects = [
        "src/main/Bootstrap/Bootstrap.csproj",
        "src/main/Core/Core.csproj",
        "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
        "src/main/Infra.Persistence/Infra.Persistence.csproj",
      ];
      for (const project of productionProjects) {
        expect(existsSync(join(full.root, project)), project).toBe(true);
        expect(dockerfile).toContain(`COPY ${project} ${project.slice(0, project.lastIndexOf("/") + 1)}`);
      }
      expect(dockerfile).not.toMatch(/COPY src\/test\//);
      expect(dockerfile).toContain("RUN dotnet restore src/main/Bootstrap/Bootstrap.csproj -p:AuditPipeline=true");
      expect(dockerfile).toContain("COPY src/main src/main");
      expect(dockerfile).toContain("RUN dotnet publish src/main/Bootstrap/Bootstrap.csproj --configuration Release --no-restore --output /app/publish");
      expect(dockerfile).toContain("addgroup -S -g 10001 codegen");
      expect(dockerfile).toContain("adduser -S -D -H -u 10001 -G codegen codegen");
      expect(dockerfile).toContain("COPY --from=build --chown=10001:10001 /app/publish/ /app/");
      expect(dockerfile).toContain("USER 10001:10001");
      expect(dockerfile).toContain("ENV ASPNETCORE_HTTP_PORTS=8080");
      expect(dockerfile).toContain("EXPOSE 8080");
      expect(dockerfile).toContain("wget --quiet --spider http://localhost:8080/health-check/ready");
      expect(dockerfile).toContain("ENTRYPOINT [\"dotnet\", \"Io.Github.Jtsato.Walletservice.Bootstrap.dll\"]");

      const buildDockerfile = build.files.get("Dockerfile") as string;
      expect(buildDockerfile).not.toMatch(/COPY src\/main\/[^ ]+\.csproj/);
      const buildCoreDockerfile = buildCore.files.get("Dockerfile") as string;
      expect(buildCoreDockerfile).toContain("COPY src/main/Core/Core.csproj src/main/Core/");
      expect(buildCoreDockerfile).not.toContain("COPY src/main/Bootstrap/Bootstrap.csproj");
      const buildBootstrapDockerfile = buildBootstrap.files.get("Dockerfile") as string;
      for (const project of productionProjects) {
        expect(buildBootstrapDockerfile).toContain(
          "COPY " + project + " " + project.slice(0, project.lastIndexOf("/") + 1),
        );
      }

      const compose = full.files.get("docker-compose.yml") as string;
      expect(compose).toContain("  app:");
      expect(compose).toContain("    build: .");
      expect(compose).toContain("    image: wallet-service:0.1.0");
      expect(compose).toContain('      - "8080:8080"');
      expect(compose).toContain("    restart: unless-stopped");
      expect(compose).not.toMatch(/^version:/m);
      expect(compose).not.toMatch(/postgres|mysql|password|secret/i);

      const props = full.files.get("Directory.Build.props") as string;
      expect(props).toContain("<NuGetAudit>true</NuGetAudit>");
      expect(props).toContain("<NuGetAuditMode>all</NuGetAuditMode>");
      expect(props).toContain("<NuGetAuditLevel>low</NuGetAuditLevel>");
      expect(props).not.toContain("'$(AuditPipeline)' == 'AuditPipeline'");
      expect(props).toContain("'$(AuditPipeline)' == 'true'");
      expect(props).toContain("NU1900;NU1903;NU1904;NU1905");
      expect(props).toContain("NU1900;NU1901;NU1902;NU1903;NU1904;NU1905");

      const nugetConfig = full.files.get("nuget.config") as string;
      expect(nugetConfig).toContain("<auditSources>");
      expect(nugetConfig).toContain('<add key="nuget.org" value="https://api.nuget.org/v3/index.json" />');

      const healthRegistrations = full.files.get("src/main/EntryPoint.WebApi/Commons/WebApiRegistrations.cs") as string;
      expect(healthRegistrations).toContain("/health-check/ready");

      const dockerignore = full.files.get(".dockerignore") as string;
      expect(dockerignore).toContain("**/bin/");
      expect(dockerignore).toContain("**/obj/");
      expect(dockerignore).toContain(".git/");
      for (const descriptor of ["global.json", "Directory.Build.props", "Directory.Packages.props", "nuget.config", "src/main"]) {
        expect(dockerignore).not.toContain(descriptor);
      }

      expect(full.files.get("README.md")).toContain("docker compose up --build");
      expect(full.files.get("README.md")).toContain("wallet-service:0.1.0");
      expect(full.files.get("README.md")).toContain("8080");
      expect(full.files.get("README.md")).toContain("/health-check/ready");
      expect(build.files.get("README.md")).not.toContain("Container packaging");
      expect(buildCore.files.get("README.md")).not.toContain("Container packaging");
      expect(buildBootstrap.files.get("README.md")).toContain("Container packaging");
      expect(build.files.has(".github/workflows/dotnet-ci.yml")).toBe(false);
      expect(buildCore.files.has(".github/workflows/dotnet-ci.yml")).toBe(false);
      expect(buildBootstrap.files.has(".github/workflows/dotnet-ci.yml")).toBe(true);
    } finally {
      await removeProject(full);
      await removeProject(secondFull);
      await removeProject(build);
      await removeProject(buildCore);
      await removeProject(buildBootstrap);
    }
  }, 120_000);

  it("builds and verifies the generated image when the Docker gate is required", async ({ skip }) => {
    if (process.env.CODEGEN_REQUIRE_DOCKER_SMOKE !== "true") {
      skip();
      return;
    }

    const docker = await detectDockerCli();
    if (!docker.available) throw new Error(`.NET Docker smoke requires Docker, but ${docker.reason}`);

    let project: GeneratedProject | undefined;
    const image = "ccg-dotnet-wallet-service-ci:smoke";
    const container = "ccg-dotnet-wallet-service-ci-smoke";
    try {
      project = await generateProject();
      await execDocker(["build", "-t", image, "."], {
        cwd: project.root,
        maxBuffer: 16 * 1024 * 1024,
      });
      await execDocker([
        "run",
        "--rm",
        "-d",
        "--name",
        container,
        "-p",
        "127.0.0.1:8080:8080",
        image,
      ], { cwd: repoRoot, maxBuffer: 4 * 1024 * 1024 });

      let ready = false;
      for (let attempt = 1; attempt <= 30; attempt += 1) {
        try {
          const response = await fetch("http://127.0.0.1:8080/health-check/ready");
          if (response.ok) { ready = true; break; }
        } catch {
          // The application may still be starting.
        }
        await new Promise((resolve) => setTimeout(resolve, 2_000));
      }
      if (!ready) {
        let logs = "";
        try { logs = (await execDocker(["logs", container], { cwd: repoRoot })).stdout; } catch { /* cleanup reports the final state */ }
        throw new Error(`Container did not become ready within 60 seconds.\n${logs}`);
      }

      expect(ready).toBe(true);
    } finally {
      try { await execDocker(["rm", "-f", container], { cwd: repoRoot }); } catch { /* already removed */ }
      try { await execDocker(["image", "rm", "-f", image], { cwd: repoRoot }); } catch { /* image cleanup is best effort */ }
      await removeProject(project);
    }
  }, 300_000);
});
