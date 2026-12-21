import type { JavaImportCollector } from "../model/JavaImportCollector.js";
import type { JavaEntityRelationshipPersistenceModel } from "../model/JavaRelationshipPersistenceTemplateModel.js";
import type { JavaRepositoryMethodTemplateModel } from "../model/JavaSpringDataRepositoryTemplateModel.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";

export const WRITE_READ_METHOD = "findForWrite";

/**
 * Repository methods a relationship needs: parent fetch overrides on every read,
 * pessimistic parent locks, and active-child existence checks. Empty for entities
 * that take no part in a relationship.
 */
export function createJavaRelationshipRepositoryMethods(
  models: readonly JavaEntityRelationshipPersistenceModel[],
  entityIndex: number,
  identifierType: string,
  identifierName: string,
  imports: JavaImportCollector,
): readonly JavaRepositoryMethodTemplateModel[] {
  const model = models[entityIndex]!;
  const persistenceType = `${toJavaTypeName(model.entityName)}Entity`;
  const methods: JavaRepositoryMethodTemplateModel[] = [];

  if (model.parents.length > 0) {
    const paths = model.fetch.entityGraphAttributePaths;
    imports.add("com.querydsl.core.types.Predicate");
    imports.add("org.springframework.data.domain.Page");
    imports.add("org.springframework.data.domain.Pageable");
    imports.add("org.springframework.data.jpa.repository.EntityGraph");
    imports.add("java.util.List");
    imports.add("java.util.Optional");
    methods.push(
      { override: true, entityGraphAttributePaths: paths, returnType: `Optional<${persistenceType}>`, name: "findById", parameters: [{ type: identifierType, name: identifierName }] },
      { override: true, entityGraphAttributePaths: paths, returnType: `List<${persistenceType}>`, name: "findAll", parameters: [{ type: "Predicate", name: "predicate" }] },
      { override: true, entityGraphAttributePaths: paths, returnType: `Page<${persistenceType}>`, name: "findAll", parameters: [{ type: "Predicate", name: "predicate" }, { type: "Pageable", name: "pageable" }] },
      // Writes read the record before they can lock its parents. This read must leave the parents as
      // uninitialised proxies: a parent loaded here would be a stale copy that the later lock query
      // returns instead of the row it has just locked.
      {
        override: false,
        query: `select e from ${persistenceType} e where e.${identifierName} = :${identifierName}`,
        returnType: `Optional<${persistenceType}>`,
        name: WRITE_READ_METHOD,
        parameters: [{ type: identifierType, name: identifierName, queryParameter: identifierName }],
      },
    );
    imports.add("org.springframework.data.jpa.repository.Query");
    imports.add("org.springframework.data.repository.query.Param");
  }

  for (const lockQuery of model.parentLockQueries) {
    imports.add("jakarta.persistence.LockModeType");
    imports.add("org.springframework.data.jpa.repository.Lock");
    imports.add("org.springframework.data.jpa.repository.Query");
    imports.add("org.springframework.data.repository.query.Param");
    imports.add("java.util.List");
    imports.add("java.util.Optional");
    if (lockQuery.batch) imports.add("java.util.Collection");
    methods.push({
      override: false,
      lockMode: "PESSIMISTIC_WRITE",
      query: lockQuery.query,
      returnType: lockQuery.batch ? `List<${persistenceType}>` : `Optional<${persistenceType}>`,
      name: lockQuery.methodName,
      parameters: lockQuery.batch
        ? [{ type: `Collection<${identifierType}>`, name: "ids", queryParameter: "ids" }]
        : [{ type: identifierType, name: identifierName, queryParameter: identifierName }],
    });
  }

  for (const guard of models.flatMap((candidate) => candidate.deleteGuards).filter((candidate) => candidate.childEntityName === model.entityName)) {
    imports.add("org.springframework.data.jpa.repository.Query");
    imports.add("org.springframework.data.repository.query.Param");
    imports.add(guard.parentIdentifierImport);
    methods.push({
      override: false,
      query: guard.query,
      returnType: "boolean",
      name: guard.existsMethodName,
      parameters: [{ type: guard.parentIdentifierType, name: "parentId", queryParameter: "parentId" }],
    });
  }
  return methods;
}
