import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import type { DotNetEntityTemplateModel } from "../model/DotNetTemplateModels.js";
import {
  WEB_API_FRAMEWORK_REFERENCES,
  WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES,
} from "../platform/DotNetPlatform.js";
import { DotNetApplicationTransformer } from "../transformers/DotNetApplicationTransformer.js";

/** Where EntryPoint.WebApi finds Core, relative to its own project file. */
const CORE_PROJECT_REFERENCE = "../Core/Core.csproj";

/** Where IntegrationTest.EntryPoint.WebApi finds EntryPoint.WebApi, relative to its own project file. */
const WEB_API_PROJECT_REFERENCE = "../../main/EntryPoint.WebApi/EntryPoint.WebApi.csproj";

/** The shared EntryPoint.WebApi files, in producer order: the error contract, the presenters' parsing and the hosting registrations. */
const SHARED_WEB_API_TEMPLATE_IDS: readonly string[] = [
  "web-api-response-status",
  "web-api-response-status-field",
  "web-api-exception-handler",
  "web-api-invariant-text",
  "web-api-date-time-offset-json-converter",
  "web-api-registrations",
  "web-api-filter-value-kind",
  "web-api-filter-field-definition",
  "web-api-filter-parser",
  "web-api-sort-parser",
  "web-api-locale-negotiation",
  "web-api-message-catalog",
];

/** The shared IntegrationTest.EntryPoint.WebApi files, in producer order. */
const SHARED_TEST_TEMPLATE_IDS: readonly string[] = [
  "web-api-test-host",
  "web-api-health-endpoint-test",
  "web-api-exception-handler-test",
  "web-api-date-time-offset-json-converter-test",
  "web-api-locale-negotiation-test",
  "web-api-message-catalog-test",
];

type EntityFiles = readonly (readonly [string, (entity: DotNetEntityTemplateModel) => string])[];

/** The EntryPoint.WebApi files of one entity, in producer order: template id and generated class name. */
const ENTITY_WEB_API_FILES: EntityFiles = [
  ["web-api-create-request", (entity) => entity.names.createRequest],
  ["web-api-update-request", (entity) => entity.names.updateRequest],
  ["web-api-patch-request", (entity) => entity.names.patchRequest],
  ["web-api-response", (entity) => entity.names.response],
  ["web-api-presenter", (entity) => entity.names.presenter],
  ["web-api-endpoints", (entity) => entity.names.endpoints],
  ["web-api-page-response", (entity) => entity.names.pageResponse],
  ["web-api-tombstone-response", (entity) => entity.names.tombstoneResponse],
  ["web-api-tombstone-page-response", (entity) => entity.names.tombstonePageResponse],
];

/** The IntegrationTest.EntryPoint.WebApi files of one entity, in producer order. */
const ENTITY_TEST_FILES: EntityFiles = [
  ["web-api-create-endpoint-test", (entity) => entity.names.createEndpointTests],
  ["web-api-get-by-id-endpoint-test", (entity) => entity.names.getByIdEndpointTests],
  ["web-api-get-page-endpoint-test", (entity) => entity.names.getPageEndpointTests],
  ["web-api-update-endpoint-test", (entity) => entity.names.updateEndpointTests],
  ["web-api-patch-endpoint-test", (entity) => entity.names.patchEndpointTests],
  ["web-api-delete-endpoint-test", (entity) => entity.names.deleteEndpointTests],
  ["web-api-endpoint-gateway-fake", (entity) => entity.names.endpointGatewayFake],
];

export class DotNetCleanArchitectureWebApiArtifactProducer
  implements GenerationArtifactProducer {

  public readonly profileId = "dotnet-clean-architecture";
  public readonly moduleId = "web-api";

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
        model: application.webApi,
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
        templateId: "web-api-project",
        // RootNamespace and AssemblyName are the same value.
        model: {
          rootNamespace: application.webApiRootNamespace,
          assemblyName: application.webApiRootNamespace,
          frameworkReferences: WEB_API_FRAMEWORK_REFERENCES,
          projectReferences: [CORE_PROJECT_REFERENCE],
        },
        outputVariables: {},
      },
      ...sharedInvocations(SHARED_WEB_API_TEMPLATE_IDS),
      ...entityInvocations(ENTITY_WEB_API_FILES),
      {
        templateId: "web-api-integration-test-project",
        model: {
          rootNamespace: application.webApiIntegrationTestRootNamespace,
          assemblyName: application.webApiIntegrationTestRootNamespace,
          packageReferences: WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES,
          projectReferences: [WEB_API_PROJECT_REFERENCE],
        },
        outputVariables: {},
      },
      ...sharedInvocations(SHARED_TEST_TEMPLATE_IDS),
      ...entityInvocations(ENTITY_TEST_FILES),
      ...application.entities.flatMap((entity) => entity.subResources.map((subResource) => ({
        templateId: "web-api-get-page-by-parent-endpoint-test",
        model: subResource,
        outputVariables: { featureName: entity.featureName, className: subResource.names.endpointTests },
      }))),
    ];
  }
}
