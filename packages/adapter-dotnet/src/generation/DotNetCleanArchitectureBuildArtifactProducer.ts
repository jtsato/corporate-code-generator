import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import {
  DOTNET_CONTAINER_BUILD_WORKING_DIRECTORY,
  DOTNET_CONTAINER_BUILDER_IMAGE,
  DOTNET_CONTAINER_DOCKERFILE,
  DOTNET_CONTAINER_APPLICATION_SOURCE_DIRECTORY,
  DOTNET_CONTAINER_DOTNET_COMMAND,
  DOTNET_CONTAINER_GROUP_ID,
  DOTNET_CONTAINER_GROUP_NAME,
  DOTNET_CONTAINER_HEALTHCHECK_INTERVAL,
  DOTNET_CONTAINER_HEALTHCHECK_RETRIES,
  DOTNET_CONTAINER_HEALTHCHECK_START_PERIOD,
  DOTNET_CONTAINER_HEALTHCHECK_TIMEOUT,
  DOTNET_CONTAINER_PORT,
  DOTNET_CONTAINER_PUBLISH_OUTPUT_PATH,
  DOTNET_CONTAINER_RESTART_POLICY,
  DOTNET_CONTAINER_RUNTIME_IMAGE,
  DOTNET_CONTAINER_RUNTIME_PUBLISH_PATH,
  DOTNET_CONTAINER_RUNTIME_WORKING_DIRECTORY,
  DOTNET_CONTAINER_SERVICE_NAME,
  DOTNET_CONTAINER_USER_ID,
  DOTNET_CONTAINER_USER_NAME,
  DOTNET_CONTAINER_WGET_COMMAND,
  DOTNET_GITHUB_ACTIONS_CHECKOUT_REF,
  DOTNET_GITHUB_ACTIONS_SETUP_DOTNET_REF,
  DOTNET_NUGET_AUDIT_ENABLED,
  DOTNET_NUGET_AUDIT_ERROR_CODES,
  DOTNET_NUGET_AUDIT_LEVEL,
  DOTNET_NUGET_AUDIT_MODE,
  DOTNET_NUGET_AUDIT_PIPELINE_PROPERTY,
  DOTNET_NUGET_AUDIT_WARNING_CODES,
  DOTNET_NUGET_SOURCE,
  DOTNET_PACKAGE_VERSIONS,
  DOTNET_SDK_ALLOW_PRERELEASE,
  DOTNET_SDK_ROLL_FORWARD,
  DOTNET_SDK_VERSION,
  DOTNET_TARGET_FRAMEWORK,
  DOTNET_TEST_RUNNER,
} from "../platform/DotNetPlatform.js";
import { persistenceOf, RACE_TEST_CONNECTION_VARIABLE } from "../options/PersistenceOption.js";
import { HEALTH_READY_PATH } from "../naming/RestNames.js";
import { normalizeDockerImageName } from "../naming/DockerImageName.js";
import type { DockerComposeTemplateModel } from "../model/DockerComposeTemplateModel.js";
import type { DockerfileTemplateModel } from "../model/DockerfileTemplateModel.js";
import type { DotNetBuildTemplateModel } from "../model/DotNetTemplateModels.js";
import type { GithubActionsDotNetCiTemplateModel } from "../model/GithubActionsDotNetCiTemplateModel.js";
import { PROJECTS_BY_MODULE, DotNetSolutionTransformer } from "../transformers/DotNetSolutionTransformer.js";
import { DotNetApplicationTransformer, hasRaceTests } from "../transformers/DotNetApplicationTransformer.js";

const BUILD_FILE_COPIES = [
  "global.json",
  "Directory.Build.props",
  "Directory.Packages.props",
  "nuget.config",
] as const;

function ordinal(left: string, right: string): number {
  if (left < right) return -1;

  return left > right ? 1 : 0;
}

function productionProjectPathsOf(moduleIds: readonly string[]): readonly string[] {
  return [...new Set(moduleIds.flatMap((moduleId) => PROJECTS_BY_MODULE[moduleId] ?? []))]
    .filter((path) => path.startsWith("src/main/") && path.endsWith(".csproj"))
    .sort(ordinal);
}

