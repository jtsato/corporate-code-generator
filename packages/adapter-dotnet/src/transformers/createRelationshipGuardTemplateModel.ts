import type {
  DotNetGuardRepositoryTemplateModel,
  DotNetInitializerTemplateModel,
  DotNetPersistenceTransactionTemplateModel,
  DotNetRelationshipGuardsTemplateModel,
  DotNetRelationshipGuardTestTemplateModel,
  DotNetRequestStepTemplateModel,
} from "../model/DotNetTemplateModels.js";
import { toTableName } from "../naming/DatabaseNames.js";
import { entityTypeNames, PERSISTENCE_TRANSACTION_TYPE_NAME } from "../naming/GeneratedTypeNames.js";
import { collectionPath } from "../naming/RestNames.js";
import { notFoundDefaultMessage, notFoundMessageKey } from "../rules/CoreMessageRules.js";
import { notFoundText, relationshipConflictText } from "../rules/LocalizationRules.js";
import {
  compareChecks,
  deletedParentConflict,
  hasChildrenConflict,
  type RelationshipConflict,
} from "../rules/RelationshipGuardRules.js";
import type { PersistenceOption } from "../options/PersistenceOption.js";
import { lockOrder } from "../rules/RelationshipLockOrderRules.js";
import { foreignKeySteps } from "../rules/RelationshipSchemaRules.js";
import type { ResolvedAttribute, ResolvedEntity, ResolvedRelationship } from "./ResolvedModel.js";

/** A relationship seen from its parent. */
interface Inbound {
  readonly child: ResolvedEntity;
  readonly relationship: ResolvedRelationship;
}

const AUDIT_INITIALIZERS: readonly DotNetInitializerTemplateModel[] = ["CreatedAt", "UpdatedAt"].map((name) => ({
  name,
  value: "new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero)",
}));

/** `CustomerRepository` -> `customerRepository`. */
function fieldName(typeName: string): string {
  return typeName.charAt(0).toLowerCase() + typeName.slice(1);
}

function deletedParentConflictOf(child: ResolvedEntity, { names, target }: ResolvedRelationship): RelationshipConflict {
  return deletedParentConflict(child.typeName, names.property.slice(0, -"Id".length), target.typeName);
}

function hasChildrenConflictOf(child: ResolvedEntity, { target }: ResolvedRelationship): RelationshipConflict {
  return hasChildrenConflict(target.typeName, child.typeName, child.featureName);
}

/** The conflicts the relationships of an entity can raise, each key once. */
export function relationshipConflicts(child: ResolvedEntity): readonly RelationshipConflict[] {
  const conflicts = child.relationships.flatMap((relationship) => [
    hasChildrenConflictOf(child, relationship),
    deletedParentConflictOf(child, relationship),
  ]);

  return [...new Map(conflicts.map((conflict) => [conflict.key, conflict])).values()];
}

/** The gate every guarded provider of the application shares. */
export function persistenceTransaction(rootNamespace: string): DotNetPersistenceTransactionTemplateModel {
  return {
    typeName: PERSISTENCE_TRANSACTION_TYPE_NAME,
    namespace: `${rootNamespace}.Infra.Persistence.Commons.Transactions`,
    testNamespace: `${rootNamespace}.IntegrationTest.Infra.Persistence.Commons.Transactions`,
  };
}

/** The repository method that tells whether an active record points to a parent. */
function lookupName({ names }: ResolvedRelationship): string {
  return `ExistsActiveBy${names.property}Async`;
}

function repositoryOf(rootNamespace: string, entity: ResolvedEntity): DotNetGuardRepositoryTemplateModel {
  const { repository } = entityTypeNames(entity.typeName);

  return {
    typeName: repository,
    field: fieldName(repository),
    namespace: `${rootNamespace}.Infra.Persistence.Domains.${entity.featureName}.Repositories`,
  };
}

function orderedParents(child: ResolvedEntity): readonly ResolvedRelationship[] {
  return [...child.relationships].sort((left, right) => compareChecks(
    { table: toTableName(left.target.featureName), foreignKey: left.names.jsonName },
    { table: toTableName(right.target.featureName), foreignKey: right.names.jsonName },
  ));
}

function orderedChildren(parent: ResolvedEntity, all: readonly ResolvedEntity[]): readonly Inbound[] {
  return all
    .flatMap((child) => child.relationships.map((relationship) => ({ child, relationship })))
    .filter(({ relationship }) => relationship.target === parent)
    .sort((left, right) => compareChecks(
      { table: toTableName(left.child.featureName), foreignKey: left.relationship.names.jsonName },
      { table: toTableName(right.child.featureName), foreignKey: right.relationship.names.jsonName },
    ));
}

