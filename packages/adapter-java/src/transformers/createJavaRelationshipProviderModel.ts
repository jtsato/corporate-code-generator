import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import type {
  JavaEntityRelationshipPersistenceModel,
  JavaRelationshipLockGroupModel,
  JavaRelationshipOperationTemplateModel,
  JavaRelationshipParentModel,
  JavaRelationshipProviderTemplateModel,
} from "../model/JavaRelationshipPersistenceTemplateModel.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { WRITE_READ_METHOD } from "./createJavaRelationshipRepositoryMethods.js";

const NOT_FOUND = "NotFoundException";

interface ProviderContext {
  readonly namespace: string;
  readonly entity: Entity;
  readonly entityType: string;
  readonly repositoryField: string;
  readonly persistenceType: string;
  readonly model: JavaEntityRelationshipPersistenceModel;
  readonly audited: boolean;
}

function getter(name: string): string {
  return `get${toJavaTypeName(name)}`;
}

function notFound(packageSegment: string, type: string): string {
  return `new ${NOT_FOUND}("${packageSegment}.not-found", "${type} was not found.")`;
}

function idLocal(parent: JavaRelationshipParentModel): string {
  return `${parent.property}Id`;
}

function parentLocal(parent: JavaRelationshipParentModel): string {
  return `${parent.property}Parent`;
}

function listLocal(group: JavaRelationshipLockGroupModel): string {
  return `${toJavaFieldName(group.parents[0]!.targetType)}Parents`;
}

function parentIdOf(owner: string, parent: JavaRelationshipParentModel): string {
  const access = `${owner}.${getter(parent.property)}()`;
  const id = `${access}.${getter(parent.identifierName)}()`;
  return parent.nullable ? `(${access} == null ? null : ${id})` : id;
}

/** Statements that read the parent identifiers, lock the parent rows in rule order and resolve the entities. */
function lockStatements(context: ProviderContext, idSource: (parent: JavaRelationshipParentModel) => string, active: boolean): readonly string[] {
  const statements = context.model.parents.map((parent) => `${parent.identifierType} ${idLocal(parent)} = ${idSource(parent)};`);
  for (const group of context.model.lockGroups) {
    const target = group.parents[0]!;
    if (group.strategy === "ordered-batch") {
      const ids = group.parents.map(idLocal).join(", ");
      statements.push(`List<${target.targetEntityType}> ${listLocal(group)} = lockAll${target.targetType}(presentIds(${ids}));`);
    }
    for (const parent of group.parents) {
      const resolved = group.strategy === "single"
        ? `lock${parent.targetType}(${idLocal(parent)})`
        : `find${parent.targetType}(${listLocal(group)}, ${idLocal(parent)})`;
      const expression = active ? `requireActive(${resolved})` : resolved;
      const value = parent.nullable ? idLocal(parent) + " == null ? null : " + expression : expression;
      statements.push(`${parent.targetEntityType} ${parentLocal(parent)} = ${value};`);
    }
  }
  return statements;
}

