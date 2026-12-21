import type { Entity } from "@corporate-code-generator/core";
import { JavaTestFixtureValueResolver } from "../fixtures/JavaTestFixtureValueResolver.js";
import { resolveJavaJsonTextExpectation } from "../fixtures/JavaJsonTextExpectation.js";
import { resolveIdentifierRejectionFixture } from "../fixtures/IdentifierRejectionFixture.js";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import type { JavaHttpUpdateTestTemplateModel, JavaHttpUpdateTestFixture } from "../model/JavaHttpUpdateTestTemplateModel.js";
import { toJavaConstantName } from "../naming/JavaConstantName.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { toRestCollectionPath } from "../naming/RestCollectionPath.js";
import { JavaTypeResolver } from "../types/JavaTypeResolver.js";

export function createJavaHttpUpdateTestModel(
  entity: Entity,
  namespace: string,
  typeResolver: JavaTypeResolver = new JavaTypeResolver(),
  fixtureResolver: JavaTestFixtureValueResolver = new JavaTestFixtureValueResolver(),
): JavaHttpUpdateTestTemplateModel {
  const domainName = toJavaPackageSegment(entity.name);
  const entityType = toJavaTypeName(entity.name);
  const identifierIndex = entity.attributes.findIndex((attribute) => attribute.identifier);
  const identifier = entity.attributes[identifierIndex];
  if (identifier === undefined) throw new Error(`Cannot generate the HTTP update test for entity '${entity.name}' without an identifier.`);
  const identifierRejection = resolveIdentifierRejectionFixture(identifier.type);
  const valueIndex = entity.attributes.findIndex((attribute) => !attribute.identifier);
  const valueAttribute = entity.attributes[valueIndex];
  if (valueAttribute === undefined) throw new Error(`Cannot generate the HTTP update test for entity '${entity.name}' without a non-identifier attribute.`);
  // Only a required attribute is rejected when missing; an entity whose attributes are all optional has no such scenario.
  const requiredValueAttribute = entity.attributes.find((attribute) => !attribute.identifier && attribute.required === true);

  const imports = new JavaImportCollector();
  imports.add(`${namespace}.infra.database.domains.${domainName}.entity.${entityType}Entity`);
  imports.add(`${namespace}.infra.database.domains.${domainName}.repository.${entityType}Repository`);
  imports.add("com.fasterxml.jackson.databind.JsonNode");
  imports.add("com.fasterxml.jackson.databind.ObjectMapper");
  imports.add("java.net.URI");
  imports.add("java.net.http.HttpClient");
  imports.add("java.net.http.HttpRequest");
  imports.add("java.net.http.HttpResponse");
  imports.add("org.junit.jupiter.api.AfterEach");
  imports.add("org.junit.jupiter.api.Test");
  imports.add("org.springframework.beans.factory.annotation.Autowired");
  imports.add("org.springframework.boot.test.context.SpringBootTest");
  imports.add("org.springframework.boot.test.web.server.LocalServerPort");
  imports.add("org.springframework.test.context.ActiveProfiles");

  const occurrences = new Map<string, number>();
  const fixtures = entity.attributes.map((attribute) => {
    const occurrenceIndex = occurrences.get(attribute.type) ?? 0;
    occurrences.set(attribute.type, occurrenceIndex + 1);
    const javaType = typeResolver.resolve(attribute.type);
    const constantName = toJavaConstantName(`${entity.name}_${attribute.name}`);
    const updatedConstantName = attribute.identifier ? undefined : toJavaConstantName(`${entity.name}_updated_${attribute.name}`);
    const expectedJsonText = resolveJavaJsonTextExpectation(javaType.name, updatedConstantName ?? constantName);
    imports.add(javaType.import);
    if (expectedJsonText.import !== undefined) imports.add(expectedJsonText.import);
    return {
      constantName,
      type: javaType.name,
      javaExpression: fixtureResolver.resolve(attribute.type, occurrenceIndex).javaExpression,
      jsonLiteral: fixtureResolver.resolve(attribute.type, occurrenceIndex).jsonLiteral,
      jsonName: attribute.name,
      accessorName: `get${toJavaTypeName(attribute.name)}`,
      updatedConstantName,
      expectedJsonTextExpression: expectedJsonText.comparisonExpression,
    } satisfies JavaHttpUpdateTestFixture;
  });

  const updatedFixtures = entity.attributes.map((attribute, index) => {
    if (attribute.identifier) return fixtures[index]!;
    const javaType = typeResolver.resolve(attribute.type);
    const constantName = toJavaConstantName(`${entity.name}_updated_${attribute.name}`);
    const expectedJsonText = resolveJavaJsonTextExpectation(javaType.name, constantName);
    return {
      constantName,
      type: javaType.name,
      javaExpression: fixtureResolver.resolve(attribute.type, (occurrences.get(attribute.type) ?? 1)).javaExpression,
      jsonLiteral: fixtureResolver.resolve(attribute.type, (occurrences.get(attribute.type) ?? 1)).jsonLiteral,
      jsonName: attribute.name,
      accessorName: `get${toJavaTypeName(attribute.name)}`,
      updatedConstantName: constantName,
      expectedJsonTextExpression: expectedJsonText.comparisonExpression,
    } satisfies JavaHttpUpdateTestFixture;
  });

  const updatedValues = entity.attributes.map((attribute, index) => updatedFixtures[index]!.jsonLiteral);
  const missingValueValues = entity.attributes
    .filter((attribute) => !attribute.identifier && attribute !== requiredValueAttribute)
    .map((attribute) => updatedFixtures[entity.attributes.indexOf(attribute)]!.jsonLiteral);
  const missingValueAttributes = entity.attributes.filter((attribute) => !attribute.identifier && attribute !== requiredValueAttribute);

  // Seeds the pre-existing WalletEntity that the HTTP PUT will update. createdAt/updatedAt on the entity
  // returned by the API are NOT asserted against these literals (updatedAt is server-recomputed on update),
  // so only entityConstructorArguments needs the audited extension — `fixtures`/`updatedFixtures` (which
  // drive the JSON/accessor assertions) are intentionally left untouched.
  if (entity.audited === true) {
    imports.add("java.time.LocalDateTime");
  }
  const entityConstructorArguments = entity.audited === true
    ? [...fixtures.map((fixture) => fixture.constantName), 'LocalDateTime.parse("2026-01-15T10:30:00")', 'LocalDateTime.parse("2026-01-15T10:31:00")']
    : fixtures.map((fixture) => fixture.constantName);

  return {
    packageName: `${namespace}.http`,
    imports: imports.values(),
    className: `${entityType}HttpUpdateTests`,
    activeProfile: "test",
    endpointPath: toRestCollectionPath(entity.name, entity.plural),
    entityType: `${entityType}Entity`,
    persistenceEntityType: `${entityType}Entity`,
    repositoryType: `${entityType}Repository`,
    repositoryFieldName: toJavaFieldName(`${entityType}Repository`),
    identifierConstantName: fixtures[identifierIndex]!.constantName,
    missingIdentifierExpression: fixtureResolver.resolve(identifier.type, (occurrences.get(identifier.type) ?? 1)).javaExpression,
    identifierRequiresParsing: identifierRejection.requiresParsing,
    invalidIdentifierPathLiteral: identifierRejection.invalidPathLiteral,
    entityConstructorArguments,
    validUpdatePayloadExpression: toJsonStringLiteral(entity.attributes.filter((attribute) => !attribute.identifier), updatedValues.filter((_, index) => entity.attributes[index]?.identifier !== true)),
    hasRequiredValueScenario: requiredValueAttribute !== undefined,
    missingValuePayloadExpression: requiredValueAttribute === undefined ? JSON.stringify("{}") : toJsonStringLiteral(missingValueAttributes, missingValueValues),
    invalidJsonPayloadExpression: JSON.stringify("{not-json"),
    fixtures,
    updatedFixtures: updatedFixtures.filter((fixture, index) => !entity.attributes[index]!.identifier),
  };
}

function toJsonStringLiteral(
  attributes: readonly { readonly name: string }[],
  values: readonly string[],
): string {
  const fields = attributes.map((attribute, index) => `${JSON.stringify(attribute.name)}:${values[index]!}`);
  return JSON.stringify(`{${fields.join(",")}}`);
}