function requiredProductionProject(moduleId: string): string {
  const path = PROJECTS_BY_MODULE[moduleId]?.find(
    (candidate) => candidate.startsWith("src/main/") && candidate.endsWith(".csproj"),
  );

  if (path === undefined) {
    throw new Error(`Module '${moduleId}' has no production project declared by the .NET adapter.`);
  }

  return path;
}

function projectDestination(path: string): string {
  const separator = path.lastIndexOf("/");

  return `${path.slice(0, separator + 1)}`;
}

const POSTGRES_IMAGE = "postgres:18-alpine";

/**
 * The server of the race tests in the generated workflow. It is not the Compose
 * database, which publishes no port; this one takes a free port of the runner, so
 * the two can run at once.
 */
const RACE_DATABASE = {
  image: POSTGRES_IMAGE,
  username: "test",
  password: "test",
  port: 5432,
  // Over TCP: while it initializes, the image runs a temporary server on its socket only.
  healthcheckCommand: "pg_isready -h 127.0.0.1 -U test",
  connectionVariable: RACE_TEST_CONNECTION_VARIABLE,
  connection: "Host=127.0.0.1;Port=${{ job.services.postgres.ports['5432'] }};Username=test;Password=test",
};

/** What the workflow and the image compile. `dotnet test --no-build` runs no test unless it names the configuration of the build. */
const RELEASE_ARGUMENTS = "--configuration Release";

/** A skipped race test fails the workflow. */
const RACE_TEST_ARGUMENTS = " --fail-skips on";