function helperBlocks(context: ProviderContext, imports: JavaImportCollector): readonly (readonly string[])[] {
  const blocks: string[][] = [];
  const requireActiveDone = new Set<string>();
  const presentIdTypes = new Set<string>();
  for (const group of context.model.lockGroups) {
    const target = group.parents[0]!;
    const repository = toJavaFieldName(target.targetRepositoryType);
    const error = notFound(target.targetPackageSegment, target.targetType);
    const type = target.targetEntityType;
    if (group.strategy === "single") {
      blocks.push([
        `private ${type} lock${target.targetType}(${target.identifierType} id) {`,
        `    return ${repository}.findByIdForUpdate(id).orElseThrow(() -> ${error});`,
        "}",
      ]);
    } else {
      presentIdTypes.add(target.identifierType);
      imports.add("java.util.Collection");
      imports.add("java.util.TreeSet");
      blocks.push([
        `private List<${type}> lockAll${target.targetType}(Collection<${target.identifierType}> ids) {`,
        `    return ${repository}.findAllByIdForUpdate(new TreeSet<>(ids));`,
        "}",
      ], [
        `private ${type} find${target.targetType}(List<${type}> locked, ${target.identifierType} id) {`,
        `    return locked.stream().filter(candidate -> candidate.${getter(target.identifierName)}().equals(id)).findFirst().orElseThrow(() -> ${error});`,
        "}",
      ]);
    }
    if (!requireActiveDone.has(type)) {
      requireActiveDone.add(type);
      blocks.push([
        `private static ${type} requireActive(${type} entity) {`,
        "    if (!entity.isActive()) {",
        `        throw ${error};`,
        "    }",
        "    return entity;",
        "}",
      ]);
    }
  }
  const idTypes = new Map(context.model.lockGroups.flatMap((group) => group.parents.map((parent) => [parent.identifierType, parent] as const)));
  for (const type of presentIdTypes) {
    imports.add("java.util.Arrays");
    imports.add(idTypes.get(type)?.identifierImport);
    blocks.push([
      `private static List<${type}> presentIds(${type}... ids) {`,
      "    return Arrays.stream(ids).filter(Objects::nonNull).toList();",
      "}",
    ]);
  }
  return blocks;
}

function operations(context: ProviderContext, imports: JavaImportCollector) {
  const { entity, persistenceType, repositoryField, audited } = context;
  const parents = context.model.parents;
  const notFoundSelf = notFound(toJavaPackageSegment(entity.name), context.entityType);
  const readActive = (variable: string) => `${persistenceType} ${variable} = ${repositoryField}.${WRITE_READ_METHOD}(command.${context.entity.attributes.find((a) => a.identifier)!.name}()).filter(${persistenceType}::isActive).orElseThrow(() -> ${notFoundSelf});`;
  const now = audited ? ["LocalDateTime now = getLocalDateTime.now();"] : [];
  if (audited) {
    imports.add("java.time.LocalDateTime");
  }
  const commandId = (parent: JavaRelationshipParentModel) => `command.${parent.commandProperty}()`;
  const attributesFrom = (valueOf: (name: string, identifier: boolean) => string) => entity.attributes.map((attribute) => valueOf(attribute.name, attribute.identifier));
  const parentArguments = parents.map(parentLocal);

  const create: JavaRelationshipOperationTemplateModel = {
    statements: [...now, ...lockStatements(context, commandId, true)],
    entityArguments: [...attributesFrom((name) => `command.${name}()`), ...(audited ? ["now", "now"] : []), ...parentArguments],
  };
  const update: JavaRelationshipOperationTemplateModel = {
    statements: [...now, ...lockStatements(context, commandId, true), audited ? readActive("existing") : readActive("existing").replace(/^\S+ existing = /, "")],
    entityArguments: [...attributesFrom((name) => `command.${name}()`), ...(audited ? ["existing.getCreatedAt()", "now"] : []), ...parentArguments],
  };
  const patchId = (parent: JavaRelationshipParentModel) => `command.${parent.commandProperty}Provided() ? command.${parent.commandProperty}() : ${parentIdOf("current", parent)}`;
  const patch: JavaRelationshipOperationTemplateModel = {
    statements: [...now, readActive("current"), ...lockStatements(context, patchId, true)],
    entityArguments: [
      ...attributesFrom((name, identifier) => (identifier ? `command.${name}()` : `command.${name}Provided() ? command.${name}() : current.${getter(name)}()`)),
      ...(audited ? ["current.getCreatedAt()", "now"] : []),
      ...parentArguments,
    ],
  };
  const restoreStatements = [
    ...lockStatements(context, (parent) => parentIdOf("entity", parent), false),
    ...parents.map((parent) => {
      const key = context.model.restoreGuards.find((guard) => guard.property === parent.property)!;
      const inactive = `!${parentLocal(parent)}.isActive()`;
      const condition = parent.nullable ? `${parentLocal(parent)} != null && ${inactive}` : inactive;
      return `if (${condition}) { throw new ConflictException("${key.messageKey}", "${key.messageDefault}"); }`;
    }),
  ];
  return { create, update, patch, restoreStatements };
}

