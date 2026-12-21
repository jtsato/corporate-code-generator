import type { ApplicationModel } from "@corporate-code-generator/core";
import type {
  JavaDeleteGuardModel,
  JavaEntityRelationshipPersistenceModel,
  JavaParentLockQueryModel,
  JavaRelationshipLockGroupModel,
  JavaRelationshipParentModel,
} from "../model/JavaRelationshipPersistenceTemplateModel.js";
import { toJavaDatabaseTableName } from "../naming/JavaDatabaseTableName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { resolveJavaAssociationMapping } from "../rules/JavaAssociationMappingRule.js";
import { planJavaDeleteGuards } from "../rules/JavaRelationshipDeletePolicyRule.js";
import { planJavaRelationshipFetch } from "../rules/JavaRelationshipFetchPlanRule.js";
import { planJavaRelationshipLockOrder } from "../rules/JavaRelationshipLockOrderRule.js";
import { javaDeletedParentMessage, javaDeletedParentMessageKey, javaHasChildrenMessage, javaHasChildrenMessageKey } from "../rules/JavaRelationshipMessagePlan.js";
import { planJavaRelationshipNames } from "../validation/JavaRelationshipNamingPlan.js";

/** Names of the generated soft-delete members of every persistence entity. */
export interface JavaSoftDeleteMembers {
  readonly timestampField: string;
  readonly scopeField: string;
  readonly activeScopeValue: string;
}

const DEFAULT_SOFT_DELETE: JavaSoftDeleteMembers = { timestampField: "deletedAt", scopeField: "deletionScope", activeScopeValue: "ACTIVE" };

function parentLockQueriesOf(entityType: string, identifier: string, batch: boolean): readonly JavaParentLockQueryModel[] {
  return [
    { methodName: "findByIdForUpdate", batch: false, query: `select e from ${entityType}Entity e where e.${identifier} = :${identifier}` },
    ...(batch ? [{ methodName: "findAllByIdForUpdate" as const, batch: true, query: `select e from ${entityType}Entity e where e.${identifier} in :ids order by e.${identifier}` }] : []),
  ];
}

function upperFirst(value: string): string {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

/**
 * Persistence-side relationship models, one per entity in model order. The
 * relationship names must already be valid (see JavaModelValidator); every
 * decision (fetch, lock order, delete restriction) is made here or in a rule.
 */
export function createJavaRelationshipPersistenceModels(
  application: ApplicationModel,
  softDelete: JavaSoftDeleteMembers = DEFAULT_SOFT_DELETE,
): readonly JavaEntityRelationshipPersistenceModel[] {
  const names = planJavaRelationshipNames(application).relationships;
  const activeClause = (alias: string) => `${alias}.${softDelete.timestampField} is null and ${alias}.${softDelete.scopeField} = '${softDelete.activeScopeValue}'`;

  /** Parent paths including those reached through parents of parents: a domain object holds its whole chain. */
  const fetchPaths = (entityIndex: number, visiting: readonly number[] = []): readonly string[] => {
    if (visiting.includes(entityIndex)) return [];
    return names.filter((name) => name.entityIndex === entityIndex).flatMap((name) => {
      const targetIndex = application.entities.findIndex((candidate) => candidate.name === name.targetEntityName);
      return [name.property, ...fetchPaths(targetIndex, [...visiting, entityIndex]).map((path) => `${name.property}.${path}`)];
    });
  };

  return application.entities.map((entity, entityIndex) => {
    const entityType = toJavaTypeName(entity.name);
    const parents: JavaRelationshipParentModel[] = names
      .filter((name) => name.entityIndex === entityIndex)
      .map((name) => {
        const relationship = entity.relationships![name.relationshipIndex]!;
        return {
          property: name.property,
          commandProperty: name.commandProperty,
          column: name.column,
          foreignKey: name.foreignKey,
          nullable: !name.required,
          mapping: resolveJavaAssociationMapping(relationship.cardinality, name.required),
          targetEntityName: name.targetEntityName,
          targetType: name.targetType,
          targetEntityType: `${name.targetType}Entity`,
          targetPackageSegment: name.targetPackageSegment,
          targetTable: toJavaDatabaseTableName(relationship.target.name, relationship.target.plural),
          targetRepositoryType: `${name.targetType}Repository`,
          identifierType: name.identifierType,
          identifierPrimitiveType: name.identifierPrimitiveType,
          identifierName: name.identifierName,
          ...(name.identifierImport === undefined ? {} : { identifierImport: name.identifierImport }),
        };
      });

    const lockGroups: JavaRelationshipLockGroupModel[] = planJavaRelationshipLockOrder(parents).map((group) => ({
      targetTable: group.targetTable,
      strategy: group.strategy,
      lockMethodName: group.strategy === "single" ? "findByIdForUpdate" : "findAllByIdForUpdate",
      targetRepositoryType: group.relationships[0]!.targetRepositoryType,
      parents: group.relationships,
    }));

    const inbound = names.map((name) => {
      const child = application.entities[name.entityIndex]!;
      return {
        childEntityName: child.name,
        childTable: toJavaDatabaseTableName(child.name, child.plural),
        property: name.property,
        targetEntityName: name.targetEntityName,
        child,
        name,
      };
    });
    const deleteGuards: JavaDeleteGuardModel[] = planJavaDeleteGuards(entity.name, inbound).map(({ relationship }) => {
      const childType = toJavaTypeName(relationship.childEntityName);
      return {
        childEntityName: relationship.childEntityName,
        childType,
        childPackageSegment: toJavaPackageSegment(relationship.childEntityName),
        childRepositoryType: `${childType}Repository`,
        property: relationship.property,
        existsMethodName: `existsActiveBy${upperFirst(relationship.property)}Id`,
        parentIdentifierType: relationship.name.identifierType,
        ...(relationship.name.identifierImport === undefined ? {} : { parentIdentifierImport: relationship.name.identifierImport }),
        query: `select count(child) > 0 from ${childType}Entity child where child.${relationship.property}.${relationship.name.identifierName} = :parentId and ${activeClause("child")}`,
        messageKey: javaHasChildrenMessageKey(entity.name, relationship.childEntityName, relationship.child.plural),
        messageDefault: javaHasChildrenMessage(entity.name, relationship.childEntityName, relationship.child.plural),
      };
    });

    const inboundNames = names.filter((name) => name.targetEntityName === entity.name);
    const childRelationshipCounts = new Map<number, number>();
    for (const name of inboundNames) childRelationshipCounts.set(name.entityIndex, (childRelationshipCounts.get(name.entityIndex) ?? 0) + 1);
    const needsBatchLock = [...childRelationshipCounts.values()].some((count) => count > 1);
    const parentLockQueries = inboundNames.length === 0 ? [] : parentLockQueriesOf(entityType, inboundNames[0]!.identifierName, needsBatchLock);

    return {
      entityName: entity.name,
      parents,
      fetch: planJavaRelationshipFetch(fetchPaths(entityIndex)),
      lockGroups,
      restoreGuards: parents.map((parent) => ({
        property: parent.property,
        messageKey: javaDeletedParentMessageKey(entity.name, parent.property),
        messageDefault: javaDeletedParentMessage(entity.name, parent.property),
      })),
      parentLockQueries,
      deleteGuards,
    };
  });
}
