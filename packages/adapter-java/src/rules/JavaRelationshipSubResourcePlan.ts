import type { ApplicationModel, PrimitiveType } from "@corporate-code-generator/core";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaPluralTypeName } from "../naming/JavaPluralTypeName.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { planJavaRelationshipNames } from "../validation/JavaRelationshipNamingPlan.js";

/**
 * One read-only sub-resource per many-to-one relationship: the records of the child entity
 * that belong to one parent, for example {@code GET /customers/{id}/orders}. Core, REST and
 * configuration all take their names from this plan so they cannot drift apart.
 */
export interface JavaSubResourcePlan {
  readonly childIndex: number;
  readonly childType: string;
  readonly childPackageSegment: string;
  readonly parentType: string;
  readonly parentPackageSegment: string;
  readonly parentIdentifierType: string;
  readonly parentIdentifierImport?: string;
  readonly parentIdentifierPrimitiveType: PrimitiveType;
  /** Request path below the application root, with the parent identifier as {id}. */
  readonly route: string;
  /** Filter field that selects the child records of one parent. */
  readonly filterField: string;
  readonly useCaseType: string;
  readonly interactorType: string;
  readonly parentUseCaseType: string;
  readonly childUseCaseType: string;
  readonly beanMethodName: string;
  readonly controllerType: string;
  readonly relationshipName: string;
}

export function planJavaSubResources(application: ApplicationModel): readonly JavaSubResourcePlan[] {
  return planJavaRelationshipNames(application).relationships.map((relationship) => {
    const child = application.entities[relationship.entityIndex]!;
    const childPlural = toJavaPluralTypeName(child.name, child.plural);
    const qualifier = toJavaTypeName(relationship.property);
    const useCaseType = `Find${childPlural}By${qualifier}UseCase`;
    return {
      childIndex: relationship.entityIndex,
      childType: toJavaTypeName(child.name),
      childPackageSegment: toJavaPackageSegment(child.name),
      parentType: relationship.targetType,
      parentPackageSegment: relationship.targetPackageSegment,
      parentIdentifierType: relationship.identifierType,
      ...(relationship.identifierImport === undefined ? {} : { parentIdentifierImport: relationship.identifierImport }),
      parentIdentifierPrimitiveType: relationship.identifierPrimitiveType,
      route: relationship.route,
      filterField: relationship.commandProperty,
      useCaseType,
      interactorType: `${useCaseType}Interactor`,
      parentUseCaseType: `Find${relationship.targetType}ByIdUseCase`,
      childUseCaseType: `Find${childPlural}ByFilterPageUseCase`,
      beanMethodName: toJavaFieldName(useCaseType),
      controllerType: `${qualifier}${childPlural}Controller`,
      relationshipName: relationship.property,
    };
  });
}