/**
 * Provider-side relationship behaviour: locked parent resolution in rule order,
 * command-based writes, restrict-on-delete and restore checks. Returns undefined
 * when the entity takes no part in a relationship, so its provider is unchanged.
 */
export function createJavaRelationshipProviderModel(
  application: ApplicationModel,
  entityIndex: number,
  models: readonly JavaEntityRelationshipPersistenceModel[],
  namespace: string,
  imports: JavaImportCollector,
): JavaRelationshipProviderTemplateModel | undefined {
  const model = models[entityIndex]!;
  if (model.parents.length === 0 && model.deleteGuards.length === 0) return undefined;
  const entity = application.entities[entityIndex]!;
  const entityType = toJavaTypeName(entity.name);
  const context: ProviderContext = {
    namespace,
    entity,
    entityType,
    repositoryField: toJavaFieldName(`${entityType}Repository`),
    persistenceType: `${entityType}Entity`,
    model,
    audited: entity.audited === true && model.parents.length > 0,
  };
  const dependencies = new Map<string, string>();
  const addRepository = (packageSegment: string, type: string) => {
    imports.add(`${namespace}.infra.database.domains.${packageSegment}.repository.${type}`);
    dependencies.set(type, toJavaFieldName(type));
  };
  for (const group of model.lockGroups) addRepository(group.parents[0]!.targetPackageSegment, group.targetRepositoryType);
  for (const guard of model.deleteGuards) addRepository(guard.childPackageSegment, guard.childRepositoryType);
  const dependencyList = [...dependencies.entries()].map(([type, fieldName]) => ({ type, fieldName }));
  if (context.audited) {
    imports.add(`${namespace}.core.common.time.GetLocalDateTime`);
    dependencyList.push({ type: "GetLocalDateTime", fieldName: "getLocalDateTime" });
  }
  for (const parent of model.parents) {
    imports.add(`${namespace}.infra.database.domains.${parent.targetPackageSegment}.entity.${parent.targetEntityType}`);
    imports.add(parent.identifierImport);
  }
  for (const guard of model.deleteGuards) imports.add(guard.parentIdentifierImport);

  const identifierAttribute = entity.attributes.find((attribute) => attribute.identifier)!;
  const commandId = (parent: JavaRelationshipParentModel) => parentIdOf(toJavaFieldName(entityType), parent);
  const argumentsFromDomain = [
    `${toJavaFieldName(entityType)}.${getter(identifierAttribute.name)}()`,
    ...entity.attributes.filter((attribute) => !attribute.identifier).map((attribute) => `${toJavaFieldName(entityType)}.${getter(attribute.name)}()`),
    ...model.parents.map(commandId),
  ];
  const writes = operations(context, imports);
  if (model.parents.length > 0) {
    imports.add(`${namespace}.core.domains.${toJavaPackageSegment(entity.name)}.usecase.create.Create${entityType}Command`);
    imports.add(`${namespace}.core.domains.${toJavaPackageSegment(entity.name)}.usecase.update.Update${entityType}Command`);
    imports.add(`${namespace}.core.domains.${toJavaPackageSegment(entity.name)}.usecase.patch.Patch${entityType}Command`);
  }

  return {
    dependencies: dependencyList,
    ...(model.parents.length === 0 ? {} : {
      commandMode: {
        createCommandType: `Create${entityType}Command`,
        updateCommandType: `Update${entityType}Command`,
        patchCommandType: `Patch${entityType}Command`,
        commandFromDomainArguments: argumentsFromDomain,
        create: writes.create,
        update: writes.update,
        patch: writes.patch,
        restoreStatements: writes.restoreStatements,
        readForWriteMethodName: WRITE_READ_METHOD,
      },
    }),
    ...(model.deleteGuards.length === 0 ? {} : { lockMethodName: "findByIdForUpdate" }),
    deleteGuards: model.deleteGuards.map((guard) => ({
      repositoryFieldName: toJavaFieldName(guard.childRepositoryType),
      existsMethodName: guard.existsMethodName,
      messageKey: guard.messageKey,
      messageDefault: guard.messageDefault,
    })),
    helpers: helperBlocks(context, imports),
  };
}
