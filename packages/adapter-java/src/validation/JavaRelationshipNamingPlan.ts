import { primitiveTypes, type ApplicationModel, type PrimitiveType } from "@corporate-code-generator/core";
import { toJavaDatabaseColumnName, toJavaDatabaseTableName } from "../naming/JavaDatabaseTableName.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { toRestCollectionPath } from "../naming/RestCollectionPath.js";
import { RESERVED_TABLE_NAMES } from "./SqlReservedNames.js";
import { JAVA_RESERVED_WORDS } from "../naming/JavaReservedWords.js";
import { toJavaDatabaseUniqueConstraintName } from "../naming/JavaDatabaseConstraintName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { JavaTypeResolver } from "../types/JavaTypeResolver.js";
import type { JavaModelValidationIssue } from "./JavaModelValidationError.js";

export interface JavaRelationshipName {
  readonly entityIndex: number;
  readonly relationshipIndex: number;
  readonly property: string;
  readonly commandProperty: string;
  readonly column: string;
  readonly foreignKey: string;
  readonly route: string;
  readonly targetEntityName: string;
  readonly targetType: string;
  readonly targetPackageSegment: string;
  readonly identifierType: string;
  readonly identifierPrimitiveType: PrimitiveType;
  readonly identifierImport?: string;
  readonly identifierName: string;
  readonly required: boolean;
}

