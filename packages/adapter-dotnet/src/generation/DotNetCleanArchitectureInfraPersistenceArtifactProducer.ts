import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import type { DotNetEntityTemplateModel } from "../model/DotNetTemplateModels.js";
import { INTEGRATION_TEST_PACKAGE_REFERENCES } from "../platform/DotNetPlatform.js";
import { DotNetApplicationTransformer } from "../transformers/DotNetApplicationTransformer.js";

/** Where Infra.Persistence finds Core, relative to its own project file. */
const CORE_PROJECT_REFERENCE = "../Core/Core.csproj";

/** Where IntegrationTest.Infra.Persistence finds Infra.Persistence, relative to its own project file. */
const INFRA_PERSISTENCE_PROJECT_REFERENCE = "../../main/Infra.Persistence/Infra.Persistence.csproj";

/** The shared Infra.Persistence files, in producer order. */
const SHARED_INFRA_TEMPLATE_IDS: readonly string[] = [
  "infra-persistence-in-memory-filter",
  "infra-persistence-in-memory-sort",
];

/** The shared IntegrationTest.Infra.Persistence files, in producer order. */
const SHARED_TEST_TEMPLATE_IDS: readonly string[] = [
  "infra-persistence-in-memory-filter-test",
  "infra-persistence-in-memory-sort-test",
];

type EntityFiles = readonly (readonly [string, (entity: DotNetEntityTemplateModel) => string])[];

/** The Infra.Persistence files of one entity, in producer order: template id and generated class name. */
const ENTITY_INFRA_FILES: EntityFiles = [
  ["infra-persistence-entity", (entity) => entity.names.persistenceEntity],
  ["infra-persistence-mapper", (entity) => entity.names.mapper],
  ["infra-persistence-repository", (entity) => entity.names.repository],
  ["infra-persistence-create-provider", (entity) => entity.names.createProvider],
  ["infra-persistence-get-by-id-provider", (entity) => entity.names.getByIdProvider],
  ["infra-persistence-get-page-provider", (entity) => entity.names.getPageProvider],
  ["infra-persistence-update-provider", (entity) => entity.names.updateProvider],
  ["infra-persistence-delete-provider", (entity) => entity.names.deleteProvider],
];

/** The IntegrationTest.Infra.Persistence files of one entity, in producer order. */
const ENTITY_TEST_FILES: EntityFiles = [
  ["infra-persistence-create-provider-test", (entity) => entity.names.createProviderTests],
  ["infra-persistence-get-by-id-provider-test", (entity) => entity.names.getByIdProviderTests],
  ["infra-persistence-get-page-provider-test", (entity) => entity.names.getPageProviderTests],
  ["infra-persistence-update-provider-test", (entity) => entity.names.updateProviderTests],
  ["infra-persistence-delete-provider-test", (entity) => entity.names.deleteProviderTests],
];

export class DotNetCleanArchitectureInfraPersistenceArtifactProducer
  implements GenerationArtifactProducer {

  public readonly profileId = "dotnet-clean-architecture";
  public readonly moduleId = "infra-persistence";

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
        model: application.infraPersistence,
        outputVariables: {},
      }));
    const entityInvocations = (files: EntityFiles): readonly TemplateInvocation[] =>
      application.entities.flatMap((entity) => files.map(([templateId, className]) => ({
        templateId,
        model: entity,
        outputVariables: { featureName: entity.featureName, className: className(entity) },
      })));

    return [
      {
        templateId: "infra-persistence-project",
        // RootNamespace and AssemblyName are the same value.
        model: {
          rootNamespace: application.infraPersistenceRootNamespace,
          assemblyName: application.infraPersistenceRootNamespace,
          projectReferences: [CORE_PROJECT_REFERENCE],
        },
        outputVariables: {},
      },
      ...sharedInvocations(SHARED_INFRA_TEMPLATE_IDS),
      ...entityInvocations(ENTITY_INFRA_FILES),
      {
        templateId: "infra-persistence-integration-test-project",
        model: {
          rootNamespace: application.integrationTestRootNamespace,
          assemblyName: application.integrationTestRootNamespace,
          packageReferences: INTEGRATION_TEST_PACKAGE_REFERENCES,
          projectReferences: [INFRA_PERSISTENCE_PROJECT_REFERENCE],
        },
        outputVariables: {},
      },
      ...sharedInvocations(SHARED_TEST_TEMPLATE_IDS),
      ...entityInvocations(ENTITY_TEST_FILES),
    ];
  }
}
