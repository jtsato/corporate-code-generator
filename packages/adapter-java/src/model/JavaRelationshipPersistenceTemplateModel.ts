import type { PrimitiveType } from "@corporate-code-generator/core";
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
  readonly identifierPrimitiveType: PrimitiveType;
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
  readonly parentIdentifierType: string;
  readonly parentIdentifierImport?: string;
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

/** Java statements of one write operation of a relationship-bearing provider. */
export interface JavaRelationshipOperationTemplateModel {
  readonly statements: readonly string[];
  readonly entityArguments: readonly string[];
}

export interface JavaRelationshipCommandModeTemplateModel {
  readonly createCommandType: string;
  readonly updateCommandType: string;
  readonly patchCommandType: string;
  /** Arguments of the command built from a domain object by the plain create/update methods. */
  readonly commandFromDomainArguments: readonly string[];
  readonly create: JavaRelationshipOperationTemplateModel;
  readonly update: JavaRelationshipOperationTemplateModel;
  readonly patch: JavaRelationshipOperationTemplateModel;
  /** Statements run on restore, after the child is read, to lock and check its parents. */
  readonly restoreStatements: readonly string[];
  /** Repository read used by writes before the parents are locked; it must not load the parents. */
  readonly readForWriteMethodName: string;
}

export interface JavaRelationshipDeleteGuardTemplateModel {
  readonly repositoryFieldName: string;
  readonly existsMethodName: string;
  readonly messageKey: string;
  readonly messageDefault: string;
}

export interface JavaRelationshipProviderTemplateModel {
  /** Collaborators added to the constructor after the entity repository. */
  readonly dependencies: readonly { readonly type: string; readonly fieldName: string }[];
  /** Present when the entity owns parents. */
  readonly commandMode?: JavaRelationshipCommandModeTemplateModel;
  readonly lockMethodName?: string;
  readonly deleteGuards: readonly JavaRelationshipDeleteGuardTemplateModel[];
  /** Private helper methods, one block of Java lines each. */
  readonly helpers: readonly (readonly string[])[];
}

export interface JavaRelationshipTestConstantModel {
  readonly type: string;
  readonly name: string;
  readonly javaExpression: string;
}

export interface JavaRelationshipSqlRowModel {
  readonly tableName: string;
  readonly columns: readonly { readonly columnName: string; readonly sqlLiteral: string }[];
}

/** Test view of one relationship: the parent rows it can point at and the commands that exercise it. */
export interface JavaRelationshipProviderTestRelationshipModel {
  readonly property: string;
  readonly suffix: string;
  readonly accessorName: string;
  readonly parentIdentifierAccessorName: string;
  readonly optional: boolean;
  readonly targetProviderType: string;
  readonly targetProviderFieldName: string;
  readonly targetType: string;
  readonly targetDomainName: string;
  readonly filterField: string;
  readonly activeParentConstant: string;
  readonly spareParentConstant: string;
  readonly createWithMissingParentArguments: readonly string[];
  readonly createWithDeletedParentArguments: readonly string[];
  /** Create command that points this relationship at the spare parent, which has no children. */
  readonly createWithSpareParentArguments: readonly string[];
  readonly foreignKeyColumn: string;
  readonly parentTable: string;
  readonly parentIdentifierColumn: string;
  readonly createWithoutParentArguments?: readonly string[];
  readonly patchParentArguments: readonly string[];
  readonly patchRemoveParentArguments?: readonly string[];
  readonly deletedParentMessageKey: string;
}

export interface JavaRelationshipProviderTestTemplateModel {
  readonly packageName: string;
  readonly imports: readonly string[];
  readonly className: string;
  readonly providerType: string;
  readonly providerFieldName: string;
  readonly repositoryType: string;
  readonly repositoryFieldName: string;
  readonly entityType: string;
  readonly domainVariableName: string;
  readonly identifierAccessorName: string;
  readonly constants: readonly JavaRelationshipTestConstantModel[];
  readonly importedTypes: readonly string[];
  readonly targetProviders: readonly { readonly type: string; readonly fieldName: string }[];
  readonly sqlRows: readonly JavaRelationshipSqlRowModel[];
  readonly seededIdentifierConstantName: string;
  readonly createdIdentifierConstantName: string;
  readonly createCommandType: string;
  readonly updateCommandType: string;
  readonly patchCommandType: string;
  readonly createArguments: readonly string[];
  readonly updateArguments: readonly string[];
  readonly patchKeepArguments?: readonly string[];
  readonly keptAttribute?: { readonly accessorName: string; readonly expectedConstantName: string };
  readonly updatedAttribute?: { readonly accessorName: string; readonly expectedConstantName: string };
  readonly relationships: readonly JavaRelationshipProviderTestRelationshipModel[];
  readonly tableName: string;
  /** Tables to empty between concurrency iterations: the child first, then its parents from the most dependent. */
  readonly cleanupTables: readonly string[];
  readonly auditedTimeProvider: boolean;
}
