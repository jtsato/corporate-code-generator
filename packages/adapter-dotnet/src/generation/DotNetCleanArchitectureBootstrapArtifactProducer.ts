import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import {
  BOOTSTRAP_PACKAGE_REFERENCES,
  BOOTSTRAP_TEST_PACKAGE_REFERENCES,
  EFCORE_BOOTSTRAP_TEST_PACKAGE_REFERENCES,
} from "../platform/DotNetPlatform.js";
import { DotNetApplicationTransformer } from "../transformers/DotNetApplicationTransformer.js";
import { persistenceOf } from "../options/PersistenceOption.js";

/** Where Bootstrap finds the projects it composes, relative to its own project file. */
const BOOTSTRAP_PROJECT_REFERENCES: readonly string[] = [
  "../Core/Core.csproj",
  "../EntryPoint.WebApi/EntryPoint.WebApi.csproj",
  "../Infra.Persistence/Infra.Persistence.csproj",
];

/** Where IntegrationTest.Bootstrap finds Bootstrap, relative to its own project file. */
const BOOTSTRAP_TEST_PROJECT_REFERENCES: readonly string[] = ["../../main/Bootstrap/Bootstrap.csproj"];

/** The Bootstrap files that render from the shared model, in producer order. */
const BOOTSTRAP_TEMPLATE_IDS: readonly string[] = [
  "bootstrap-program",
  "bootstrap-appsettings",
  "bootstrap-appsettings-development",
  "bootstrap-core-registrations",
  "bootstrap-infra-persistence-registrations",
];

const EFCORE_BOOTSTRAP_TEMPLATE_IDS: readonly string[] = [
  "bootstrap-program-efcore",
  "bootstrap-appsettings-efcore",
  "bootstrap-appsettings-development-efcore",
  "bootstrap-core-registrations-efcore",
  "bootstrap-infra-persistence-registrations-efcore",
];

/** The IntegrationTest.Bootstrap files that render from the shared model, in producer order. */
const BOOTSTRAP_TEST_TEMPLATE_IDS: readonly string[] = [
  "bootstrap-composition-root-test",
  "bootstrap-open-api-document-test",
];

const EFCORE_BOOTSTRAP_TEST_TEMPLATE_IDS: readonly string[] = [
  "bootstrap-efcore-web-application-factory",
  "bootstrap-composition-root-test-efcore",
  "bootstrap-open-api-document-test",
];

export class DotNetCleanArchitectureBootstrapArtifactProducer
  implements GenerationArtifactProducer {

  public readonly profileId = "dotnet-clean-architecture";
  public readonly moduleId = "bootstrap";

  public constructor(
    private readonly transformer: DotNetApplicationTransformer =
      new DotNetApplicationTransformer(),
  ) {}

  public produce(
    request: GenerationRequest,
  ): readonly TemplateInvocation[] {
    const persistence = persistenceOf(request);
    const application = this.transformer.transform(request.application, persistence);
    const sharedInvocations = (templateIds: readonly string[]): readonly TemplateInvocation[] =>
      templateIds.map((templateId) => ({
        templateId,
        model: persistence === "efcore"
          ? { ...application.bootstrap, webApplicationFactory: "EfCoreWebApplicationFactory" }
          : application.bootstrap,
        outputVariables: {},
      }));

    return [
      {
        templateId: "bootstrap-project",
        // RootNamespace and AssemblyName are the same value.
        model: {
          rootNamespace: application.bootstrapRootNamespace,
          assemblyName: application.bootstrapRootNamespace,
          packageReferences: BOOTSTRAP_PACKAGE_REFERENCES,
          projectReferences: BOOTSTRAP_PROJECT_REFERENCES,
        },
        outputVariables: {},
      },
      ...sharedInvocations(persistence === "efcore" ? EFCORE_BOOTSTRAP_TEMPLATE_IDS : BOOTSTRAP_TEMPLATE_IDS),
      ...(application.bootstrap.hasAuditedEntities
        ? [
          { templateId: "bootstrap-time-provider-clock", model: application.bootstrap, outputVariables: {} },
        ]
        : []),
      {
        templateId: "bootstrap-integration-test-project",
        model: {
          rootNamespace: application.bootstrapIntegrationTestRootNamespace,
          assemblyName: application.bootstrapIntegrationTestRootNamespace,
          packageReferences: persistence === "efcore"
            ? EFCORE_BOOTSTRAP_TEST_PACKAGE_REFERENCES
            : BOOTSTRAP_TEST_PACKAGE_REFERENCES,
          projectReferences: BOOTSTRAP_TEST_PROJECT_REFERENCES,
        },
        outputVariables: {},
      },
      ...sharedInvocations(persistence === "efcore" ? EFCORE_BOOTSTRAP_TEST_TEMPLATE_IDS : BOOTSTRAP_TEST_TEMPLATE_IDS),
      ...application.entities.flatMap((entity) => entity.subResources.map((subResource) => ({
        templateId: "bootstrap-relationship-test",
        model: {
          ...subResource,
          testNamespace: application.bootstrap.testCommonsNamespace,
          rootNamespace: application.bootstrap.rootNamespace,
          webApplicationFactory: persistence === "efcore" ? "EfCoreWebApplicationFactory" : "WebApplicationFactory<Program>",
        },
        outputVariables: { className: subResource.names.relationshipTests },
      }))),
      ...application.entities.flatMap((entity) => (entity.guardTests ?? []).map((guardTest) => ({
        templateId: "bootstrap-relationship-rule-test",
        model: {
          ...guardTest,
          testNamespace: application.bootstrap.testCommonsNamespace,
          rootNamespace: application.bootstrap.rootNamespace,
          webApplicationFactory: persistence === "efcore" ? "EfCoreWebApplicationFactory" : "WebApplicationFactory<Program>",
        },
        outputVariables: { className: guardTest.names.httpTests },
      }))),
      ...(application.bootstrap.hasAuditedEntities
        ? [
          { templateId: "bootstrap-time-provider-clock-test", model: application.bootstrap, outputVariables: {} },
        ]
        : []),
    ];
  }
}
