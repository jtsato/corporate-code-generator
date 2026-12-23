import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import type {
  DotNetEntityTemplateModel,
  DotNetProviderTestGuardsTemplateModel,
  DotNetRelationshipGuardTestTemplateModel,
} from "../model/DotNetTemplateModels.js";
import { toTableName } from "../naming/DatabaseNames.js";
import {
  EFCORE_INFRA_PACKAGE_REFERENCES,
  EFCORE_INTEGRATION_TEST_PACKAGE_REFERENCES,
  INTEGRATION_TEST_PACKAGE_REFERENCES,
} from "../platform/DotNetPlatform.js";
import { instantTests, pageOrder } from "../rules/PageOrderRules.js";
import { DotNetApplicationTransformer, hasRaceTests } from "../transformers/DotNetApplicationTransformer.js";
import { persistenceOf, RACE_TEST_CONNECTION_VARIABLE } from "../options/PersistenceOption.js";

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

const EFCORE_SHARED_TEST_TEMPLATE_IDS: readonly string[] = [
  "infra-persistence-in-memory-filter-test",
  "infra-persistence-in-memory-sort-test",
  "infra-persistence-efcore-test-database",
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
  ["infra-persistence-restore-provider", (entity) => entity.names.restoreProvider],
  ["infra-persistence-get-deleted-by-id-provider", (entity) => entity.names.getDeletedByIdProvider],
  ["infra-persistence-get-deleted-page-provider", (entity) => entity.names.getDeletedPageProvider],
];

/** The IntegrationTest.Infra.Persistence files of one entity, in producer order. */
const ENTITY_TEST_FILES: EntityFiles = [
  ["infra-persistence-create-provider-test", (entity) => entity.names.createProviderTests],
  ["infra-persistence-get-by-id-provider-test", (entity) => entity.names.getByIdProviderTests],
  ["infra-persistence-get-page-provider-test", (entity) => entity.names.getPageProviderTests],
  ["infra-persistence-update-provider-test", (entity) => entity.names.updateProviderTests],
  ["infra-persistence-delete-provider-test", (entity) => entity.names.deleteProviderTests],
  ["infra-persistence-restore-provider-test", (entity) => entity.names.restoreProviderTests],
  ["infra-persistence-get-deleted-by-id-provider-test", (entity) => entity.names.getDeletedByIdProviderTests],
  ["infra-persistence-get-deleted-page-provider-test", (entity) => entity.names.getDeletedPageProviderTests],
];

const GUARDED_CHILD_TEMPLATE_IDS: ReadonlyMap<string, string> = new Map([
  ["infra-persistence-create-provider", "infra-persistence-guarded-create-provider"],
  ["infra-persistence-update-provider", "infra-persistence-guarded-update-provider"],
  ["infra-persistence-restore-provider", "infra-persistence-guarded-restore-provider"],
]);

const GUARDED_PARENT_TEMPLATE_IDS: ReadonlyMap<string, string> = new Map([
  ["infra-persistence-delete-provider", "infra-persistence-guarded-delete-provider"],
]);

const NO_TEST_GUARDS: DotNetProviderTestGuardsTemplateModel = {
  parentStores: [],
  writeUsings: [],
  writeArguments: "",
  deleteUsings: [],
  deleteArguments: "",
};

