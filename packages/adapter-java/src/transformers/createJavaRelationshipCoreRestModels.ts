import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { JavaTestFixtureValueResolver } from "../fixtures/JavaTestFixtureValueResolver.js";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { JavaTypeResolver } from "../types/JavaTypeResolver.js";
import { planJavaRelationshipNames, type JavaRelationshipName } from "../validation/JavaRelationshipNamingPlan.js";
import type { JavaSyntheticFieldModel } from "./createJavaEntityTemplateModel.js";

/** Prepared representations only; these do not enable relationship generation. */
export interface JavaRelationshipCoreRestModel {
  readonly domainField: JavaSyntheticFieldModel;
  readonly identifierField: { readonly name: string; readonly type: string; readonly import?: string; readonly required: boolean };
  readonly patchPresenceField: { readonly name: string; readonly type: "boolean" };
  readonly responseExpression: string;
  readonly identifierFixtureExpression: string;
  readonly identifierFixtureJsonLiteral: string;
  readonly domainFixtureExpression: string;
  readonly domainFixtureImports: readonly string[];
  readonly required: boolean;
}

function relationshipIdentifierFixture(
  relationship: JavaRelationshipName,
  fixtureResolver: JavaTestFixtureValueResolver,
) {
  return fixtureResolver.resolve(relationship.identifierPrimitiveType, relationship.relationshipIndex + 1);
}

export function createJavaDomainFixtureExpression(
  target: Entity,
  application: ApplicationModel,
  allRelationships: readonly JavaRelationshipName[],
  namespace: string,
  imports: JavaImportCollector,
  options: {
    readonly identifierOverride?: { readonly name: string; readonly expression: string };
    readonly fixtureResolver?: JavaTestFixtureValueResolver;
    readonly typeResolver?: JavaTypeResolver;
    readonly stack?: readonly string[];
  } = {},
): string {
  const fixtureResolver = options.fixtureResolver ?? new JavaTestFixtureValueResolver();
  const typeResolver = options.typeResolver ?? new JavaTypeResolver();
  const stack = options.stack ?? [];
  if (stack.includes(target.name)) {
    throw new Error(`Cannot construct a domain fixture for '${target.name}' because its required relationships form a cycle.`);
  }
  imports.add(`${namespace}.core.domains.${toJavaPackageSegment(target.name)}.model.${toJavaTypeName(target.name)}`);
  const targetIndex = application.entities.findIndex((entity) => entity.name === target.name);
  if (targetIndex < 0) {
    throw new Error(`Relationship target '${target.name}' does not exist in the application model.`);
  }
  const argumentsList: string[] = [];
  target.attributes.forEach((attribute, index) => {
    imports.add(typeResolver.resolve(attribute.type).import);
    if (options.identifierOverride?.name === attribute.name) {
      argumentsList.push(options.identifierOverride.expression);
      return;
    }
    argumentsList.push(fixtureResolver.resolve(attribute.type, index).javaExpression);
  });
  if (target.audited === true) {
    imports.add("java.time.LocalDateTime");
    argumentsList.push('LocalDateTime.parse("2026-01-15T10:30:00")', 'LocalDateTime.parse("2026-01-15T10:31:00")');
  }
  for (const relationship of allRelationships.filter((candidate) => candidate.entityIndex === targetIndex)) {
    if (!relationship.required) {
      argumentsList.push("null");
      continue;
    }
    const nestedTarget = application.entities.find((entity) => entity.name === relationship.targetEntityName);
    if (nestedTarget === undefined) {
      throw new Error(`Relationship target '${relationship.targetEntityName}' does not exist in the application model.`);
    }
    const identifierFixture = relationshipIdentifierFixture(relationship, fixtureResolver);
    argumentsList.push(createJavaDomainFixtureExpression(nestedTarget, application, allRelationships, namespace, imports, {
      identifierOverride: { name: relationship.identifierName, expression: identifierFixture.javaExpression },
      fixtureResolver,
      typeResolver,
      stack: [...stack, target.name],
    }));
  }
  return `new ${toJavaTypeName(target.name)}(${argumentsList.join(", ")})`;
}

export function createJavaRelationshipCoreRestModels(
  relationships: readonly JavaRelationshipName[],
  application: ApplicationModel,
  namespace: string,
  fixtureResolver: JavaTestFixtureValueResolver = new JavaTestFixtureValueResolver(),
): readonly JavaRelationshipCoreRestModel[] {
  const allRelationships = planJavaRelationshipNames(application).relationships;
  return relationships.map((relationship) => {
    const getter = `get${relationship.property[0]?.toUpperCase() ?? ""}${relationship.property.slice(1)}`;
    const idGetter = `get${relationship.identifierName[0]?.toUpperCase() ?? ""}${relationship.identifierName.slice(1)}`;
    const identifierFixture = relationshipIdentifierFixture(relationship, fixtureResolver);
    const imports = new JavaImportCollector();
    imports.add(relationship.identifierImport);
    const target = application.entities.find((entity) => entity.name === relationship.targetEntityName);
    if (target === undefined) {
      throw new Error(`Relationship target '${relationship.targetEntityName}' does not exist in the application model.`);
    }
    const domainFixtureExpression = createJavaDomainFixtureExpression(target, application, allRelationships, namespace, imports, {
      identifierOverride: { name: relationship.identifierName, expression: identifierFixture.javaExpression },
      fixtureResolver,
      stack: [],
    });
    return {
      domainField: {
        name: relationship.property,
        type: relationship.targetType,
        import: `${namespace}.core.domains.${relationship.targetPackageSegment}.model.${relationship.targetType}`,
        ...(relationship.required ? { required: true } : {}),
      },
      identifierField: {
        name: relationship.commandProperty,
        type: relationship.identifierType,
        ...(relationship.identifierImport === undefined ? {} : { import: relationship.identifierImport }),
        required: relationship.required,
      },
      patchPresenceField: { name: `${relationship.commandProperty}Provided`, type: "boolean" },
      responseExpression: `entity.${getter}() == null ? null : entity.${getter}().${idGetter}()`,
      required: relationship.required,
      identifierFixtureExpression: identifierFixture.javaExpression,
      identifierFixtureJsonLiteral: identifierFixture.jsonLiteral,
      domainFixtureExpression,
      domainFixtureImports: imports.values(),
    };
  });
}
