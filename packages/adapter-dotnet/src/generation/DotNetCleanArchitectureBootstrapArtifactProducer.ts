import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import {
  BOOTSTRAP_PACKAGE_REFERENCES,
  BOOTSTRAP_TEST_PACKAGE_REFERENCES,
} from "../platform/DotNetPlatform.js";
import { DotNetApplicationTransformer } from "../transformers/DotNetApplicationTransformer.js";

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

/** The IntegrationTest.Bootstrap files that render from the shared model, in producer order. */
const BOOTSTRAP_TEST_TEMPLATE_IDS: readonly string[] = [
  "bootstrap-composition-root-test",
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
    const application = this.transformer.transform(request.application);
    const sharedInvocations = (templateIds: readonly string[]): readonly TemplateInvocation[] =>
      templateIds.map((templateId) => ({
        templateId,
        model: application.bootstrap,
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
      ...sharedInvocations(BOOTSTRAP_TEMPLATE_IDS),
      {
        templateId: "bootstrap-integration-test-project",
        model: {
          rootNamespace: application.bootstrapIntegrationTestRootNamespace,
          assemblyName: application.bootstrapIntegrationTestRootNamespace,
          packageReferences: BOOTSTRAP_TEST_PACKAGE_REFERENCES,
          projectReferences: BOOTSTRAP_TEST_PROJECT_REFERENCES,
        },
        outputVariables: {},
      },
      ...sharedInvocations(BOOTSTRAP_TEST_TEMPLATE_IDS),
    ];
  }
}
