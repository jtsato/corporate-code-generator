import type { Entity } from "@corporate-code-generator/core";
import { JavaTestFixtureValueResolver } from "../fixtures/JavaTestFixtureValueResolver.js";
import { resolveIdentifierRejectionFixture } from "../fixtures/IdentifierRejectionFixture.js";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import type {
  JavaRestControllerTestFieldTemplateModel,
  JavaRestControllerTestRelationshipPatchScenario,
  JavaRestControllerTestRelationshipTemplateModel,
  JavaRestControllerTestTemplateModel,
} from "../model/JavaRestControllerTestTemplateModel.js";
import { toJavaConstantName } from "../naming/JavaConstantName.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { toRestCollectionPath } from "../naming/RestCollectionPath.js";
import { identifierFirstIndexes } from "../naming/IdentifierFirstOrder.js";
import { toJavaPluralTypeName } from "../naming/JavaPluralTypeName.js";
import { JavaTypeResolver } from "../types/JavaTypeResolver.js";
import type { JavaRelationshipCoreRestModel } from "./createJavaRelationshipCoreRestModels.js";

const AUDITED_CREATED_AT_EXPRESSION = 'LocalDateTime.parse("2026-01-15T10:30:00")';
const AUDITED_UPDATED_AT_EXPRESSION = 'LocalDateTime.parse("2026-01-15T10:31:00")';
const AUDITED_CREATED_AT_JSON = '"2026-01-15T10:30:00"';
const AUDITED_UPDATED_AT_JSON = '"2026-01-15T10:31:00"';
const DELETED_AT_JSON = '"2026-01-20T08:00:00Z"';

function javaJsonBody(entries: readonly { readonly name: string; readonly jsonLiteral: string }[]): string {
  const members = entries.map((entry) => String.raw`\"${entry.name}\":` + entry.jsonLiteral.replaceAll('"', String.raw`\"`));
  return "{" + members.join(",") + "}";
}

