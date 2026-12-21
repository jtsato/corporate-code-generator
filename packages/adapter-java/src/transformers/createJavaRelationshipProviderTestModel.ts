import type { ApplicationModel, Attribute, Entity, PrimitiveType } from "@corporate-code-generator/core";
import { JavaTestFixtureValueResolver } from "../fixtures/JavaTestFixtureValueResolver.js";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import type {
  JavaEntityRelationshipPersistenceModel,
  JavaRelationshipProviderTestRelationshipModel,
  JavaRelationshipProviderTestTemplateModel,
  JavaRelationshipSqlRowModel,
  JavaRelationshipTestConstantModel,
} from "../model/JavaRelationshipPersistenceTemplateModel.js";
import { toJavaConstantName } from "../naming/JavaConstantName.js";
import { toJavaDatabaseColumnName } from "../naming/JavaDatabaseColumnName.js";
import { toJavaDatabaseTableName } from "../naming/JavaDatabaseTableName.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { javaDeletedParentMessageKey } from "../rules/JavaRelationshipMessagePlan.js";
import { JavaTypeResolver } from "../types/JavaTypeResolver.js";
import { planJavaRelationshipNames, type JavaRelationshipName } from "../validation/JavaRelationshipNamingPlan.js";

const quotedSqlTypes: ReadonlySet<PrimitiveType> = new Set<PrimitiveType>(["string", "uuid", "date", "datetime"]);
const AUDIT_TIMESTAMP = "'2026-01-15 10:30:00'";
const DELETED_TIMESTAMP = "'2026-01-15 10:30:00+00:00'";
const ROLES = ["active", "spare", "deleted", "unknown"] as const;
type Role = (typeof ROLES)[number];

interface FixtureValue {
  readonly javaExpression: string;
  readonly sqlLiteral: string;
  readonly raw: string;
}

/** Fixtures for each attribute of an entity; the occurrence counter is per type so same-typed values differ. */
function attributeFixtures(entity: Entity, base: number, resolver: JavaTestFixtureValueResolver): ReadonlyMap<string, FixtureValue> {
  const counts = new Map<PrimitiveType, number>();
  return new Map(entity.attributes.map((attribute: Attribute) => {
    const occurrence = base + (counts.get(attribute.type) ?? 0);
    counts.set(attribute.type, (counts.get(attribute.type) ?? 0) + 1);
    const value = resolver.resolve(attribute.type, occurrence);
    const raw = value.jsonLiteral.replaceAll('"', "");
    return [attribute.name, { javaExpression: value.javaExpression, sqlLiteral: quotedSqlTypes.has(attribute.type) ? `'${raw}'` : raw, raw }] as const;
  }));
}

function identifierOf(entity: Entity): Attribute {
  return entity.attributes.find((attribute) => attribute.identifier)!;
}

interface RoleRows {
  readonly rows: JavaRelationshipSqlRowModel[];
  readonly ids: Map<string, Map<Role, FixtureValue>>;
}

/**
 * Seed rows for every parent entity reachable from the entity: an active row, a
 * spare active row and a deleted row each, parents first. The unknown role has an
 * identifier but no row.
 */
function seedParents(application: ApplicationModel, entity: Entity, names: readonly JavaRelationshipName[], resolver: JavaTestFixtureValueResolver): RoleRows {
  const rows: JavaRelationshipSqlRowModel[] = [];
  const ids = new Map<string, Map<Role, FixtureValue>>();
  const visit = (target: Entity): void => {
    if (ids.has(target.name)) return;
    const targetIndex = application.entities.indexOf(application.entities.find((candidate) => candidate.name === target.name)!);
    const targetNames = names.filter((name) => name.entityIndex === targetIndex);
    for (const relationship of target.relationships ?? []) visit(relationship.target);
    const ordinal = ids.size;
    const roleIds = new Map<Role, FixtureValue>();
    ids.set(target.name, roleIds);
    ROLES.forEach((role, roleIndex) => {
      const fixtures = attributeFixtures(target, 40 + ordinal * 20 + roleIndex * 5, resolver);
      roleIds.set(role, fixtures.get(identifierOf(target).name)!);
      if (role === "unknown") return;
      const columns = [
        ...target.attributes.map((attribute) => ({ columnName: toJavaDatabaseColumnName(attribute.name), sqlLiteral: fixtures.get(attribute.name)!.sqlLiteral })),
        ...(target.audited === true ? [{ columnName: "created_at", sqlLiteral: AUDIT_TIMESTAMP }, { columnName: "updated_at", sqlLiteral: AUDIT_TIMESTAMP }] : []),
        ...targetNames.map((name) => ({ columnName: name.column, sqlLiteral: ids.get(name.targetEntityName)!.get("active")!.sqlLiteral })),
        ...(role === "deleted"
          ? [{ columnName: "deleted_at", sqlLiteral: DELETED_TIMESTAMP }, { columnName: "deletion_scope", sqlLiteral: `'${fixtures.get(identifierOf(target).name)!.raw}'` }]
          : [{ columnName: "deletion_scope", sqlLiteral: "'ACTIVE'" }]),
      ];
      rows.push({ tableName: toJavaDatabaseTableName(target.name, target.plural), columns });
    });
  };
  for (const relationship of entity.relationships ?? []) visit(relationship.target);
  return { rows, ids };
}

