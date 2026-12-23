import type { Entity } from "@corporate-code-generator/core";
import { JavaTestFixtureValueResolver } from "../fixtures/JavaTestFixtureValueResolver.js";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import type { JavaPagingPersistenceTestOrderScenario, JavaPagingPersistenceTestScenario, JavaPagingPersistenceTestTemplateModel } from "../model/JavaPagingPersistenceTestTemplateModel.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaPluralTypeName } from "../naming/JavaPluralTypeName.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { selectTiedSortAttribute } from "../rules/JavaTiedSortAttributeRule.js";
import { JavaTypeResolver } from "../types/JavaTypeResolver.js";

const recordCount = 5;
const pageSize = 2;
const totalPages = Math.ceil(recordCount / pageSize);

/**
 * Builds the model for `<Entity>PagingPersistenceTests` (Milestone 6.16). The identifier is distinct
 * in every record. `scenarios` assert page metadata and item counts; `orderScenarios` walk every
 * page and compare the exact identifiers (Milestone 6.52): without a sort, and with a sort on an
 * attribute that has the same value in every record.
 */
export function createJavaPagingPersistenceTestModel(
  entity: Entity,
  namespace: string,
  typeResolver: JavaTypeResolver = new JavaTypeResolver(),
  fixtureResolver: JavaTestFixtureValueResolver = new JavaTestFixtureValueResolver(),
): JavaPagingPersistenceTestTemplateModel {
  const domainName = toJavaPackageSegment(entity.name);
  const entityType = toJavaTypeName(entity.name);
  const pageUseCaseType = `Find${toJavaPluralTypeName(entity.name, entity.plural)}PageUseCase`;

  const imports = new JavaImportCollector();
  imports.add(`${namespace}.core.common.paging.PageRequest`);
  imports.add(`${namespace}.core.common.paging.PageResult`);
  imports.add(`${namespace}.core.domains.${domainName}.model.${entityType}`);
  imports.add(`${namespace}.core.domains.${domainName}.usecase.find.${pageUseCaseType}`);
  imports.add(`${namespace}.infra.database.domains.${domainName}.entity.${entityType}Entity`);
  imports.add(`${namespace}.infra.database.domains.${domainName}.repository.${entityType}Repository`);
  imports.add("java.util.List");
  imports.add("org.junit.jupiter.api.AfterEach");
  imports.add("org.junit.jupiter.api.BeforeEach");
  imports.add("org.junit.jupiter.api.Test");
  imports.add("org.springframework.beans.factory.annotation.Autowired");
  imports.add("org.springframework.boot.test.context.SpringBootTest");
  imports.add("org.springframework.test.context.ActiveProfiles");

  if (entity.audited === true) {
    imports.add("java.time.LocalDateTime");
  }
  const identifier = entity.attributes.find((attribute) => attribute.identifier);
  if (identifier === undefined) throw new Error(`Cannot generate paging persistence test for entity '${entity.name}' without an identifier.`);
  const tied = selectTiedSortAttribute(entity);
  const orderScenarios: JavaPagingPersistenceTestOrderScenario[] = [{ methodName: "shouldOrderByIdentifierWithoutSort", pageRequestArguments: `page, ${pageSize}` }];
  if (tied !== undefined) {
    imports.add(`${namespace}.core.common.paging.SortOrder`);
    orderScenarios.push({ methodName: "shouldOrderTiedRecordsByIdentifier", pageRequestArguments: `page, ${pageSize}, List.of(SortOrder.asc(${JSON.stringify(tied.name)}))` });
  }
  imports.add("java.util.ArrayList");
  // Saved from the last identifier to the first, so the insertion order never passes for the identifier order.
  const records = Array.from({ length: recordCount }, (unused, position) => {
    const index = recordCount - 1 - position;
    const attributeConstructorArguments = entity.attributes.map((attribute) => {
      const javaType = typeResolver.resolve(attribute.type);
      imports.add(javaType.import);
      return fixtureResolver.resolve(attribute.type, attribute === tied ? 0 : index).javaExpression;
    });
    return {
      constructorArguments: entity.audited === true
        ? [...attributeConstructorArguments, 'LocalDateTime.parse("2026-01-15T10:30:00")', 'LocalDateTime.parse("2026-01-15T10:31:00")']
        : attributeConstructorArguments,
    };
  });

  const scenarios: JavaPagingPersistenceTestScenario[] = [
    scenario("shouldReturnFirstPage", 0),
    scenario("shouldReturnSecondPage", 1),
    scenario("shouldReturnLastPage", 2),
    scenario("shouldReturnEmptyPageOutOfRange", 10),
  ];

  return {
    packageName: `${namespace}.persistence`,
    imports: imports.values(),
    className: `${entityType}PagingPersistenceTests`,
    activeProfile: "test",
    entityType,
    persistenceEntityType: `${entityType}Entity`,
    repositoryType: `${entityType}Repository`,
    repositoryFieldName: toJavaFieldName(`${entityType}Repository`),
    useCaseType: pageUseCaseType,
    useCaseFieldName: toJavaFieldName(pageUseCaseType),
    executeMethodName: "execute",
    pageRequestType: "PageRequest",
    pageRequestFactoryMethodName: "of",
    pageResultType: "PageResult",
    records,
    scenarios,

    walkTotalPages: totalPages,
    identifierJavaType: typeResolver.resolve(identifier.type).name,
    identifierAccessorName: `get${toJavaTypeName(identifier.name)}`,
    orderedIdentifiers: Array.from({ length: recordCount }, (unused, index) => fixtureResolver.resolve(identifier.type, index).javaExpression),
    orderScenarios,
  };
}

function scenario(methodName: string, page: number): JavaPagingPersistenceTestScenario {
  const remaining = recordCount - page * pageSize;
  const expectedItemCount = Math.max(0, Math.min(pageSize, remaining));
  return {
    methodName,
    page,
    size: pageSize,
    expectedItemCount,
    expectedTotalItems: recordCount,
    expectedTotalPages: totalPages,
  };
}