/** The template of a provider: a child's writes and a parent's deletion check the relationship inside the gate (ADR-135). */
function providerTemplateId(templateId: string, { guards }: DotNetEntityTemplateModel): string {
  const isChild = guards !== undefined && guards.parentChecks.length > 0;
  const isParent = guards !== undefined && guards.childChecks.length > 0;

  return (isChild ? GUARDED_CHILD_TEMPLATE_IDS.get(templateId) : undefined)
    ?? (isParent ? GUARDED_PARENT_TEMPLATE_IDS.get(templateId) : undefined)
    ?? templateId;
}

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
    const persistence = persistenceOf(request);
    const application = this.transformer.transform(request.application, persistence);
    const entityModel = (entity: DotNetEntityTemplateModel): object => ({
      ...entity,
      testGuards: entity.guards?.tests ?? NO_TEST_GUARDS,
      pageOrder: pageOrder(persistence, entity.identifier.type),
      instantTests: instantTests(
        persistence,
        entity.identifier.name,
        entity.page.filterFields,
        entity.sampleInitializers,
        entity.page.secondSampleInitializers,
      ),
      databaseInitializer: (entity.guards?.tests.ancestorRecords ?? []).length > 0 ? `InitializeWithParentsOf${entity.typeName}Async` : "InitializeAsync",
      repositoryFactory: persistence === "efcore" ? "Repository()" : `new ${entity.names.repository}()`,
      ...(persistence === "efcore"
        ? {
          repositoryTestMode: "efcore" as const,
          repositoryTestCommonsNamespace: `${application.integrationTestRootNamespace}.Commons`,
        }
        : {}),
    });
    const sharedInvocations = (templateIds: readonly string[]): readonly TemplateInvocation[] =>
      templateIds.map((templateId) => ({
        templateId,
        model: application.infraPersistence,
        outputVariables: {},
      }));
    const { transaction } = application.infraPersistence;
    const transactionInvocations = (file: "transaction" | "transaction-test"): readonly TemplateInvocation[] =>
      transaction === undefined ? [] : [{
        ...(persistence === "efcore"
          ? { templateId: `infra-persistence-efcore-${file}`, model: { ...transaction, ...databaseReference } }
          : { templateId: `infra-persistence-${file}`, model: transaction }),
        outputVariables: { className: transaction.typeName },
      }];
    const entityInvocations = (files: EntityFiles): readonly TemplateInvocation[] =>
      application.entities.flatMap((entity) => files.map(([templateId, className]) => {
        const invocationModel = (): object => {
          if (templateId.endsWith("-test") || templateId.includes("provider-test")) {
            return entityModel(entity);
          }

          if (persistence === "efcore" && templateId === "infra-persistence-repository") {
            return {
              ...entity,
              efCoreDbContextNamespace: dbContextModel.namespace,
              efCoreDbContextType: dbContextModel.typeName,
              rowLock: {
                table: toTableName(entity.featureName),
                column: entity.identifier.name,
                parameter: entity.identifier.type === "DateTimeOffset" ? "id.UtcDateTime" : "id",
                order: entity.identifier.type === "string" ? "StringComparer.Ordinal" : "",
              },
            };
          }

          return entity;
        };
        const invocationTemplateId = persistence === "efcore" && templateId === "infra-persistence-repository"
          ? "infra-persistence-efcore-repository"
          : providerTemplateId(templateId, entity);

        return {
          templateId: invocationTemplateId,
          model: invocationModel(),
          outputVariables: { featureName: entity.featureName, className: className(entity) },
        };
      }));

    const sourceEntities = request.application.entities;
    const testDatabaseNamespace = `${application.integrationTestRootNamespace}.Commons`;
    const seeded = application.entities.filter(({ guards }) => (guards?.tests.ancestorRecords ?? []).length > 0);
    const dbContextModel = {
      namespace: `${application.infraPersistenceRootNamespace}.Database`,
      testNamespace: testDatabaseNamespace,
      typeName: "ApplicationDbContext",
      transactions: transaction === undefined ? [] : [transaction],
      seedUsings: [...new Set(seeded.flatMap(({ guards }) => (guards?.tests.ancestorRecords ?? []).map(({ modelsNamespace }) => modelsNamespace)))],
      seeds: seeded.map(({ typeName, guards }) => ({ typeName, records: guards?.tests.ancestorRecords })),
      repositories: application.entities.map((entity) => ({
        namespace: entity.namespaces.persistenceRepositories,
        typeName: entity.names.repository,
      })),
      entities: application.entities.map((entity) => {
        const source = sourceEntities.find((candidate) => candidate.name === entity.name);
        const attributes = source?.attributes ?? [];
        const uniqueGroups = (source?.uniqueGroups ?? []).map((group) => group.map((name) =>
          entity.properties.find((property) => property.jsonName === name)?.name ?? name));

        return {
          typeName: entity.names.persistenceEntity,
          namespace: entity.namespaces.persistenceModels,
          dbSetName: entity.featureName,
          tableName: toTableName(entity.featureName),
          audited: entity.audited,
          identifier: entity.identifier.name,
          properties: entity.properties.map((property) => ({
            name: property.name,
            primitiveType: property.primitiveType,
            required: property.required,
            unique: attributes.some((attribute) => attribute.name === property.jsonName && attribute.unique === true),
          })),
          uniqueGroups,
          foreignKeys: entity.guards?.foreignKeys ?? [],
        };
      }),
    };

    // The efcore tests of the rules need the database they run on.
    const databaseReference = {
      efCoreDbContextNamespace: dbContextModel.namespace,
      efCoreDbContextType: dbContextModel.typeName,
      testDatabaseNamespace,
    };
    const guardTestInvocations = (templateId: string, className: (names: DotNetRelationshipGuardTestTemplateModel["names"]) => string): readonly TemplateInvocation[] =>
      application.entities.flatMap((entity) => (entity.guardTests ?? []).map((guardTest) => ({
        templateId,
        model: { ...guardTest, ...(persistence === "efcore" ? databaseReference : {}), namespaces: entity.namespaces },
        outputVariables: { featureName: entity.featureName, className: className(guardTest.names) },
      })));

    return [
      {
        templateId: persistence === "efcore" ? "infra-persistence-efcore-project" : "infra-persistence-project",
        // RootNamespace and AssemblyName are the same value.
        model: {
          rootNamespace: application.infraPersistenceRootNamespace,
          assemblyName: application.infraPersistenceRootNamespace,
          ...(persistence === "efcore" ? { packageReferences: EFCORE_INFRA_PACKAGE_REFERENCES } : {}),
          projectReferences: [CORE_PROJECT_REFERENCE],
        },
        outputVariables: {},
      },
      ...(persistence === "efcore"
        ? [
          ...sharedInvocations(SHARED_INFRA_TEMPLATE_IDS),
          { templateId: "infra-persistence-efcore-db-context", model: dbContextModel, outputVariables: {} },
        ]
        : sharedInvocations(SHARED_INFRA_TEMPLATE_IDS)),
      ...transactionInvocations("transaction"),
      ...entityInvocations(ENTITY_INFRA_FILES),
      {
        templateId: "infra-persistence-integration-test-project",
        model: {
          rootNamespace: application.integrationTestRootNamespace,
          assemblyName: application.integrationTestRootNamespace,
          packageReferences: persistence === "efcore"
            ? EFCORE_INTEGRATION_TEST_PACKAGE_REFERENCES
            : INTEGRATION_TEST_PACKAGE_REFERENCES,
          projectReferences: [INFRA_PERSISTENCE_PROJECT_REFERENCE],
        },
        outputVariables: {},
      },
      ...(persistence === "efcore"
        ? [...sharedInvocations(EFCORE_SHARED_TEST_TEMPLATE_IDS.slice(0, 2)),
          { templateId: "infra-persistence-efcore-test-database", model: dbContextModel, outputVariables: {} }]
        : sharedInvocations(SHARED_TEST_TEMPLATE_IDS)),
      ...transactionInvocations("transaction-test"),
      ...entityInvocations(ENTITY_TEST_FILES),
      ...(persistence === "efcore"
        ? [
          ...guardTestInvocations("infra-persistence-efcore-relationship-guard-test", ({ providerTests }) => providerTests),
          ...guardTestInvocations("infra-persistence-efcore-relationship-race-test", ({ raceTests }) => raceTests),
          ...(hasRaceTests(application)
            ? [{
              templateId: "infra-persistence-efcore-race-database",
              model: {
                ...dbContextModel,
                exceptionsNamespace: application.commonsNamespace,
                connectionVariable: RACE_TEST_CONNECTION_VARIABLE,
                // Only an audited application has a clock.
                clockNamespaces: application.entities.filter(({ audited }) => audited).slice(0, 1).map(({ namespaces }) => namespaces.commonsTime),
              },
              outputVariables: {},
            }]
            : []),
        ]
        : guardTestInvocations("infra-persistence-relationship-guard-test", ({ providerTests }) => providerTests)),
    ];
  }
}