/** Test model for a relationship-bearing entity: seeded parents, commands and the scenarios that exercise them. */
export function createJavaRelationshipProviderTestModel(
  application: ApplicationModel,
  entityIndex: number,
  namespace: string,
  models: readonly JavaEntityRelationshipPersistenceModel[],
): JavaRelationshipProviderTestTemplateModel {
  const entity = application.entities[entityIndex]!;
  const model = models[entityIndex]!;
  const resolver = new JavaTestFixtureValueResolver();
  const typeResolver = new JavaTypeResolver();
  const names = planJavaRelationshipNames(application).relationships;
  const entityType = toJavaTypeName(entity.name);
  const domainName = toJavaPackageSegment(entity.name);
  const identifier = identifierOf(entity);
  const imports = new JavaImportCollector();
  for (const type of [
    `${namespace}.core.common.exception.ConflictException`,
    `${namespace}.core.common.exception.NotFoundException`,
    `${namespace}.core.common.filter.FilterCondition`,
    `${namespace}.core.common.filter.FilterExpression`,
    `${namespace}.core.common.filter.FilterGroup`,
    `${namespace}.core.common.filter.FilterOperator`,
    `${namespace}.core.common.paging.PageRequest`,
    `${namespace}.core.common.paging.PageResult`,
    `${namespace}.core.domains.${domainName}.model.${entityType}`,
    `${namespace}.core.domains.${domainName}.usecase.create.Create${entityType}Command`,
    `${namespace}.core.domains.${domainName}.usecase.update.Update${entityType}Command`,
    `${namespace}.core.domains.${domainName}.usecase.patch.Patch${entityType}Command`,
    `${namespace}.infra.database.domains.${domainName}.repository.${entityType}Repository`,
    "java.util.List",
    "org.junit.jupiter.api.Test",
    "org.springframework.beans.factory.annotation.Autowired",
    "org.springframework.context.annotation.Import",
    "org.springframework.test.context.jdbc.Sql",
  ]) imports.add(type);
  const auditedTimeProvider = entity.audited === true;
  if (auditedTimeProvider) imports.add(`${namespace}.core.common.time.GetLocalDateTimeImpl`);

  const constants: JavaRelationshipTestConstantModel[] = [];
  const ownConstant = (set: string, attribute: Attribute, fixture: FixtureValue): string => {
    const javaType = typeResolver.resolve(attribute.type);
    imports.add(javaType.import);
    const name = toJavaConstantName(`${set}_${entity.name}_${attribute.name}`);
    constants.push({ type: javaType.name, name, javaExpression: fixture.javaExpression });
    return name;
  };
  const sets = (["seeded", "created", "updated"] as const).map((set, index) => {
    const fixtures = attributeFixtures(entity, index * 10, resolver);
    return new Map(entity.attributes.map((attribute) => [attribute.name, ownConstant(set, attribute, fixtures.get(attribute.name)!)] as const));
  });
  const [seeded, created, updated] = sets as [Map<string, string>, Map<string, string>, Map<string, string>];
  const seededOwn = attributeFixtures(entity, 0, resolver);

  for (const parent of model.parents) {
    if (parent.identifierPrimitiveType === "boolean") {
      throw new Error(`Cannot generate relationship persistence tests for '${entity.name}': target '${parent.targetEntityName}' has a boolean identifier, which cannot provide distinct seed rows.`);
    }
  }
  const parents = seedParents(application, entity, names, resolver);
  const targetNames = [...new Set(model.parents.map((parent) => parent.targetEntityName))];
  const parentConstants = new Map<string, Map<Role, string>>();
  for (const targetName of targetNames) {
    const target = application.entities.find((candidate) => candidate.name === targetName)!;
    const targetIdentifier = identifierOf(target);
    const javaType = typeResolver.resolve(targetIdentifier.type);
    imports.add(javaType.import);
    const roleConstants = new Map<Role, string>();
    for (const role of ROLES) {
      const name = toJavaConstantName(`${role}_${target.name}_${targetIdentifier.name}`);
      constants.push({ type: javaType.name, name, javaExpression: parents.ids.get(targetName)!.get(role)!.javaExpression });
      roleConstants.set(role, name);
    }
    parentConstants.set(targetName, roleConstants);
  }

  const nonIdentifiers = entity.attributes.filter((attribute) => !attribute.identifier);
  const parentRef = (property: string, role: Role | "none"): string => {
    if (role === "none") return "null";
    return parentConstants.get(model.parents.find((parent) => parent.property === property)!.targetEntityName)!.get(role)!;
  };
  const commandArguments = (ids: string, values: ReadonlyMap<string, string>, roleOf: (property: string) => Role | "none"): readonly string[] => [
    ids,
    ...nonIdentifiers.map((attribute) => values.get(attribute.name)!),
    ...model.parents.map((parent) => parentRef(parent.property, roleOf(parent.property))),
  ];
  const createArguments = commandArguments(created.get(identifier.name)!, created, () => "active");
  const updateArguments = commandArguments(seeded.get(identifier.name)!, updated, () => "spare");
  const patchArguments = (provided: (property: string) => readonly [Role | "none", boolean], attributeProvided: (name: string) => boolean): readonly string[] => [
    seeded.get(identifier.name)!,
    ...nonIdentifiers.flatMap((attribute) => (attributeProvided(attribute.name) ? [updated.get(attribute.name)!, "true"] : ["null", "false"])),
    ...model.parents.flatMap((parent) => {
      const [role, flag] = provided(parent.property);
      return [parentRef(parent.property, role), String(flag)];
    }),
  ];
  const none = (): readonly [Role | "none", boolean] => ["none", false];

  const relationships: JavaRelationshipProviderTestRelationshipModel[] = model.parents.map((parent) => {
    const targetDomain = toJavaPackageSegment(parent.targetEntityName);
    const roleConstants = parentConstants.get(parent.targetEntityName)!;
    return {
      property: parent.property,
      suffix: toJavaTypeName(parent.property),
      accessorName: `get${toJavaTypeName(parent.property)}`,
      parentIdentifierAccessorName: `get${toJavaTypeName(parent.identifierName)}`,
      optional: parent.nullable,
      targetProviderType: `${parent.targetType}GatewayProvider`,
      targetProviderFieldName: toJavaFieldName(`${parent.targetType}GatewayProvider`),
      targetType: parent.targetType,
      targetDomainName: targetDomain,
      filterField: parent.commandProperty,
      activeParentConstant: roleConstants.get("active")!,
      spareParentConstant: roleConstants.get("spare")!,
      createWithMissingParentArguments: commandArguments(created.get(identifier.name)!, created, (property) => (property === parent.property ? "unknown" : "active")),
      createWithDeletedParentArguments: commandArguments(created.get(identifier.name)!, created, (property) => (property === parent.property ? "deleted" : "active")),
      createWithSpareParentArguments: commandArguments(created.get(identifier.name)!, created, (property) => (property === parent.property ? "spare" : "active")),
      foreignKeyColumn: parent.column,
      parentTable: parent.targetTable,
      parentIdentifierColumn: toJavaDatabaseColumnName(parent.identifierName),
      ...(parent.nullable ? { createWithoutParentArguments: commandArguments(created.get(identifier.name)!, created, (property) => (property === parent.property ? "none" : "active")) } : {}),
      patchParentArguments: patchArguments((property) => (property === parent.property ? ["spare", true] : none()), () => false),
      ...(parent.nullable ? { patchRemoveParentArguments: patchArguments((property) => (property === parent.property ? ["none", true] : none()), () => false) } : {}),
      deletedParentMessageKey: javaDeletedParentMessageKey(entity.name, parent.property),
    };
  });

  const firstAttribute = nonIdentifiers[0];
  const ownRow: JavaRelationshipSqlRowModel = {
    tableName: toJavaDatabaseTableName(entity.name, entity.plural),
    columns: [
      ...entity.attributes.map((attribute) => ({ columnName: toJavaDatabaseColumnName(attribute.name), sqlLiteral: seededOwn.get(attribute.name)!.sqlLiteral })),
      ...(entity.audited === true ? [{ columnName: "created_at", sqlLiteral: AUDIT_TIMESTAMP }, { columnName: "updated_at", sqlLiteral: AUDIT_TIMESTAMP }] : []),
      ...model.parents.map((parent) => ({ columnName: parent.column, sqlLiteral: parents.ids.get(parent.targetEntityName)!.get("active")!.sqlLiteral })),
      { columnName: "deletion_scope", sqlLiteral: "'ACTIVE'" },
    ],
  };

  const targetProviders = targetNames.map((targetName) => {
    const type = `${toJavaTypeName(targetName)}GatewayProvider`;
    imports.add(`${namespace}.infra.database.domains.${toJavaPackageSegment(targetName)}.${type}`);
    return { type, fieldName: toJavaFieldName(type) };
  });
  const providerType = `${entityType}GatewayProvider`;

  return {
    packageName: `${namespace}.infra.database.domains.${domainName}`,
    imports: imports.values(),
    className: `${providerType}Tests`,
    providerType,
    providerFieldName: toJavaFieldName(providerType),
    repositoryType: `${entityType}Repository`,
    repositoryFieldName: toJavaFieldName(`${entityType}Repository`),
    entityType,
    domainVariableName: toJavaFieldName(entityType),
    identifierAccessorName: `get${toJavaTypeName(identifier.name)}`,
    constants,
    importedTypes: [],
    targetProviders,
    sqlRows: [...parents.rows, ownRow],
    seededIdentifierConstantName: seeded.get(identifier.name)!,
    createdIdentifierConstantName: created.get(identifier.name)!,
    createCommandType: `Create${entityType}Command`,
    updateCommandType: `Update${entityType}Command`,
    patchCommandType: `Patch${entityType}Command`,
    createArguments,
    updateArguments,
    ...(firstAttribute === undefined ? {} : {
      patchKeepArguments: patchArguments(none, (name) => name === firstAttribute.name),
      keptAttribute: { accessorName: `get${toJavaTypeName(firstAttribute.name)}`, expectedConstantName: updated.get(firstAttribute.name)! },
      updatedAttribute: { accessorName: `get${toJavaTypeName(firstAttribute.name)}`, expectedConstantName: updated.get(firstAttribute.name)! },
    }),
    relationships,
    tableName: toJavaDatabaseTableName(entity.name, entity.plural),
    cleanupTables: [...new Set([ownRow, ...[...parents.rows].reverse()].map((row) => row.tableName))],
    auditedTimeProvider,
  };
}

