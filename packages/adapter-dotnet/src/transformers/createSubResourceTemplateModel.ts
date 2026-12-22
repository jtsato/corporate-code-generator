import type {
  DotNetEntityNamesTemplateModel,
  DotNetEntityNamespacesTemplateModel,
  DotNetPagingTemplateModel,
  DotNetSubResourceTemplateModel,
  DotNetViolationTemplateModel,
} from "../model/DotNetTemplateModels.js";
import type { RelationshipNames } from "../naming/RelationshipNames.js";
import { VALIDATION_DEFAULT_MESSAGE, requiredDefaultMessage } from "../rules/CoreMessageRules.js";
import { INVALID_VALUE_DEFAULT_MESSAGE } from "../rules/WebMessageRules.js";

/** What the sub-resource of one relationship is derived from; the application transformer resolves all of it. */
export interface SubResourceSource {
  readonly names: RelationshipNames;
  readonly child: {
    readonly typeName: string;
    readonly names: DotNetEntityNamesTemplateModel;
    readonly namespaces: DotNetEntityNamespacesTemplateModel;
    readonly route: string;
    readonly tag: string;
    readonly mapMethodName: string;
    readonly parentSteps: DotNetSubResourceTemplateModel["childParentSteps"];
  };
  readonly parent: Omit<DotNetSubResourceTemplateModel["parent"], "path"> & {
    readonly identifierJsonName: string;
    readonly route: string;
  };
  readonly foreignKey: {
    readonly inputType: string;
    readonly queryValue: string;
    readonly violation: DotNetViolationTemplateModel;
    readonly sampleValue: string;
    readonly routeText: string;
    readonly secondJsonValue: string;
    readonly secondRouteText: string;
    /** Whether the route text is parsed, and so can be malformed. */
    readonly parsed: boolean;
  };
  readonly paging: DotNetPagingTemplateModel;
  readonly childSampleBody: string;
  readonly childSecondBody: string;
  readonly childIdentifier: { readonly jsonName: string; readonly routeText: string; readonly secondRouteText: string };
  readonly validationMessageKey: string;
}

/** The records of one parent: one read-only collection per relationship (ADR-134). */
export function subResourceModel(source: SubResourceSource): DotNetSubResourceTemplateModel {
  const { names, child, parent, foreignKey, childIdentifier } = source;
  const segment = names.property.slice(0, -"Id".length);
  const pathOf = (identifier: string): string => names.route.replace("{id}", identifier);
  const { identifierJsonName, route: parentRoute, ...parentModel } = parent;

  return {
    typeName: child.typeName,
    childNames: child.names,
    namespaces: child.namespaces,
    names: {
      query: names.types.getPageQuery,
      queryValidator: names.types.getPageQueryValidator,
      useCaseInterface: names.types.getPageUseCaseInterface,
      useCase: names.types.getPageUseCase,
      useCaseTests: `${names.types.getPageUseCase}Tests`,
      endpointTests: `${names.operationName}EndpointTests`,
      relationshipTests: `${names.operationName}HttpTests`,
    },
    route: names.route,
    tag: child.tag,
    operationName: names.operationName,
    handlerName: `GetPageBy${segment}Async`,
    presenterMethod: `ToPageBy${segment}Query`,
    childRoute: child.route,
    mapMethodName: child.mapMethodName,
    childParentSteps: child.parentSteps,
    invalidRequestMessage: VALIDATION_DEFAULT_MESSAGE,
    invalidValueMessage: INVALID_VALUE_DEFAULT_MESSAGE,
    property: names.property,
    field: names.jsonName,
    inputType: foreignKey.inputType,
    queryValue: foreignKey.queryValue,
    violations: [foreignKey.violation],
    validationMessageKey: source.validationMessageKey,
    paging: source.paging,
    sampleValue: foreignKey.sampleValue,
    samplePath: pathOf(foreignKey.routeText),
    otherSamplePath: pathOf(foreignKey.secondRouteText),
    malformedIdentifierTests: foreignKey.parsed ? [{ path: pathOf("rejected-value"), field: identifierJsonName }] : [],
    parent: { ...parentModel, path: `${parentRoute}/${foreignKey.routeText}` },
    childSampleBody: source.childSampleBody,
    childSecondBody: source.childSecondBody,
    childIdentifierJsonName: childIdentifier.jsonName,
    childPath: `${child.route}/${childIdentifier.routeText}`,
    childSampleText: childIdentifier.routeText,
    childSecondText: childIdentifier.secondRouteText,
    movedPatchBody: `{"${names.jsonName}":${foreignKey.secondJsonValue}}`,
    nullPatchBody: `{"${names.jsonName}":null}`,
    clearTests: names.required ? [] : [{ methodName: "RemovesTheParentWhenAPatchSendsNull" }],
    rejectNullTests: names.required
      ? [{ methodName: "RejectsAPatchThatRemovesARequiredParent", message: requiredDefaultMessage(names.jsonName) }]
      : [],
  };
}