export function createJavaRestControllerTestModel(
  entity: Entity,
  namespace: string,
  typeResolver: JavaTypeResolver = new JavaTypeResolver(),
  fixtureResolver: JavaTestFixtureValueResolver = new JavaTestFixtureValueResolver(),
  relationships: readonly JavaRelationshipCoreRestModel[] = [],
): JavaRestControllerTestTemplateModel {
  const domainName = toJavaPackageSegment(entity.name);
  const entityType = toJavaTypeName(entity.name);
  const pluralType = toJavaPluralTypeName(entity.name, entity.plural);
  const identifier = entity.attributes.find((attribute) => attribute.identifier);
  if (identifier === undefined) {
    throw new Error(`Cannot generate the REST controller test for entity '${entity.name}' without an identifier.`);
  }
  const identifierRejection = resolveIdentifierRejectionFixture(identifier.type);

  const imports = new JavaImportCollector();
  imports.add(`${namespace}.core.domains.${domainName}.model.${entityType}`);
  imports.add(`${namespace}.core.domains.${domainName}.model.${entityType}Tombstone`);
  imports.add(`${namespace}.core.common.paging.PageResult`);
  imports.add("java.util.List");
  imports.add("java.time.Instant");
  imports.add("org.junit.jupiter.api.Test");
  imports.add("org.springframework.beans.factory.annotation.Autowired");
  imports.add("org.springframework.boot.test.context.TestConfiguration");
  imports.add("org.springframework.context.annotation.Bean");
  imports.add("org.springframework.context.annotation.Import");
  imports.add("org.springframework.context.annotation.Primary");
  imports.add("org.springframework.http.MediaType");
  imports.add("org.springframework.test.web.servlet.MockMvc");

  const useCases = [
    { type: `Create${entityType}UseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.create.Create${entityType}UseCase` },
    { type: `Update${entityType}UseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.update.Update${entityType}UseCase` },
    { type: `Patch${entityType}UseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.patch.Patch${entityType}UseCase` },
    { type: `Delete${entityType}UseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.delete.Delete${entityType}UseCase` },
    { type: `Restore${entityType}UseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.restore.Restore${entityType}UseCase` },
    { type: `Find${entityType}ByIdUseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.find.Find${entityType}ByIdUseCase` },
    { type: `FindDeleted${entityType}ByIdUseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.find.FindDeleted${entityType}ByIdUseCase` },
    { type: `Find${pluralType}ByFilterPageUseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.find.Find${pluralType}ByFilterPageUseCase` },
    { type: `FindDeleted${pluralType}ByFilterPageUseCase`, importPath: `${namespace}.core.domains.${domainName}.usecase.find.FindDeleted${pluralType}ByFilterPageUseCase` },
  ].map((useCase) => {
    imports.add(useCase.importPath);
    return { type: useCase.type, fieldName: toJavaFieldName(useCase.type) };
  });

  imports.add(`${namespace}.core.domains.${domainName}.usecase.create.Create${entityType}Command`);
  imports.add(`${namespace}.core.domains.${domainName}.usecase.update.Update${entityType}Command`);
  imports.add(`${namespace}.core.domains.${domainName}.usecase.patch.Patch${entityType}Command`);
  imports.add(`${namespace}.core.domains.${domainName}.usecase.delete.Delete${entityType}Command`);
  imports.add(`${namespace}.core.domains.${domainName}.usecase.restore.Restore${entityType}Command`);

  const occurrenceCounts = new Map<string, number>();
  const fields: JavaRestControllerTestFieldTemplateModel[] = entity.attributes.map((attribute) => {
    const occurrenceIndex = occurrenceCounts.get(attribute.type) ?? 0;
    occurrenceCounts.set(attribute.type, occurrenceIndex + 1);
    const javaType = typeResolver.resolve(attribute.type);
    const value = fixtureResolver.resolve(attribute.type, occurrenceIndex);
    imports.add(javaType.import);
    return {
      constantName: toJavaConstantName(`${entity.name}_${attribute.name}`),
      type: javaType.name,
      javaExpression: value.javaExpression,
      jsonName: attribute.name,
      jsonLiteral: value.jsonLiteral,
    };
  });

  const relationshipFields: JavaRestControllerTestRelationshipTemplateModel[] = relationships.map((relationship) => {
    imports.add(relationship.identifierField.import);
    for (const importPath of relationship.domainFixtureImports) imports.add(importPath);
    return {
      constantName: toJavaConstantName(`${entity.name}_${relationship.identifierField.name}`),
      type: relationship.identifierField.type,
      javaExpression: relationship.identifierFixtureExpression,
      jsonName: relationship.identifierField.name,
      jsonLiteral: relationship.identifierFixtureJsonLiteral,
      domainConstructorArgument: relationship.domainFixtureExpression,
      required: relationship.required,
    };
  });

  const identifierIndex = entity.attributes.indexOf(identifier);
  const identifierConstantName = fields[identifierIndex]!.constantName;
  const audited = entity.audited === true;
  if (audited) imports.add("java.time.LocalDateTime");
  const entityConstructorArguments = [
    ...fields.map((field) => field.constantName),
    ...(audited ? [AUDITED_CREATED_AT_EXPRESSION, AUDITED_UPDATED_AT_EXPRESSION] : []),
    ...relationshipFields.map((field) => field.domainConstructorArgument),
  ];
  const tombstoneConstructorArguments = [
    ...fields.map((field) => field.constantName),
    ...(audited ? [AUDITED_CREATED_AT_EXPRESSION, AUDITED_UPDATED_AT_EXPRESSION] : []),
    "DELETED_AT",
  ];

  const attributeEntries = entity.attributes.map((attribute, index) => ({ name: attribute.name, jsonLiteral: fields[index]!.jsonLiteral }));
  const relationshipEntries = relationshipFields.map((field) => ({ name: field.jsonName, jsonLiteral: field.jsonLiteral }));
  const auditedEntries = audited
    ? [
        { name: "createdAt", jsonLiteral: AUDITED_CREATED_AT_JSON },
        { name: "updatedAt", jsonLiteral: AUDITED_UPDATED_AT_JSON },
      ]
    : [];
  const createRequestBody = javaJsonBody([...attributeEntries, ...relationshipEntries]);
  const invalidIdentifierRequestBody = javaJsonBody([
    ...attributeEntries.map((entry, index) => index === identifierIndex
      ? { name: entry.name, jsonLiteral: identifierRejection.invalidJsonLiteral }
      : entry),
    ...relationshipEntries,
  ]);
  const updateRequestBody = javaJsonBody([...attributeEntries, ...relationshipEntries]);
  const patchAttributeEntries = attributeEntries.filter((_, index) => index !== identifierIndex);
  const patchRequestBody = javaJsonBody([...patchAttributeEntries, ...relationshipEntries]);
  const expectedBody = javaJsonBody([...attributeEntries, ...auditedEntries, ...relationshipEntries]);
  const tombstoneExpectedBody = javaJsonBody([
    ...attributeEntries,
    ...auditedEntries,
    { name: "deletedAt", jsonLiteral: DELETED_AT_JSON },
  ]);

  const nonIdentifierFields = entity.attributes
    .map((attribute, index) => ({ attribute, field: fields[index]! }))
    .filter(({ attribute }) => !attribute.identifier);
  const patchCommandPrefix = [
    identifierConstantName,
    ...nonIdentifierFields.flatMap(({ field }) => [field.constantName, "true"]),
  ];
  const relationshipCommandArguments = (target: JavaRestControllerTestRelationshipTemplateModel | undefined, identifierExpression: string | undefined, provided: "true" | "false") =>
    relationshipFields.flatMap((field) => field === target
      ? [identifierExpression ?? "null", provided]
      : [field.constantName, "true"]);
  const nonIdentifierAttributeEntries = attributeEntries.filter((_, index) => index !== identifierIndex);

  const optionalRelationshipPatchScenarios: JavaRestControllerTestRelationshipPatchScenario[] = relationships
    .map((relationship, index) => ({ relationship, field: relationshipFields[index]! }))
    .filter(({ relationship }) => !relationship.required)
    .map(({ relationship, field }) => {
      const otherRelationshipEntries = relationshipFields
        .filter((candidate) => candidate !== field)
        .map((candidate) => ({ name: candidate.jsonName, jsonLiteral: candidate.jsonLiteral }));
      const hasOtherPatchField = nonIdentifierAttributeEntries.length > 0 || otherRelationshipEntries.length > 0;
      const relationshipEntriesWith = (targetLiteral: string | undefined) => relationshipFields.flatMap((candidate) => {
        if (candidate !== field) return [{ name: candidate.jsonName, jsonLiteral: candidate.jsonLiteral }];
        return targetLiteral === undefined ? [] : [{ name: field.jsonName, jsonLiteral: targetLiteral }];
      });
      const testMethodSuffix = toJavaTypeName(relationship.identifierField.name);
      return {
        testMethodSuffix,
        ...(hasOtherPatchField ? {
          absentBody: javaJsonBody([...nonIdentifierAttributeEntries, ...relationshipEntriesWith(undefined)]),
          absentCommandArguments: [
            ...patchCommandPrefix,
            ...relationshipCommandArguments(field, undefined, "false"),
          ],
        } : {}),
        nullBody: javaJsonBody([...nonIdentifierAttributeEntries, ...relationshipEntriesWith("null")]),
        nullCommandArguments: [
          ...patchCommandPrefix,
          ...relationshipCommandArguments(field, "null", "true"),
        ],
        suppliedBody: javaJsonBody([...nonIdentifierAttributeEntries, ...relationshipEntriesWith(field.jsonLiteral)]),
        suppliedCommandArguments: [
          ...patchCommandPrefix,
          ...relationshipCommandArguments(field, field.constantName, "true"),
        ],
      };
    });

  return {
    packageName: `${namespace}.entrypoint.rest.domains.${domainName}`,
    imports: imports.values(),
    className: `${entityType}ControllerTests`,
    controllerType: `${entityType}Controller`,
    entityType,
    entityVariableName: toJavaFieldName(entityType),
    tombstoneType: `${entityType}Tombstone`,
    responseType: `${entityType}Response`,
    tombstoneResponseType: `${entityType}TombstoneResponse`,
    collectionPath: toRestCollectionPath(entity.name, entity.plural),
    identifierJsonName: identifier.name,
    identifierConstantName,
    identifierRequiresParsing: identifierRejection.requiresParsing,
    invalidPathLiteral: identifierRejection.invalidPathLiteral,
    invalidIdentifierRequestBody,
    useCases,
    fields,
    relationshipFields,
    entityConstructorArguments,
    tombstoneConstructorArguments,
    createCommandArguments: [
      ...identifierFirstIndexes(entity.attributes).map((index) => fields[index]!.constantName),
      ...relationshipFields.map((field) => field.constantName),
    ],
    updateCommandArguments: [
      ...identifierFirstIndexes(entity.attributes).map((index) => fields[index]!.constantName),
      ...relationshipFields.map((field) => field.constantName),
    ],
    patchCommandArguments: [
      ...patchCommandPrefix,
      ...relationshipFields.flatMap((field) => [field.constantName, "true"]),
    ],
    createRequestBody,
    createRequestMatchesExpectedBody: createRequestBody === expectedBody,
    updateRequestBody,
    patchRequestBody,
    expectedBody,
    tombstoneExpectedBody,
    hasDistinctTombstoneExpectedBody: relationships.length > 0,
    optionalRelationshipPatchScenarios,
    hasOptionalRelationshipPatchScenarios: optionalRelationshipPatchScenarios.length > 0,
  };
}
