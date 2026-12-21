import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { JavaTestFixtureValueResolver } from "../fixtures/JavaTestFixtureValueResolver.js";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import type { JavaRelationshipHttpTestTemplateModel } from "../model/JavaRelationshipHttpTestTemplateModel.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { toRestCollectionPath } from "../naming/RestCollectionPath.js";
import { planJavaRelationshipNames, type JavaRelationshipName } from "../validation/JavaRelationshipNamingPlan.js";

/** A JSON body as the text of a Java string literal. */
function javaStringLiteral(json: string): string {
  return JSON.stringify(json);
}

/**
 * End-to-end HTTP scenarios for an entity that has parents. Every target (and, transitively,
 * its own targets) is created through its own endpoint first, so the test exercises the whole
 * chain from the REST contract down to the database.
 */
export function createJavaRelationshipHttpTestModel(
  application: ApplicationModel,
  entityIndex: number,
  namespace: string,
  fixtureResolver: JavaTestFixtureValueResolver = new JavaTestFixtureValueResolver(),
): JavaRelationshipHttpTestTemplateModel {
  const plan = planJavaRelationshipNames(application).relationships;
  const entity = application.entities[entityIndex]!;
  const own = plan.filter((relationship) => relationship.entityIndex === entityIndex);
  if (own.length === 0) throw new Error(`Cannot generate the relationship HTTP test for '${entity.name}' without relationships.`);

  const identifierOf = (target: Entity) => target.attributes.find((attribute) => attribute.identifier)!;
  const parentIdLiteral = (target: Entity) => fixtureResolver.resolve(identifierOf(target).type, 1).jsonLiteral;
  const textOf = (literal: string): string => String(JSON.parse(literal));

  const bodyOf = (target: Entity, id: string, relationships: readonly JavaRelationshipName[]): string => {
    const values: Record<string, unknown> = {};
    target.attributes.forEach((attribute, index) => {
      values[attribute.name] = JSON.parse(attribute.identifier ? id : fixtureResolver.resolve(attribute.type, index).jsonLiteral);
    });
    for (const relationship of relationships) {
      const parent = application.entities.find((candidate) => candidate.name === relationship.targetEntityName)!;
      values[relationship.commandProperty] = JSON.parse(parentIdLiteral(parent));
    }
    return JSON.stringify(values);
  };
  const relationshipsOf = (target: Entity) => plan.filter((relationship) => application.entities[relationship.entityIndex] === target);

  const chain: Entity[] = [];
  const visit = (target: Entity): void => {
    if (chain.includes(target)) return;
    for (const relationship of relationshipsOf(target)) visit(application.entities.find((candidate) => candidate.name === relationship.targetEntityName)!);
    chain.push(target);
  };
  for (const relationship of own) visit(application.entities.find((candidate) => candidate.name === relationship.targetEntityName)!);

  const childId = fixtureResolver.resolve(identifierOf(entity).type, 0).jsonLiteral;
  const imports = new JavaImportCollector();
  for (const type of [
    "com.fasterxml.jackson.databind.JsonNode", "com.fasterxml.jackson.databind.ObjectMapper", "java.net.URI", "java.net.http.HttpClient",
    "java.net.http.HttpRequest", "java.net.http.HttpResponse", "org.junit.jupiter.api.AfterEach", "org.junit.jupiter.api.Test",
    "org.springframework.beans.factory.annotation.Autowired", "org.springframework.boot.test.context.SpringBootTest",
    "org.springframework.boot.test.web.server.LocalServerPort", "org.springframework.test.context.ActiveProfiles",
  ]) imports.add(type);
  const repositories = [entity, ...[...chain].reverse()].map((target) => {
    const type = `${toJavaTypeName(target.name)}Repository`;
    imports.add(`${namespace}.infra.database.domains.${toJavaPackageSegment(target.name)}.repository.${type}`);
    return { type, fieldName: toJavaFieldName(type) };
  });

  const first = own[0]!;
  const firstParent = application.entities.find((candidate) => candidate.name === first.targetEntityName)!;
  const firstParentId = textOf(parentIdLiteral(firstParent));
  const missingId = textOf(fixtureResolver.resolve(identifierOf(firstParent).type, 7).jsonLiteral);
  const firstAttribute = entity.attributes.find((attribute) => !attribute.identifier);
  const patchedValue = firstAttribute === undefined ? undefined : fixtureResolver.resolve(firstAttribute.type, 20).jsonLiteral;
  const requiredOwn = own.find((relationship) => relationship.required);
  const optionalOwn = own.find((relationship) => !relationship.required);
  return {
    packageName: `${namespace}.http`,
    imports: imports.values(),
    className: `${toJavaTypeName(entity.name)}HttpRelationshipTests`,
    activeProfile: "test",
    entityType: toJavaTypeName(entity.name),
    endpointPath: toRestCollectionPath(entity.name, entity.plural),
    repositories,
    parentSteps: chain.map((target) => ({
      path: toRestCollectionPath(target.name, target.plural),
      bodyLiteral: javaStringLiteral(bodyOf(target, parentIdLiteral(target), relationshipsOf(target))),
    })),
    childBodyLiteral: javaStringLiteral(bodyOf(entity, childId, own)),
    childId: textOf(childId),
    childIdentifierJsonName: identifierOf(entity).name,
    relationships: own.map((relationship) => ({
      jsonName: relationship.commandProperty,
      parentId: textOf(parentIdLiteral(application.entities.find((candidate) => candidate.name === relationship.targetEntityName)!)),
    })),
    parentPath: toRestCollectionPath(firstParent.name, firstParent.plural),
    parentId: firstParentId,
    missingParentId: missingId,
    subResourcePath: first.route.replace("{id}", firstParentId),
    missingSubResourcePath: first.route.replace("{id}", missingId),
    ...(firstAttribute === undefined || patchedValue === undefined ? {} : {
      patchAttribute: { bodyLiteral: javaStringLiteral(JSON.stringify({ [firstAttribute.name]: JSON.parse(patchedValue) })), jsonName: firstAttribute.name, expectedText: textOf(patchedValue) },
    }),
    ...(requiredOwn === undefined ? {} : { requiredRelationship: { jsonName: requiredOwn.commandProperty } }),
    ...(optionalOwn === undefined ? {} : { optionalRelationship: { jsonName: optionalOwn.commandProperty } }),
    hasChildMessageKey: `${toJavaPackageSegment(firstParent.name)}.has-${toRestCollectionPath(entity.name, entity.plural).slice(1)}`,
  };
}