/** The C# condition that holds when no active parent has the foreign key `record` carries. */
function missingParent(record: string, { names, target }: ResolvedRelationship): string {
  const { field } = repositoryOf("", target);
  const missing = (identifier: string): string => `await ${field}.FindByIdAsync(${identifier}, cancellationToken) is null`;

  return names.required
    ? missing(`${record}.${names.property}`)
    : `${record}.${names.property} is { } ${names.jsonName} && ${missing(names.jsonName)}`;
}

/** A stored record of the entity, with the timestamps its repository expects from a provider. */
function recordOf(
  entity: ResolvedEntity,
  sampleOf: (member: ResolvedAttribute) => string,
): readonly DotNetInitializerTemplateModel[] {
  return [
    ...entity.members.map((member) => ({ name: member.propertyName, value: sampleOf(member) })),
    ...(entity.entity.audited === true ? AUDIT_INITIALIZERS : []),
  ];
}

/**
 * The checks of an entity's providers, or undefined when it takes part in no
 * relationship and its providers stay the plain ones.
 */
export function relationshipGuards(
  rootNamespace: string,
  entity: ResolvedEntity,
  all: readonly ResolvedEntity[],
  persistence: PersistenceOption,
): DotNetRelationshipGuardsTemplateModel | undefined {
  const parents = orderedParents(entity);
  const children = orderedChildren(entity, all);

  if (parents.length === 0 && children.length === 0) return undefined;

  const parentEntities = [...new Set(parents.map(({ target }) => target))];
  const childEntities = [...new Set(children.map(({ child }) => child))];
  const parentRepositories = parentEntities.map((parent) => repositoryOf(rootNamespace, parent));
  const childRepositories = childEntities.map((child) => repositoryOf(rootNamespace, child));
  const newTransaction = `new ${PERSISTENCE_TRANSACTION_TYPE_NAME}()`;
  const transaction = persistenceTransaction(rootNamespace);
  const parentStores = parentEntities.map((parent) => ({
    repository: repositoryOf(rootNamespace, parent),
    entityType: entityTypeNames(parent.typeName).persistenceEntity,
    modelsNamespace: `${rootNamespace}.Infra.Persistence.Domains.${parent.featureName}.Models`,
    records: [
      recordOf(parent, ({ sampleValue }) => sampleValue),
      recordOf(parent, ({ secondSampleValue }) => secondSampleValue),
    ],
  }));

  // Memory has one gate for every write, and a gate locks no row.
  const locksRows = persistence === "efcore";
  const identifiersOf = (record: string, parent: ResolvedEntity): string =>
    parents.filter(({ target }) => target === parent).map(({ names }) => `${record}.${names.property}`).join(", ");

  return {
    transaction,
    ownLocks: locksRows ? [entity.identifier.propertyName] : [],
    parentLocks: locksRows
      ? lockOrder(all).filter((parent) => parentEntities.includes(parent)).map((parent) => ({
        field: repositoryOf(rootNamespace, parent).field,
        identifiers: identifiersOf("entity", parent),
        restoreIdentifiers: identifiersOf("current", parent),
      }))
      : [],
    parentRepositories,
    parentChecks: parents.map((relationship) => {
      const conflict = deletedParentConflictOf(entity, relationship);

      return {
        condition: missingParent("entity", relationship),
        messageKey: notFoundMessageKey(relationship.target.typeName),
        message: notFoundDefaultMessage(relationship.target.typeName),
        restoreCondition: missingParent("current", relationship),
        restoreMessageKey: conflict.key,
        restoreMessage: conflict.message,
      };
    }),
    childRepositories,
    childChecks: children.map(({ child, relationship }) => {
      const conflict = hasChildrenConflictOf(child, relationship);

      return {
        condition: `await ${repositoryOf(rootNamespace, child).field}.${lookupName(relationship)}(id, cancellationToken)`,
        messageKey: conflict.key,
        message: conflict.message,
      };
    }),
    foreignKeys: entity.relationships.map(({ names, target }) => ({
      property: names.property,
      targetType: entityTypeNames(target.typeName).persistenceEntity,
    })),
    foreignKeyLookups: entity.relationships.map((relationship) => ({
      methodName: lookupName(relationship),
      property: relationship.names.property,
      type: relationship.foreignKey.baseType,
    })),
    tests: locksRows ? {
      parentStores: [],
      ancestorRecords: ancestorsOf(entity).flatMap((ancestor) => [
        recordOf(ancestor, ({ sampleValue }) => sampleValue),
        recordOf(ancestor, ({ secondSampleValue }) => secondSampleValue),
      ].map((initializers) => ({
        entityType: entityTypeNames(ancestor.typeName).persistenceEntity,
        modelsNamespace: `${rootNamespace}.Infra.Persistence.Domains.${ancestor.featureName}.Models`,
        initializers,
      }))),
      writeUsings: parents.length === 0 ? [] : [transaction.namespace, ...parentRepositories.map(({ namespace }) => namespace)],
      writeArguments: parents.length === 0 ? "" : databaseServices(parentRepositories, transaction),
      deleteUsings: children.length === 0 ? [] : [transaction.namespace, ...childRepositories.map(({ namespace }) => namespace)],
      deleteArguments: children.length === 0 ? "" : databaseServices(childRepositories, transaction),
    } : {
      parentStores,
      ...(parents.length === 0 ? { writeUsings: [], writeArguments: "" } : {
        writeUsings: [
          transaction.namespace,
          ...parentStores.flatMap(({ repository, modelsNamespace }) => [repository.namespace, modelsNamespace]),
        ],
        writeArguments: `, ${[...parentRepositories.map(({ field }) => field), newTransaction].join(", ")}`,
      }),
      ...(children.length === 0 ? { deleteUsings: [], deleteArguments: "" } : {
        deleteUsings: [transaction.namespace, ...childRepositories.map(({ namespace }) => namespace)],
        deleteArguments: `, ${[...childRepositories.map(({ typeName }) => `new ${typeName}()`), newTransaction].join(", ")}`,
      }),
    },
  };
}

