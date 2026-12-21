import type { ApplicationModel } from "@corporate-code-generator/core";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toRestCollectionPath } from "../naming/RestCollectionPath.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPluralTypeName } from "../naming/JavaPluralTypeName.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";

export interface JavaMessageEntry {
  readonly key: string;
  readonly en: string;
  readonly ptBR: string;
}

/** Key for the 409 raised when a parent still has active children of a type. */
export function javaHasChildrenMessageKey(parentName: string, childName: string, childPlural?: string): string {
  return `${toJavaPackageSegment(parentName)}.has-${toRestCollectionPath(childName, childPlural).slice(1)}`;
}

/** Key for the 409 raised when restoring a child whose parent is deleted. */
export function javaDeletedParentMessageKey(childName: string, relationshipName: string): string {
  return `${toJavaPackageSegment(childName)}.${kebab(relationshipName)}-deleted`;
}

/** Default (English) text of the has-children conflict. */
export function javaHasChildrenMessage(parentName: string, childName: string, childPlural?: string): string {
  return `${toJavaTypeName(parentName)} has active ${words(toJavaPluralTypeName(childName, childPlural))}.`;
}

/** Default (English) text of the deleted-parent restore conflict. */
export function javaDeletedParentMessage(childName: string, relationshipName: string): string {
  return `${toJavaTypeName(childName)} cannot be restored because its ${words(relationshipName)} is deleted.`;
}

function kebab(value: string): string {
  return toJavaTypeName(value).replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

function words(name: string): string {
  return toJavaTypeName(name).replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
}

function addOnce(entries: JavaMessageEntry[], seen: Set<string>, entry: JavaMessageEntry): void {
  if (seen.has(entry.key)) return;
  seen.add(entry.key);
  entries.push(entry);
}

/**
 * i18n catalogue derived from the entities of a model that declares relationships.
 * Models without relationships get no derived entries, so their output stays
 * unchanged. Portuguese sentences are structural and keep the type names verbatim
 * because a translation of an arbitrary entity name cannot be derived.
 */
export function planJavaRelationshipMessages(application: ApplicationModel): readonly JavaMessageEntry[] {
  if (!application.entities.some((entity) => (entity.relationships?.length ?? 0) > 0)) return [];
  const entries: JavaMessageEntry[] = [];
  const seen = new Set<string>();
  for (const entity of application.entities) {
    const domain = toJavaPackageSegment(entity.name);
    const type = toJavaTypeName(entity.name);
    addOnce(entries, seen, { key: `${domain}.not-found`, en: `${type} was not found.`, ptBR: `${type}: registro não encontrado.` });
    addOnce(entries, seen, { key: `${domain}.already-exists`, en: `${type} already exists.`, ptBR: `${type}: registro já existe.` });
    for (const relationship of entity.relationships ?? []) {
      const field = `${toJavaFieldName(relationship.name)}Id`;
      if (relationship.required) {
        addOnce(entries, seen, { key: `${domain}.${field}.required`, en: `${field} is required.`, ptBR: `${field} é obrigatório.` });
      }
      const parent = relationship.target;
      const parentType = toJavaTypeName(parent.name);
      addOnce(entries, seen, {
        key: javaHasChildrenMessageKey(parent.name, entity.name, entity.plural),
        en: javaHasChildrenMessage(parent.name, entity.name, entity.plural),
        ptBR: `${parentType}: existem registros ativos de ${type}.`,
      });
      addOnce(entries, seen, {
        key: javaDeletedParentMessageKey(entity.name, relationship.name),
        en: javaDeletedParentMessage(entity.name, relationship.name),
        ptBR: `${type}: não é possível restaurar porque o registro de ${parentType} foi excluído.`,
      });
    }
  }
  return entries;
}