/** Planning only: relationship generation remains blocked by the Core capability guard. */
export function planJavaRelationshipNames(application: ApplicationModel): { readonly relationships: readonly JavaRelationshipName[]; readonly issues: readonly JavaModelValidationIssue[] } {
  const issues: JavaModelValidationIssue[] = [];
  const relationships: JavaRelationshipName[] = [];
  const routes = new Map<string, string>();
  const constraints = new Map<string, string>();
  const addIssue = (code: string, message: string, path: string): void => { issues.push({ code, message, path }); };
  const checkIdentifier = (name: string, path: string): void => {
    if (!/^[a-z][a-z0-9_]*$/.test(name) || name.length > 63 || RESERVED_TABLE_NAMES.has(name)) {
      addIssue("JAVA010", `Invalid or reserved SQL identifier '${name}'.`, path);
    }
  };
  application.entities.forEach((entity, entityIndex) => {
    const columns = new Map<string, string>([["deleted_at", "generated deleted_at"], ["deletion_scope", "generated deletion_scope"]]);
    if (entity.audited) { columns.set("created_at", "generated created_at"); columns.set("updated_at", "generated updated_at"); }
    const members = new Map<string, string>([["deletedAt", "generated deletedAt"], ["deletionScope", "generated deletionScope"]]);
    if (entity.audited) { members.set("createdAt", "generated createdAt"); members.set("updatedAt", "generated updatedAt"); }
    const getters = new Map<string, string>([["getClass", "inherited Object.getClass"]]);
    getters.set("getDeletedAt", "generated getDeletedAt");
    getters.set("getDeletionScope", "generated getDeletionScope");
    if (entity.audited) { getters.set("getCreatedAt", "generated getCreatedAt"); getters.set("getUpdatedAt", "generated getUpdatedAt"); }
    const reserve = (map: Map<string, string>, name: string, path: string, scope: string): void => {
      const previous = map.get(name);
      if (previous !== undefined) addIssue("JAVA011", `Derived ${scope} '${name}' conflicts with ${previous}.`, path);
      else map.set(name, path);
    };
    let table: string;
    try { table = toJavaDatabaseTableName(entity.name, entity.plural); }
    catch { addIssue("JAVA010", "Cannot derive a valid table name.", `entities[${entityIndex}].name`); return; }
    try {
      const existingConstraints = entity.attributes.filter((attribute) => attribute.unique)
        .map((attribute) => toJavaDatabaseUniqueConstraintName(table, [toJavaDatabaseColumnName(attribute.name)]));
      for (const group of entity.uniqueGroups ?? []) existingConstraints.push(toJavaDatabaseUniqueConstraintName(table, group.map(toJavaDatabaseColumnName)));
      for (const constraint of existingConstraints) constraints.set(`${table}:${constraint}`, "existing unique constraint");
    } catch { /* Attribute diagnostics are collected below. */ }
    entity.attributes.forEach((attribute, index) => {
      const path = `entities[${entityIndex}].attributes[${index}].name`;
      try {
        const column = toJavaDatabaseColumnName(attribute.name);
        checkIdentifier(column, path);
        reserve(columns, column, path, "column");
        const member = attribute.name;
        if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(member) || JAVA_RESERVED_WORDS.has(member)) addIssue("JAVA010", `Invalid Java property '${member}'.`, path);
        reserve(members, member, path, "property");
        const domainGetter = `get${member[0]?.toUpperCase() ?? ""}${member.slice(1)}`;
        const persistenceGetter = `get${toJavaTypeName(member)}`;
        if (domainGetter !== persistenceGetter) addIssue("JAVA010", `Attribute '${member}' produces inconsistent Java accessors.`, path);
        reserve(getters, domainGetter, path, "accessor");
      } catch { addIssue("JAVA010", "Cannot derive a valid attribute name.", path); }
    });
    const counts = new Map<string, number>();
    for (const relationship of entity.relationships ?? []) counts.set(relationship.target.name, (counts.get(relationship.target.name) ?? 0) + 1);
    (entity.relationships ?? []).forEach((relationship, relationshipIndex) => {
      const path = `entities[${entityIndex}].relationships[${relationshipIndex}].name`;
      try {
        const identifiers = relationship.target.attributes.filter((attribute) => attribute.identifier);
        if (identifiers.length !== 1) {
          addIssue("JAVA012", `Relationship target '${relationship.target.name}' must have exactly one identifier.`, `entities[${entityIndex}].relationships[${relationshipIndex}].target`);
          return;
        }
        const identifier = identifiers[0]!;
        if (!(primitiveTypes as readonly string[]).includes(identifier.type)) {
          addIssue("JAVA013", `Relationship target '${relationship.target.name}' identifier '${identifier.name}' has unsupported type '${String(identifier.type)}'.`, `entities[${entityIndex}].relationships[${relationshipIndex}].target`);
          return;
        }
        const identifierType = new JavaTypeResolver().resolve(identifier.type);
        const property = toJavaFieldName(relationship.name);
        const commandProperty = `${property}Id`;
        const column = `${toJavaDatabaseColumnName(relationship.name)}_id`;
        const foreignKey = `fk_${toJavaDatabaseTableName(entity.name, entity.plural)}_${column}`;
        const parentRoute = toRestCollectionPath(relationship.target.name, relationship.target.plural);
        const childRoute = toRestCollectionPath(entity.name, entity.plural);
        const qualifier = toJavaTypeName(relationship.name).replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
        const qualifierSegment = (counts.get(relationship.target.name) ?? 0) > 1 ? `/relationships/${qualifier}` : "";
        const route = `${parentRoute}/{id}${qualifierSegment}${childRoute}`;
        checkIdentifier(column, path);
        checkIdentifier(foreignKey, path);
        if (JAVA_RESERVED_WORDS.has(property)) addIssue("JAVA010", `Invalid Java property '${property}'.`, path);
        reserve(constraints, `${table}:${foreignKey}`, path, "constraint");
        reserve(columns, column, path, "column");
        reserve(members, property, path, "property");
        reserve(members, commandProperty, path, "property");
        reserve(getters, `get${toJavaTypeName(property)}`, path, "accessor");
        reserve(routes, route, path, "route");
        relationships.push({ entityIndex, relationshipIndex, property, commandProperty, column, foreignKey, route, targetEntityName: relationship.target.name, targetType: toJavaTypeName(relationship.target.name), targetPackageSegment: toJavaPackageSegment(relationship.target.name), identifierType: identifierType.name, identifierPrimitiveType: identifier.type, ...(identifierType.import === undefined ? {} : { identifierImport: identifierType.import }), identifierName: identifier.name, required: relationship.required });
      } catch { addIssue("JAVA010", "Cannot derive valid relationship names.", path); }
    });
  });
  return { relationships, issues };
}