/** The last arguments of a guarded provider in a test that runs on a database. */
function databaseServices(
  repositories: readonly DotNetGuardRepositoryTemplateModel[],
  transaction: DotNetPersistenceTransactionTemplateModel,
): string {
  return [...repositories, transaction].map(({ typeName }) => `, database.Services.GetRequiredService<${typeName}>()`).join("");
}

/** Whether the sample of a child and the parent under test point to one record of a common parent, which both then lock. */
function sharesAParentRecord(child: ResolvedEntity, parent: ResolvedEntity): boolean {
  return parent.relationships.some((above) => child.relationships.some(({ target, foreignKey }) =>
    target === above.target && foreignKey.sampleValue === above.foreignKey.sampleValue));
}

/** Every entity an entity depends on, those without a parent first. */
function ancestorsOf(entity: ResolvedEntity): readonly ResolvedEntity[] {
  return [...new Set(entity.relationships.flatMap(({ target }) => [...ancestorsOf(target), target]))];
}

/** The SQL an existing database needs for every relationship, one block each. */
export function relationshipSchemaSteps(all: readonly ResolvedEntity[]): readonly (readonly string[])[] {
  return all.flatMap((child) => child.relationships.map(({ names, foreignKey, target }) => foreignKeySteps({
    table: toTableName(child.featureName),
    tableKey: child.identifier.propertyName,
    column: names.property,
    type: foreignKey.baseType,
    required: names.required,
    parentTable: toTableName(target.featureName),
    parentKey: target.identifier.propertyName,
  })));
}

/** A boolean has two values, so a third record cannot differ from both samples where a boolean alone must be unique. */
function hasThirdRecord({ entity }: ResolvedEntity): boolean {
  const booleans = new Set(entity.attributes.filter(({ type }) => type === "boolean").map(({ name }) => name));

  return !entity.attributes.some(({ name, unique, identifier }) => (unique === true || identifier) && booleans.has(name))
    && !(entity.uniqueGroups ?? []).some((group) => group.every((name) => booleans.has(name)));
}

/**
 * The tests of every relationship of an entity. Each one works on a third record
 * of the parent, which no other sample points to, so it can be deleted.
 */
