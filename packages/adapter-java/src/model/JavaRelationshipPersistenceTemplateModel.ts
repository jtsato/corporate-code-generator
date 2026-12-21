import type { JavaAssociationMapping } from "../rules/JavaAssociationMappingRule.js";
import type { JavaRelationshipFetchPlan } from "../rules/JavaRelationshipFetchPlanRule.js";

/** Owning-side many-to-one association of a persistence entity. */
export interface JavaRelationshipParentModel {
  readonly property: string;
  readonly commandProperty: string;
  readonly column: string;
  readonly foreignKey: string;
  readonly nullable: boolean;
  readonly mapping: JavaAssociationMapping;
  readonly targetEntityName: string;
  readonly targetType: string;
  readonly targetEntityType: string;
  readonly targetPackageSegment: string;
  readonly targetTable: string;
  readonly targetRepositoryType: string;
  readonly identifierType: string;
  readonly identifierName: string;
  readonly identifierImport?: string;
}

/** Parents locked together; `ordered-batch` groups several relationships to one table. */
export interface JavaRelationshipLockGroupModel {
  readonly targetTable: string;
  readonly strategy: "single" | "ordered-batch";
  readonly lockMethodName: "findByIdForUpdate" | "findAllByIdForUpdate";
  readonly targetRepositoryType: string;
  readonly parents: readonly JavaRelationshipParentModel[];
}

/** Repository query of a parent that locks one row (or a batch ordered by identifier). */
export interface JavaParentLockQueryModel {
  readonly methodName: "findByIdForUpdate" | "findAllByIdForUpdate";
  readonly query: string;
  readonly batch: boolean;
}

/** Child-side restrict check of one inbound relationship. */
export interface JavaDeleteGuardModel {
  readonly childEntityName: string;
  readonly childType: string;
  readonly childPackageSegment: string;
  readonly childRepositoryType: string;
  readonly property: string;
  readonly existsMethodName: string;
  readonly query: string;
  readonly messageKey: string;
  readonly messageDefault: string;
}

export interface JavaRestoreGuardModel {
  readonly property: string;
  readonly messageKey: string;
  readonly messageDefault: string;
}

export interface JavaEntityRelationshipPersistenceModel {
  readonly entityName: string;
  readonly parents: readonly JavaRelationshipParentModel[];
  readonly fetch: JavaRelationshipFetchPlan;
  readonly lockGroups: readonly JavaRelationshipLockGroupModel[];
  readonly restoreGuards: readonly JavaRestoreGuardModel[];
  /** Locking queries to declare on this entity's repository (it is the parent of an inbound relationship). */
  readonly parentLockQueries: readonly JavaParentLockQueryModel[];
  readonly deleteGuards: readonly JavaDeleteGuardModel[];
}
