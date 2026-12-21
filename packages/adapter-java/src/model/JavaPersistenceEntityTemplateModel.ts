import type { JavaGetterTemplateModel, JavaParameterModel } from "./JavaEntityTemplateModel.js";

export interface JavaPersistenceFieldTemplateModel {
  readonly name: string;
  readonly type: string;
  readonly columnName: string;
  readonly nullable: boolean;
  readonly identifier: boolean;
  readonly unique?: boolean;
}

export interface JavaPersistenceUniqueConstraintTemplateModel {
  readonly name: string;
  readonly columnNames: readonly string[];
}

export interface JavaPersistenceSetterTemplateModel {
  readonly name: string;
  readonly type: string;
  readonly parameterName: string;
  readonly fieldName: string;
}

/** Owning-side association rendered as `@ManyToOne` + `@JoinColumn`. */
export interface JavaPersistenceRelationshipTemplateModel {
  readonly name: string;
  readonly type: string;
  readonly fetch: "LAZY";
  readonly optional: boolean;
  readonly nullable: boolean;
  readonly columnName: string;
  readonly foreignKeyName: string;
}

export interface JavaPersistenceEntityTemplateModel {
  readonly packageName: string;
  readonly imports: readonly string[];
  readonly className: string;
  readonly tableName: string;
  readonly fields: readonly JavaPersistenceFieldTemplateModel[];
  readonly constructorParameters: readonly JavaParameterModel[];
  readonly getters: readonly JavaGetterTemplateModel[];
  readonly deletionTimestampFieldName: string;
  readonly deletionTimestampColumnName: string;
  readonly deletionTimestampGetterName: string;
  readonly deletionScopeFieldName: string;
  readonly deletionScopeColumnName: string;
  readonly activeScopeConstantName: string;
  readonly activeScopeValue: string;
  readonly markDeletedMethodName: string;
  readonly restoreMethodName: string;
  readonly isActiveMethodName: string;
  readonly uniqueConstraints: readonly JavaPersistenceUniqueConstraintTemplateModel[];
  readonly setters: readonly JavaPersistenceSetterTemplateModel[];
  /** Absent for entities without relationships. */
  readonly relationships?: readonly JavaPersistenceRelationshipTemplateModel[];
}