export function relationshipGuardTests(
  rootNamespace: string,
  child: ResolvedEntity,
  all: readonly ResolvedEntity[],
  parentSteps: readonly DotNetRequestStepTemplateModel[],
  localeTag: string,
): readonly DotNetRelationshipGuardTestTemplateModel[] {
  const childRepository = repositoryOf(rootNamespace, child);
  const childRoute = collectionPath(child.typeName, child.featureName);
  const bodyOf = (entity: ResolvedEntity, valueOf: (member: ResolvedAttribute) => string): string =>
    `{${entity.members.map((member) => `"${member.attribute.name}":${valueOf(member)}`).join(",")}}`;

  return child.relationships.filter(({ target }) => hasThirdRecord(target)).map((relationship) => {
    const { names, foreignKey, target } = relationship;
    // Both take part in this relationship, so both have guards.
    // The stores are those of the memory tests; the efcore tests seed their database.
    const guards = relationshipGuards(rootNamespace, child, all, "memory") as DotNetRelationshipGuardsTemplateModel;
    const targetGuards = relationshipGuards(rootNamespace, target, all, "memory") as DotNetRelationshipGuardsTemplateModel;
    const deletedParent = deletedParentConflictOf(child, relationship);
    const hasChildren = hasChildrenConflictOf(child, relationship);
    const targetRoute = collectionPath(target.typeName, target.featureName);
    const isAttribute = (member: ResolvedAttribute): boolean => target.attributes.includes(member);

    return {
      foreignKey: names.property,
      writeServices: databaseServices(guards.parentRepositories, guards.transaction),
      deleteServices: databaseServices(targetGuards.childRepositories, guards.transaction),
      names: {
        providerTests: `${names.operationName}GuardTests`,
        raceTests: `${names.operationName}RaceTests`,
        httpTests: `${names.operationName}HttpRuleTests`,
      },
      sharesAParentRecord: sharesAParentRecord(child, target),
      transaction: guards.transaction,
      child: {
        typeName: child.typeName,
        names: entityTypeNames(child.typeName),
        repository: childRepository,
        identifierValue: child.identifier.sampleValue,
        initializers: recordOf(child, (member) => (member === foreignKey ? member.thirdSampleValue : member.sampleValue)),
        otherInitializers: recordOf(child, ({ sampleValue }) => sampleValue),
        route: childRoute,
        path: `${childRoute}/${child.identifier.routeText}`,
        body: bodyOf(child, (member) => (member === foreignKey ? member.thirdJsonValue : member.jsonValue)),
        otherBody: bodyOf(child, ({ jsonValue }) => jsonValue),
        patchBody: `{"${names.jsonName}":${foreignKey.thirdJsonValue}}`,
        notFoundMessage: notFoundDefaultMessage(child.typeName),
      },
      parent: {
        typeName: target.typeName,
        names: entityTypeNames(target.typeName),
        providersNamespace: `${rootNamespace}.Infra.Persistence.Domains.${target.featureName}.Providers`,
        coreModelsNamespace: `${rootNamespace}.Core.Domains.${target.featureName}.Models`,
        modelsNamespace: `${rootNamespace}.Infra.Persistence.Domains.${target.featureName}.Models`,
        identifierName: target.identifier.propertyName,
        audited: target.entity.audited === true,
        repository: repositoryOf(rootNamespace, target),
        identifierValue: foreignKey.thirdSampleValue,
        initializers: recordOf(target, (member) => (isAttribute(member) ? member.thirdSampleValue : member.sampleValue)),
        route: targetRoute,
        path: `${targetRoute}/${foreignKey.thirdRouteText}`,
        body: bodyOf(target, (member) => (isAttribute(member) ? member.thirdJsonValue : member.jsonValue)),
      },
      parentStores: guards.tests.parentStores,
      parentSteps,
      usings: [...new Set([
        ...guards.parentRepositories.map(({ namespace }) => namespace),
        ...targetGuards.childRepositories.map(({ namespace }) => namespace),
        ...guards.tests.parentStores.map(({ modelsNamespace }) => modelsNamespace),
      ])],
      writeArguments: `, ${[...guards.parentRepositories.map(({ field }) => field), "transaction"].join(", ")}`,
      deleteArguments: `, ${[
        ...targetGuards.childRepositories.map(({ typeName, field }) =>
          (typeName === childRepository.typeName ? field : `new ${typeName}()`)),
        "transaction",
      ].join(", ")}`,
      localeTag,
      missingParent: {
        messageKey: notFoundMessageKey(target.typeName),
        message: notFoundDefaultMessage(target.typeName),
        localizedMessage: notFoundText(localeTag, target.typeName),
      },
      hasChildren: {
        messageKey: hasChildren.key,
        message: hasChildren.message,
        localizedMessage: relationshipConflictText(localeTag, hasChildren),
      },
      deletedParent: {
        messageKey: deletedParent.key,
        message: deletedParent.message,
        localizedMessage: relationshipConflictText(localeTag, deletedParent),
      },
    };
  });
}