export class DotNetCleanArchitectureBuildArtifactProducer
  implements GenerationArtifactProducer {

  public readonly profileId = "dotnet-clean-architecture";
  public readonly moduleId = "build";

  public constructor(
    private readonly applicationTransformer: DotNetApplicationTransformer =
      new DotNetApplicationTransformer(),
    private readonly solutionTransformer: DotNetSolutionTransformer =
      new DotNetSolutionTransformer(),
  ) {}

  public produce(
    request: GenerationRequest,
  ): readonly TemplateInvocation[] {
    const persistence = persistenceOf(request);
    const moduleIds = request.modules.map((module) => module.id);
    const bootstrapProject = requiredProductionProject("bootstrap");
    const productionProjects = productionProjectPathsOf(moduleIds);
    const application = this.applicationTransformer.transform(request.application, persistence);
    const { rootNamespace } = application;
    const runsRaceTests = persistence === "efcore" && hasRaceTests(application);
    const imageName = normalizeDockerImageName(request.application.name);
    const imageTag = request.profile.version;
    const healthcheckUrl = `http://localhost:${DOTNET_CONTAINER_PORT}${HEALTH_READY_PATH}`;
    const dockerfile: DockerfileTemplateModel = {
      builderImage: DOTNET_CONTAINER_BUILDER_IMAGE,
      runtimeImage: DOTNET_CONTAINER_RUNTIME_IMAGE,
      buildWorkingDirectory: DOTNET_CONTAINER_BUILD_WORKING_DIRECTORY,
      runtimeWorkingDirectory: DOTNET_CONTAINER_RUNTIME_WORKING_DIRECTORY,
      applicationSourceDirectory: DOTNET_CONTAINER_APPLICATION_SOURCE_DIRECTORY,
      applicationDestinationDirectory: DOTNET_CONTAINER_APPLICATION_SOURCE_DIRECTORY,
      buildFileCopies: BUILD_FILE_COPIES,
      projectCopies: productionProjects.map((source) => ({ source, destination: projectDestination(source) })),
      restoreProject: bootstrapProject,
      restoreCommand: `dotnet restore ${bootstrapProject} -p:${DOTNET_NUGET_AUDIT_PIPELINE_PROPERTY}=true`,
      publishProject: bootstrapProject,
      publishCommand: `dotnet publish ${bootstrapProject} ${RELEASE_ARGUMENTS} --no-restore --output ${DOTNET_CONTAINER_PUBLISH_OUTPUT_PATH}`,
      publishOutputPath: DOTNET_CONTAINER_PUBLISH_OUTPUT_PATH,
      runtimePublishPath: DOTNET_CONTAINER_RUNTIME_PUBLISH_PATH,
      runtimeUserName: DOTNET_CONTAINER_USER_NAME,
      runtimeUserId: DOTNET_CONTAINER_USER_ID,
      runtimeGroupName: DOTNET_CONTAINER_GROUP_NAME,
      runtimeGroupId: DOTNET_CONTAINER_GROUP_ID,
      runtimeUserSetupCommand: `addgroup -S -g ${DOTNET_CONTAINER_GROUP_ID} ${DOTNET_CONTAINER_GROUP_NAME} && adduser -S -D -H -u ${DOTNET_CONTAINER_USER_ID} -G ${DOTNET_CONTAINER_GROUP_NAME} ${DOTNET_CONTAINER_USER_NAME}`,
      serverPort: DOTNET_CONTAINER_PORT,
      healthcheckInterval: DOTNET_CONTAINER_HEALTHCHECK_INTERVAL,
      healthcheckTimeout: DOTNET_CONTAINER_HEALTHCHECK_TIMEOUT,
      healthcheckStartPeriod: DOTNET_CONTAINER_HEALTHCHECK_START_PERIOD,
      healthcheckRetries: DOTNET_CONTAINER_HEALTHCHECK_RETRIES,
      healthcheckUrl,
      healthcheckCommand: `${DOTNET_CONTAINER_WGET_COMMAND} ${healthcheckUrl} || exit 1`,
      entrypointCommand: DOTNET_CONTAINER_DOTNET_COMMAND,
      entrypointAssembly: `${rootNamespace}.Bootstrap.dll`,
    };
    const dockerCompose: DockerComposeTemplateModel = {
      serviceName: DOTNET_CONTAINER_SERVICE_NAME,
      buildContext: ".",
      dockerfile: DOTNET_CONTAINER_DOCKERFILE,
      imageName,
      imageTag,
      hostPort: DOTNET_CONTAINER_PORT,
      containerPort: DOTNET_CONTAINER_PORT,
      restartPolicy: DOTNET_CONTAINER_RESTART_POLICY,
      ...(persistence === "efcore"
        ? {
          database: {
            serviceName: "database",
            image: POSTGRES_IMAGE,
            database: "app",
            username: "app",
            password: "app",
            healthcheckCommand: "pg_isready -U app -d app",
          },
        }
        : {}),
    };

    // Transforming the application validates it: a model the Core module would
    // reject must not produce a build skeleton either.
    const readme = this.applicationTransformer.transformReadme(request.application, {
      sdkVersion: DOTNET_SDK_VERSION,
      targetFramework: DOTNET_TARGET_FRAMEWORK,
      languageVersion: request.profile.technology.languageVersion,
      moduleIds,
      persistence,
      ...(moduleIds.includes("bootstrap")
        ? {
          container: {
            imageReference: `${imageName}:${imageTag}`,
            port: DOTNET_CONTAINER_PORT,
            healthPath: HEALTH_READY_PATH,
            buildCommand: "docker build -t " + `${imageName}:${imageTag} .`,
            composeCommand: "docker compose up --build",
          },
        }
        : {}),
      ...(moduleIds.includes("build") && moduleIds.includes("bootstrap")
        ? {
          ci: {
            workflowPath: ".github/workflows/dotnet-ci.yml",
            auditMode: DOTNET_NUGET_AUDIT_MODE,
            auditLevel: DOTNET_NUGET_AUDIT_LEVEL,
            blockingAuditCodes: DOTNET_NUGET_AUDIT_ERROR_CODES,
          },
        }
        : {}),
    });

    const model: DotNetBuildTemplateModel = {
      sdkVersion: DOTNET_SDK_VERSION,
      sdkRollForward: DOTNET_SDK_ROLL_FORWARD,
      sdkAllowPrerelease: DOTNET_SDK_ALLOW_PRERELEASE,
      targetFramework: DOTNET_TARGET_FRAMEWORK,
      languageVersion: request.profile.technology.languageVersion,
      testRunner: DOTNET_TEST_RUNNER,
      nugetSource: DOTNET_NUGET_SOURCE,
      nugetAudit: {
        enabled: DOTNET_NUGET_AUDIT_ENABLED,
        mode: DOTNET_NUGET_AUDIT_MODE,
        level: DOTNET_NUGET_AUDIT_LEVEL,
        pipelineProperty: DOTNET_NUGET_AUDIT_PIPELINE_PROPERTY,
        warningCodes: DOTNET_NUGET_AUDIT_WARNING_CODES,
        errorCodes: DOTNET_NUGET_AUDIT_ERROR_CODES,
      },
      packageVersions: persistence === "efcore"
        ? DOTNET_PACKAGE_VERSIONS
        : DOTNET_PACKAGE_VERSIONS.filter(({ id }) =>
          !["Microsoft.EntityFrameworkCore", "Microsoft.EntityFrameworkCore.Sqlite", "Npgsql.EntityFrameworkCore.PostgreSQL"].includes(id)),
      ...this.solutionTransformer.transform(request.modules.map((module) => module.id)),
    };

    const invocations: TemplateInvocation[] = [
      { templateId: "build-global-json", model, outputVariables: {} },
      { templateId: "build-directory-build-props", model, outputVariables: {} },
      { templateId: "build-directory-packages-props", model, outputVariables: {} },
      { templateId: "build-nuget-config", model, outputVariables: {} },
      {
        templateId: "build-solution",
        model,
        outputVariables: { solutionName: request.application.name },
      },
      { templateId: "build-gitignore", model, outputVariables: {} },
      { templateId: "build-readme", model: readme, outputVariables: {} },
      { templateId: "build-dockerfile", model: dockerfile, outputVariables: {} },
      { templateId: "build-dockerignore", model: {}, outputVariables: {} },
      {
        templateId: persistence === "efcore" ? "build-docker-compose-efcore" : "build-docker-compose",
        model: dockerCompose,
        outputVariables: {},
      },
    ];

    if (moduleIds.includes("build") && moduleIds.includes("bootstrap")) {
      const ciModel: GithubActionsDotNetCiTemplateModel = {
        checkoutActionRef: DOTNET_GITHUB_ACTIONS_CHECKOUT_REF,
        setupDotnetActionRef: DOTNET_GITHUB_ACTIONS_SETUP_DOTNET_REF,
        globalJsonFile: "global.json",
        solutionFile: `${request.application.name}.slnx`,
        restoreCommand: `dotnet restore ${request.application.name}.slnx -p:${DOTNET_NUGET_AUDIT_PIPELINE_PROPERTY}=true`,
        buildCommand: `dotnet build ${request.application.name}.slnx --no-restore ${RELEASE_ARGUMENTS} -p:${DOTNET_NUGET_AUDIT_PIPELINE_PROPERTY}=true`,
        testCommand: `dotnet test --solution ${request.application.name}.slnx --no-build --no-restore --no-ansi ${RELEASE_ARGUMENTS}${runsRaceTests ? RACE_TEST_ARGUMENTS : ""}`,
        ...(runsRaceTests ? { raceDatabases: [RACE_DATABASE] } : {}),
        containerBuildCommand: `docker build -t ${imageName}:ci .`,
        containerRunCommand: `docker run --rm -d --name ${imageName}-ci -p 127.0.0.1:${DOTNET_CONTAINER_PORT}:${DOTNET_CONTAINER_PORT} ${imageName}:ci`,
        containerName: `${imageName}-ci`,
        containerPort: DOTNET_CONTAINER_PORT,
        readinessUrl: `http://127.0.0.1:${DOTNET_CONTAINER_PORT}${HEALTH_READY_PATH}`,
        pollAttempts: 30,
        pollDelaySeconds: 2,
        environment: [
          { name: "DOTNET_CLI_TELEMETRY_OPTOUT", value: "1" },
          { name: "DOTNET_CLI_UI_LANGUAGE", value: "en" },
          { name: "DOTNET_NOLOGO", value: "1" },
          { name: "MSBUILDDISABLENODEREUSE", value: "1" },
          { name: "TESTINGPLATFORM_TELEMETRY_OPTOUT", value: "1" },
        ],
      };
      invocations.push({
        templateId: persistence === "efcore" ? "build-github-actions-dotnet-ci-efcore" : "build-github-actions-dotnet-ci",
        model: ciModel,
        outputVariables: {},
      });
    }

    return invocations;
  }
}