const CONCURRENCY_IMPORTS = [
  "java.util.concurrent.CyclicBarrier",
  "java.util.concurrent.ExecutorService",
  "java.util.concurrent.Executors",
  "java.util.concurrent.Future",
  "java.util.concurrent.TimeUnit",
  "javax.sql.DataSource",
  "org.junit.jupiter.api.BeforeEach",
  "org.springframework.core.io.ClassPathResource",
  "org.springframework.jdbc.core.JdbcTemplate",
  "org.springframework.jdbc.datasource.init.ResourceDatabasePopulator",
  "org.springframework.test.jdbc.JdbcTestUtils",
  "org.springframework.transaction.annotation.Propagation",
  "org.springframework.transaction.annotation.Transactional",
];

/** The concurrency variant of the container test: same wiring, plus the pieces that run two calls at once. */
export function createJavaRelationshipConcurrencyTestModel(
  slice: JavaRelationshipProviderTestTemplateModel,
  containerImage: string,
  profileId: string,
): JavaRelationshipProviderTestTemplateModel & { readonly containerImage: string; readonly profileId: string } {
  const container = createJavaRelationshipIntegrationTestModel(slice, containerImage, profileId);
  const imports = new JavaImportCollector();
  for (const candidate of [...container.imports, ...CONCURRENCY_IMPORTS]) {
    if (candidate === "org.springframework.test.context.jdbc.Sql") continue;
    imports.add(candidate);
  }
  return { ...container, imports: imports.values(), className: `${slice.providerType}ConcurrencyIT` };
}

