import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import type { DotNetEntityTemplateModel, DotNetSubResourceTemplateModel } from "../model/DotNetTemplateModels.js";
import { UNIT_TEST_PACKAGE_REFERENCES } from "../platform/DotNetPlatform.js";
import { VALIDATION_DEFAULT_MESSAGE, VALIDATION_MESSAGE_KEY } from "../rules/CoreMessageRules.js";
import { DotNetApplicationTransformer } from "../transformers/DotNetApplicationTransformer.js";

/** Where UnitTest.Core finds Core, relative to its own project file. */
const CORE_PROJECT_REFERENCE = "../../main/Core/Core.csproj";

/** The shared Core files of the paging and filter contracts, in producer order. */
const SHARED_CORE_TEMPLATE_IDS: readonly string[] = [
  "core-page-request",
  "core-page-result",
  "core-sort-direction",
  "core-sort-order",
  "core-filter-operator",
  "core-filter-condition",
  "core-filter-expression",
];

/** The shared UnitTest.Core files, in producer order. */
const SHARED_TEST_TEMPLATE_IDS: readonly string[] = [
  "core-conflict-exception-test",
  "core-page-request-test",
  "core-page-result-test",
];

/** The Core files of one entity, in producer order: template id and generated class name. */
const ENTITY_CORE_FILES: readonly (readonly [string, (entity: DotNetEntityTemplateModel) => string])[] = [
  ["core-domain-model", (entity) => entity.typeName],
  ["core-create-command", (entity) => entity.names.createCommand],
  ["core-create-command-validator", (entity) => entity.names.createCommandValidator],
  ["core-get-by-id-query", (entity) => entity.names.getByIdQuery],
  ["core-get-by-id-query-validator", (entity) => entity.names.getByIdQueryValidator],
  ["core-create-gateway", (entity) => entity.names.createGateway],
  ["core-get-by-id-gateway", (entity) => entity.names.getByIdGateway],
  ["core-create-use-case-interface", (entity) => entity.names.createUseCaseInterface],
  ["core-create-use-case", (entity) => entity.names.createUseCase],
  ["core-get-by-id-use-case-interface", (entity) => entity.names.getByIdUseCaseInterface],
  ["core-get-by-id-use-case", (entity) => entity.names.getByIdUseCase],
  ["core-get-page-query", (entity) => entity.names.getPageQuery],
  ["core-get-page-query-validator", (entity) => entity.names.getPageQueryValidator],
  ["core-get-page-gateway", (entity) => entity.names.getPageGateway],
  ["core-get-page-use-case-interface", (entity) => entity.names.getPageUseCaseInterface],
  ["core-get-page-use-case", (entity) => entity.names.getPageUseCase],
  ["core-update-command", (entity) => entity.names.updateCommand],
  ["core-update-command-validator", (entity) => entity.names.updateCommandValidator],
  ["core-update-gateway", (entity) => entity.names.updateGateway],
  ["core-update-use-case-interface", (entity) => entity.names.updateUseCaseInterface],
  ["core-update-use-case", (entity) => entity.names.updateUseCase],
  ["core-patch-command", (entity) => entity.names.patchCommand],
  ["core-patch-command-validator", (entity) => entity.names.patchCommandValidator],
  ["core-patch-use-case-interface", (entity) => entity.names.patchUseCaseInterface],
  ["core-patch-use-case", (entity) => entity.names.patchUseCase],
  ["core-delete-command", (entity) => entity.names.deleteCommand],
  ["core-delete-command-validator", (entity) => entity.names.deleteCommandValidator],
  ["core-delete-gateway", (entity) => entity.names.deleteGateway],
  ["core-delete-use-case-interface", (entity) => entity.names.deleteUseCaseInterface],
  ["core-delete-use-case", (entity) => entity.names.deleteUseCase],
  ["core-tombstone-model", (entity) => entity.typeName],
  ["core-restore-command", (entity) => entity.names.restoreCommand],
  ["core-restore-command-validator", (entity) => entity.names.restoreCommandValidator],
  ["core-restore-gateway", (entity) => entity.names.restoreGateway],
  ["core-restore-use-case-interface", (entity) => entity.names.restoreUseCaseInterface],
  ["core-restore-use-case", (entity) => entity.names.restoreUseCase],
  ["core-get-deleted-by-id-query", (entity) => entity.names.getDeletedByIdQuery],
  ["core-get-deleted-by-id-query-validator", (entity) => entity.names.getDeletedByIdQueryValidator],
  ["core-get-deleted-by-id-gateway", (entity) => entity.names.getDeletedByIdGateway],
  ["core-get-deleted-by-id-use-case-interface", (entity) => entity.names.getDeletedByIdUseCaseInterface],
  ["core-get-deleted-by-id-use-case", (entity) => entity.names.getDeletedByIdUseCase],
  ["core-get-deleted-page-query", (entity) => entity.names.getDeletedPageQuery],
  ["core-get-deleted-page-query-validator", (entity) => entity.names.getDeletedPageQueryValidator],
  ["core-get-deleted-page-gateway", (entity) => entity.names.getDeletedPageGateway],
  ["core-get-deleted-page-use-case-interface", (entity) => entity.names.getDeletedPageUseCaseInterface],
  ["core-get-deleted-page-use-case", (entity) => entity.names.getDeletedPageUseCase],
];