const SLICE_ONLY_IMPORT_SUFFIXES = [".FilterCondition", ".FilterExpression", ".FilterGroup", ".FilterOperator", ".PageRequest", ".PageResult"];

/** The container variant reuses the slice fixtures and seed script, and adds the Testcontainers wiring. */
export function createJavaRelationshipIntegrationTestModel(
  slice: JavaRelationshipProviderTestTemplateModel,
  containerImage: string,
  profileId: string,
): JavaRelationshipProviderTestTemplateModel & { readonly containerImage: string; readonly profileId: string } {
  const imports = new JavaImportCollector();
  for (const candidate of slice.imports) {
    if (SLICE_ONLY_IMPORT_SUFFIXES.some((suffix) => candidate.endsWith(suffix))) continue;
    imports.add(candidate);
  }
  imports.add("org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase");
  imports.add("org.springframework.test.context.DynamicPropertyRegistry");
  imports.add("org.springframework.test.context.DynamicPropertySource");
  imports.add("org.testcontainers.junit.jupiter.Container");
  imports.add("org.testcontainers.junit.jupiter.Testcontainers");
  imports.add("org.testcontainers.postgresql.PostgreSQLContainer");
  return { ...slice, imports: imports.values(), className: `${slice.providerType}IT`, containerImage, profileId };
}