/** The UnitTest.Core files of one entity, in producer order. */
const ENTITY_TEST_FILES: readonly (readonly [string, (entity: DotNetEntityTemplateModel) => string])[] = [
  ["core-create-use-case-test", (entity) => entity.names.createUseCaseTests],
  ["core-get-by-id-use-case-test", (entity) => entity.names.getByIdUseCaseTests],
  ["core-get-page-use-case-test", (entity) => entity.names.getPageUseCaseTests],
  ["core-update-use-case-test", (entity) => entity.names.updateUseCaseTests],
  ["core-patch-use-case-test", (entity) => entity.names.patchUseCaseTests],
  ["core-delete-use-case-test", (entity) => entity.names.deleteUseCaseTests],
  ["core-restore-use-case-test", (entity) => entity.names.restoreUseCaseTests],
  ["core-get-deleted-by-id-use-case-test", (entity) => entity.names.getDeletedByIdUseCaseTests],
  ["core-get-deleted-page-use-case-test", (entity) => entity.names.getDeletedPageUseCaseTests],
];

/** The Core files of one relationship, in producer order. */
const SUB_RESOURCE_CORE_FILES: readonly (readonly [string, (subResource: DotNetSubResourceTemplateModel) => string])[] = [
  ["core-get-page-by-parent-query", ({ names }) => names.query],
  ["core-get-page-by-parent-query-validator", ({ names }) => names.queryValidator],
  ["core-get-page-by-parent-use-case-interface", ({ names }) => names.useCaseInterface],
  ["core-get-page-by-parent-use-case", ({ names }) => names.useCase],
];

/** The UnitTest.Core files of one relationship, in producer order. */
const SUB_RESOURCE_TEST_FILES: typeof SUB_RESOURCE_CORE_FILES = [
  ["core-get-page-by-parent-use-case-test", ({ names }) => names.useCaseTests],
];

export class DotNetCleanArchitectureCoreArtifactProducer
  implements GenerationArtifactProducer {

  public readonly profileId = "dotnet-clean-architecture";
  public readonly moduleId = "core";

  public constructor(
    private readonly transformer: DotNetApplicationTransformer =
      new DotNetApplicationTransformer(),
  ) {}

  public produce(
    request: GenerationRequest,
  ): readonly TemplateInvocation[] {
    const application = this.transformer.transform(request.application);
    const projectNamespace = `${application.rootNamespace}.Core`;
    const commonsModel = {
      namespace: application.commonsNamespace,
      validationMessageKey: VALIDATION_MESSAGE_KEY,
      validationDefaultMessage: VALIDATION_DEFAULT_MESSAGE,
    };
    const sharedInvocations = (templateIds: readonly string[]): readonly TemplateInvocation[] =>
      templateIds.map((templateId) => ({ templateId, model: application.core, outputVariables: {} }));
    const entityInvocations = (
      files: typeof ENTITY_CORE_FILES,
    ): readonly TemplateInvocation[] =>
      application.entities.flatMap((entity) => files.map(([templateId, className]) => ({
        templateId,
        model: entity,
        outputVariables: { featureName: entity.featureName, className: className(entity) },
      })));
    const subResourceInvocations = (files: typeof SUB_RESOURCE_CORE_FILES): readonly TemplateInvocation[] =>
      application.entities.flatMap((entity) => entity.subResources.flatMap((subResource) =>
        files.map(([templateId, className]) => ({
          templateId,
          model: subResource,
          outputVariables: { featureName: entity.featureName, className: className(subResource) },
        }))));

    return [
      {
        templateId: "core-project",
        // RootNamespace and AssemblyName are the same value.
        model: { rootNamespace: projectNamespace, assemblyName: projectNamespace },
        outputVariables: {},
      },
      { templateId: "core-exception", model: commonsModel, outputVariables: {} },
      { templateId: "core-field-violation", model: commonsModel, outputVariables: {} },
      { templateId: "core-validation-exception", model: commonsModel, outputVariables: {} },
      { templateId: "core-not-found-exception", model: commonsModel, outputVariables: {} },
      { templateId: "core-conflict-exception", model: commonsModel, outputVariables: {} },
      ...(application.core.timeNamespace && application.entities.some((entity) => entity.audited)
        ? [{
          templateId: "core-clock",
          model: application.core,
          outputVariables: {},
        }]
        : []),
      ...sharedInvocations(SHARED_CORE_TEMPLATE_IDS),
      ...entityInvocations(ENTITY_CORE_FILES),
      ...subResourceInvocations(SUB_RESOURCE_CORE_FILES),
      {
        templateId: "core-unit-test-project",
        model: {
          rootNamespace: application.unitTestRootNamespace,
          assemblyName: application.unitTestRootNamespace,
          packageReferences: UNIT_TEST_PACKAGE_REFERENCES,
          projectReferences: [CORE_PROJECT_REFERENCE],
        },
        outputVariables: {},
      },
      ...sharedInvocations(SHARED_TEST_TEMPLATE_IDS),
      ...entityInvocations(ENTITY_TEST_FILES),
      ...subResourceInvocations(SUB_RESOURCE_TEST_FILES),
    ];
  }
}
