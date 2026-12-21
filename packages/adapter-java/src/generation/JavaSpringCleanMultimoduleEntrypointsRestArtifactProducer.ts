import type {
  ApplicationModel,
  GenerationArtifactProducer,
  GenerationRequest,
  PrimitiveType,
  TemplateInvocation,
} from "@corporate-code-generator/core";
import { validateJavaApplication } from "../validation/JavaModelValidator.js";
import { JavaImportCollector } from "../model/JavaImportCollector.js";
import type { JavaDelegatingRestControllerTemplateModel } from "../model/JavaDelegatingRestControllerTemplateModel.js";
import type { JavaCreateRestRequestTemplateModel } from "../model/JavaCreateRestRequestTemplateModel.js";
import type { JavaUpdateRestRequestTemplateModel } from "../model/JavaUpdateRestRequestTemplateModel.js";
import type { JavaPatchRestRequestTemplateModel } from "../model/JavaPatchRestRequestTemplateModel.js";
import type { JavaFactoryRestResponseTemplateModel } from "../model/JavaFactoryRestResponseTemplateModel.js";
import { toJavaFieldName } from "../naming/JavaFieldName.js";
import { toJavaPackageSegment } from "../naming/JavaPackageSegment.js";
import { toJavaPluralTypeName } from "../naming/JavaPluralTypeName.js";
import { toJavaTypeName } from "../naming/JavaTypeName.js";
import { toRestCollectionPath } from "../naming/RestCollectionPath.js";
import { identifierFirstValues } from "../naming/IdentifierFirstOrder.js";
import { createJavaRestControllerTestModel } from "../transformers/createJavaRestControllerTestModel.js";
import { JavaTypeResolver } from "../types/JavaTypeResolver.js";
import { openApiIdentifierSchemaAttributes } from "../rules/JavaOpenApiIdentifierSchemaRule.js";
import { JavaTestFixtureValueResolver } from "../fixtures/JavaTestFixtureValueResolver.js";
import { planJavaSubResources } from "../rules/JavaRelationshipSubResourcePlan.js";
import { planJavaRelationshipNames } from "../validation/JavaRelationshipNamingPlan.js";
import { createJavaRelationshipCoreRestModels } from "../transformers/createJavaRelationshipCoreRestModels.js";
import type { JavaRelationshipCoreRestModel } from "../transformers/createJavaRelationshipCoreRestModels.js";

/**
 * Mirrors the field/operator combinations hard-coded by the
 * `entrypoints-rest-domain-filter-definition` template (`RestFilterDefinition.of(...)` always
 * exposes exactly `id` and `balance`), so the OpenAPI description matches what the generated
 * `RestFilterParser` actually accepts.
 */
const restFilterParameterDescription =
  "Filter expression as <field>:<operator>[:<value>]. Repeat to combine with AND. " +
  "Fields: id (eq, ne, in, isnull, notnull); balance (eq, ne, gt, gte, lt, lte, in, isnull, notnull).";

function typeSpecificFilterOperators(type: string): readonly string[] {
  if (["decimal", "int32", "int64", "date", "datetime"].includes(type)) return ["GT", "GTE", "LT", "LTE"];
  return type === "string" ? ["CONTAINS", "STARTS", "ENDS"] : [];
}

export class JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer implements GenerationArtifactProducer {
  public readonly profileId = "java-spring-clean-multimodule";
  public readonly moduleId = "entrypoints-rest";

  public constructor(
    private readonly typeResolver: JavaTypeResolver = new JavaTypeResolver(),
    private readonly fixtureResolver: JavaTestFixtureValueResolver = new JavaTestFixtureValueResolver(),
  ) {}

  private subResourceArtifacts(application: ApplicationModel, namespace: string): readonly TemplateInvocation[] {
    return planJavaSubResources(application).flatMap((plan) => {
      const child = application.entities[plan.childIndex]!;
      const childPlural = toJavaPluralTypeName(child.name, child.plural);
      const useCaseFieldName = toJavaFieldName(plan.useCaseType);
      const packageName = `${namespace}.entrypoint.rest.domains.${plan.childPackageSegment}`;
      const restDomain = `${namespace}.entrypoint.rest.domains.${plan.childPackageSegment}`;
      const parentExpression = this.fixtureResolver.resolve(plan.parentIdentifierPrimitiveType, 1).javaExpression;
      const controllerImports = new JavaImportCollector();
      const testImports = new JavaImportCollector();
      for (const imports of [controllerImports, testImports]) {
        imports.add(`${namespace}.core.domains.${plan.childPackageSegment}.usecase.find.${plan.useCaseType}`);
        imports.add(`${namespace}.core.common.filter.FilterExpression`);
        imports.add(`${namespace}.core.common.paging.PageRequest`);
        imports.add(`${namespace}.core.common.paging.PageResult`);
        imports.add("java.util.List");
        if (plan.parentIdentifierImport !== undefined) imports.add(plan.parentIdentifierImport);
      }
      controllerImports.add(`${namespace}.core.common.paging.SortOrder`);
      controllerImports.add(`${namespace}.core.domains.${plan.childPackageSegment}.model.${plan.childType}`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.${plan.childType}PageResponse`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.ResponseStatus`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.filter.RestFilterParser`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.sort.RestSortParser`);
      controllerImports.add(`${restDomain}.filter.${plan.childType}RestFilterDefinition`);
      controllerImports.add(`${restDomain}.sort.${plan.childType}RestSortDefinition`);
      for (const type of [
        "io.swagger.v3.oas.annotations.Operation", "io.swagger.v3.oas.annotations.Parameter", "io.swagger.v3.oas.annotations.enums.ParameterIn",
        "io.swagger.v3.oas.annotations.media.ArraySchema", "io.swagger.v3.oas.annotations.media.Content", "io.swagger.v3.oas.annotations.media.Schema",
        "io.swagger.v3.oas.annotations.responses.ApiResponse", "io.swagger.v3.oas.annotations.responses.ApiResponses", "io.swagger.v3.oas.annotations.tags.Tag",
        "org.springframework.web.bind.annotation.GetMapping", "org.springframework.web.bind.annotation.PathVariable", "org.springframework.web.bind.annotation.RequestMapping",
        "org.springframework.web.bind.annotation.RequestParam", "org.springframework.web.bind.annotation.RestController",
      ]) controllerImports.add(type);
      for (const type of [
        "org.junit.jupiter.api.BeforeEach", "org.junit.jupiter.api.Test", "org.mockito.ArgumentCaptor", "org.springframework.beans.factory.annotation.Autowired",
        "org.springframework.boot.test.context.TestConfiguration", "org.springframework.context.annotation.Bean", "org.springframework.context.annotation.Import",
        "org.springframework.context.annotation.Primary", "org.springframework.http.MediaType", "org.springframework.test.web.servlet.MockMvc",
      ]) testImports.add(type);
      const variables = { packagePath: namespace.replaceAll(".", "/"), domainName: plan.childPackageSegment };
      const sortFields = child.attributes.map((attribute) => attribute.name).join(", ");
      return [
        {
          templateId: "entrypoints-rest-sub-resource-controller",
          model: {
            packageName,
            imports: controllerImports.values(),
            className: plan.controllerType,
            route: plan.route,
            childPlural,
            childType: plan.childType,
            parentType: plan.parentType,
            parentIdentifierType: plan.parentIdentifierType,
            parentIdentifierSchemaAttributes: openApiIdentifierSchemaAttributes(plan.parentIdentifierPrimitiveType),
            pathVariableName: plan.filterField,
            useCaseType: plan.useCaseType,
            useCaseFieldName,
            methodName: toJavaFieldName(`find${childPlural}By${toJavaTypeName(plan.relationshipName)}`),
            responseClassName: `${plan.childType}Response`,
            pageResponseClassName: `${plan.childType}PageResponse`,
            filterDefinitionType: `${plan.childType}RestFilterDefinition`,
            sortDefinitionType: `${plan.childType}RestSortDefinition`,
            tagName: childPlural,
            tagDescription: `${plan.childType} operations`,
            operationSummary: `Find ${childPlural.toLowerCase()} of one ${plan.parentType.toLowerCase()}`,
            operationDescription: `Returns the ${childPlural.toLowerCase()} that belong to a ${plan.parentType.toLowerCase()}.`,
            sortParameterDescription: `Sort expression as <field>:<direction>. Repeat to apply multiple orders in order. Fields: ${sortFields}. Directions: asc, desc.`,
          },
          outputVariables: { ...variables, className: plan.controllerType },
        },
        {
          templateId: "entrypoints-rest-sub-resource-controller-test",
          model: {
            packageName,
            imports: testImports.values(),
            className: `${plan.controllerType}Tests`,
            controllerType: plan.controllerType,
            collectionPath: plan.route,
            parentIdentifierType: plan.parentIdentifierType,
            parentIdentifierExpression: parentExpression,
            useCaseType: plan.useCaseType,
            useCaseFieldName,
          },
          outputVariables: { ...variables, className: `${plan.controllerType}Tests` },
        },
      ];
    });
  }

  public produce(request: GenerationRequest): readonly TemplateInvocation[] {
    validateJavaApplication(request.application, true);
    const namespace = request.application.namespace;
    if (namespace === undefined) throw new Error("REST generation requires an application namespace.");
    const relationshipPlan = planJavaRelationshipNames(request.application);
    const entityArtifacts = request.application.entities.flatMap((entity, index) => {
      const relationships = createJavaRelationshipCoreRestModels(
        relationshipPlan.relationships.filter((relationship) => relationship.entityIndex === index),
        request.application,
        namespace,
        this.fixtureResolver,
      );
      const domainName = toJavaPackageSegment(entity.name);
      const packageName = `${namespace}.entrypoint.rest.domains.${domainName}`;
      const entityType = toJavaTypeName(entity.name);
      const controllerName = `${entityType}Controller`;
      const responseName = `${entityType}Response`;
      const tombstoneResponseName = `${entityType}TombstoneResponse`;
      const byFilterPageUseCaseType = `Find${toJavaPluralTypeName(entity.name, entity.plural)}ByFilterPageUseCase`;
      const byIdUseCaseType = `Find${entityType}ByIdUseCase`;
      const deletedByFilterPageUseCaseType = `FindDeleted${toJavaPluralTypeName(entity.name, entity.plural)}ByFilterPageUseCase`;
      const deletedByIdUseCaseType = `FindDeleted${entityType}ByIdUseCase`;
      const restoreUseCaseType = `Restore${entityType}UseCase`;
      const createUseCaseType = `Create${entityType}UseCase`;
      const createRequestType = `Create${entityType}Request`;
      const updateUseCaseType = `Update${entityType}UseCase`;
      const updateRequestType = `Update${entityType}Request`;
      const patchUseCaseType = `Patch${entityType}UseCase`;
      const patchRequestType = `Patch${entityType}Request`;
      const deleteUseCaseType = `Delete${entityType}UseCase`;
      const deleteCommandType = `Delete${entityType}Command`;
      const identifiers = entity.attributes.filter((attribute) => attribute.identifier);
      if (identifiers.length !== 1) {
        throw new Error(`Cannot generate find-by-id controller for entity '${entity.name}' without exactly one identifier attribute.`);
      }
      const identifier = identifiers[0]!;
      const identifierType = this.typeResolver.resolve(identifier.type);
      const filterDefinitionType = `${entityType}RestFilterDefinition`;
      const sortDefinitionType = `${entityType}RestSortDefinition`;
      const sortParameterDescription = `Sort expression as <field>:<direction>. Repeat to apply multiple orders in order. Fields: ${entity.attributes.map((attribute) => attribute.name).join(", ")}. Directions: asc, desc.`;
      const controllerImports = new JavaImportCollector();
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.find.${byFilterPageUseCaseType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.find.${byIdUseCaseType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.find.${deletedByFilterPageUseCaseType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.find.${deletedByIdUseCaseType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.restore.${restoreUseCaseType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.restore.Restore${entityType}Command`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.create.${createUseCaseType}`);
      controllerImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.request.${createRequestType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.update.${updateUseCaseType}`);
      controllerImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.request.${updateRequestType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.patch.${patchUseCaseType}`);
      controllerImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.request.${patchRequestType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.delete.${deleteUseCaseType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.usecase.delete.${deleteCommandType}`);
      controllerImports.add(`${namespace}.core.common.paging.PageRequest`);
      controllerImports.add(`${namespace}.core.common.paging.PageResult`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.model.${entityType}`);
      controllerImports.add(`${namespace}.core.domains.${domainName}.model.${entityType}Tombstone`);
      controllerImports.add(`${namespace}.core.common.filter.FilterExpression`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.${entityType}PageResponse`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.${entityType}TombstonePageResponse`);
      controllerImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.${tombstoneResponseName}`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.filter.RestFilterParser`);
      controllerImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.filter.${filterDefinitionType}`);
      controllerImports.add(`${namespace}.entrypoint.rest.common.sort.RestSortParser`);
      controllerImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.sort.${sortDefinitionType}`);
      controllerImports.add(`${namespace}.core.common.paging.SortOrder`);
      controllerImports.add("java.net.URI");
      controllerImports.add("java.util.List");
      controllerImports.add(identifierType.import);
      controllerImports.add("org.springframework.http.ResponseEntity");
      controllerImports.add("org.springframework.web.bind.annotation.DeleteMapping");
      controllerImports.add("org.springframework.web.bind.annotation.GetMapping");
      controllerImports.add("org.springframework.web.bind.annotation.PostMapping");
      controllerImports.add("org.springframework.web.bind.annotation.PutMapping");
      controllerImports.add("org.springframework.web.bind.annotation.PatchMapping");
      controllerImports.add("org.springframework.web.bind.annotation.PathVariable");
      controllerImports.add("org.springframework.web.bind.annotation.RequestBody");
      controllerImports.add("org.springframework.web.bind.annotation.RequestMapping");
      controllerImports.add("org.springframework.web.bind.annotation.RequestParam");
      controllerImports.add("org.springframework.web.bind.annotation.RestController");
      const apiImports = new JavaImportCollector();
      apiImports.add(`${namespace}.entrypoint.rest.common.${entityType}PageResponse`);
      apiImports.add(`${namespace}.entrypoint.rest.common.${entityType}TombstonePageResponse`);
      apiImports.add(`${namespace}.entrypoint.rest.common.ResponseStatus`);
      apiImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.request.${createRequestType}`);
      apiImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.request.${updateRequestType}`);
      apiImports.add(`${namespace}.entrypoint.rest.domains.${domainName}.request.${patchRequestType}`);
      apiImports.add("java.util.List");
      apiImports.add(identifierType.import);
      apiImports.add("org.springframework.http.ResponseEntity");
      apiImports.add("io.swagger.v3.oas.annotations.Operation");
      apiImports.add("io.swagger.v3.oas.annotations.Parameter");
      apiImports.add("io.swagger.v3.oas.annotations.enums.ParameterIn");
      apiImports.add("io.swagger.v3.oas.annotations.headers.Header");
      apiImports.add("io.swagger.v3.oas.annotations.responses.ApiResponse");
      apiImports.add("io.swagger.v3.oas.annotations.responses.ApiResponses");
      apiImports.add("io.swagger.v3.oas.annotations.media.ArraySchema");
      apiImports.add("io.swagger.v3.oas.annotations.media.Content");
      apiImports.add("io.swagger.v3.oas.annotations.media.Schema");
      apiImports.add("io.swagger.v3.oas.annotations.tags.Tag");
      const controller: JavaDelegatingRestControllerTemplateModel = {
        packageName,
        imports: controllerImports.values(),
        apiImports: apiImports.values(),
        apiClassName: `${entityType}Api`,
        className: controllerName,
        requestMapping: toRestCollectionPath(entity.name, entity.plural),
        responseClassName: responseName,
        domainClassName: entityType,
        pageResponseClassName: `${entityType}PageResponse`,
        deletedPageResponseClassName: `${entityType}TombstonePageResponse`,
        deletedResponseClassName: tombstoneResponseName,
        deletedResponseSourceClassName: `${entityType}Tombstone`,
        pageRequestClassName: "PageRequest",
        pageResultClassName: "PageResult",
        findAllMethodName: "findAll",
        useCaseType: byFilterPageUseCaseType,
        useCaseFieldName: toJavaFieldName(byFilterPageUseCaseType),
        useCaseExecuteMethodName: "execute",
        byIdUseCaseType,
        byIdUseCaseFieldName: toJavaFieldName(byIdUseCaseType),
        identifierType: identifierType.name,
        identifierParameterName: identifier.name,
        identifierSchemaAttributes: openApiIdentifierSchemaAttributes(identifier.type),
        identifierPathVariable: `{${identifier.name}}`,
        identifierAccessorName: `get${toJavaTypeName(identifier.name)}`,
        findByIdMethodName: "findById",
        findByIdOperationSummary: `Find ${entityType.toLowerCase()} by id`,
        findByIdOperationDescription: `Returns a ${entityType.toLowerCase()} by its identifier.`,
        responseFactoryMethodName: "from",
        tagName: toJavaPluralTypeName(entity.name, entity.plural), tagDescription: `${entityType} operations`, operationSummary: `Find ${toJavaPluralTypeName(entity.name, entity.plural).toLowerCase()}`, operationDescription: `Returns all ${toJavaPluralTypeName(entity.name, entity.plural).toLowerCase()}.`,
        filterParameterName: "filter",
        filterParameterType: "List<String>",
        filterParameterDescription: restFilterParameterDescription,
        filterParameterExample: "balance:gt:100",
        filterExpressionType: "FilterExpression",
        filterExpressionVariableName: "expression",
        filterParserType: "RestFilterParser",
        filterParserMethodName: "parse",
        filterDefinitionType,
        filterDefinitionFactoryMethodName: "create",
        pageParameterName: "page",
        pageParameterDescription: "Zero-based page index. Defaults to 0.",
        sizeParameterName: "size",
        sizeParameterDescription: "Number of items per page. Defaults to 20.",
        sortParameterName: "sort",
        sortParameterType: "List<String>",
        sortParameterDescription,
        sortParameterExample: "balance:desc",
        sortOrdersType: "List",
        sortOrderType: "SortOrder",
        sortParserType: "RestSortParser",
        sortParserMethodName: "parse",
        sortDefinitionType: sortDefinitionType,
        sortDefinitionFactoryMethodName: "create",
        createUseCaseType,
        createUseCaseFieldName: toJavaFieldName(createUseCaseType),
        createUseCaseExecuteMethodName: "execute",
        createRequestType,
        createRequestPackageName: `${namespace}.entrypoint.rest.domains.${domainName}.request`,
        createMethodName: "create",
        createOperationSummary: `Create ${entityType.toLowerCase()}`,
        createOperationDescription: `Creates a ${entityType.toLowerCase()}.`,
        createResponseStatus: "201",
        updateUseCaseType,
        updateUseCaseFieldName: toJavaFieldName(updateUseCaseType),
        updateUseCaseExecuteMethodName: "execute",
        updateRequestType,
        updateMethodName: "update",
        updateOperationSummary: `Update ${entityType.toLowerCase()}`,
      updateOperationDescription: `Updates a ${entityType.toLowerCase()}.`,
        patchUseCaseType,
        patchUseCaseFieldName: toJavaFieldName(patchUseCaseType),
        patchUseCaseExecuteMethodName: "execute",
        patchRequestType,
        patchMethodName: "patch",
        patchOperationSummary: `Patch ${entityType.toLowerCase()}`,
        patchOperationDescription: `Partially updates a ${entityType.toLowerCase()}.`,
        patchResponseStatus: "200",
        deleteUseCaseType,
        deleteUseCaseFieldName: toJavaFieldName(deleteUseCaseType),
        deleteUseCaseExecuteMethodName: "execute",
        deleteCommandType,
        deleteMethodName: "delete",
        deleteOperationSummary: `Delete ${entityType.toLowerCase()}`,
        deleteOperationDescription: `Deletes a ${entityType.toLowerCase()}.`,
        deleteResponseStatus: "204",
        deletedByFilterPageUseCaseType,
        deletedByFilterPageUseCaseFieldName: toJavaFieldName(deletedByFilterPageUseCaseType),
        deletedByFilterPageUseCaseExecuteMethodName: "execute",
        deletedByIdUseCaseType,
        deletedByIdUseCaseFieldName: toJavaFieldName(deletedByIdUseCaseType),
        deletedByIdUseCaseExecuteMethodName: "execute",
        deletedOperationSummary: `Find deleted ${toJavaPluralTypeName(entity.name, entity.plural).toLowerCase()}`,
        deletedOperationDescription: `Returns deleted ${toJavaPluralTypeName(entity.name, entity.plural).toLowerCase()}.`,
        deletedByIdOperationSummary: `Find deleted ${entityType.toLowerCase()} by id`,
        deletedByIdOperationDescription: `Returns a deleted ${entityType.toLowerCase()} by its identifier.`,
        restoreUseCaseType,
        restoreUseCaseFieldName: toJavaFieldName(restoreUseCaseType),
        restoreUseCaseExecuteMethodName: "execute",
        restoreMethodName: "restore",
        restoreOperationSummary: `Restore ${entityType.toLowerCase()}`,
        restoreOperationDescription: `Restores a deleted ${entityType.toLowerCase()}.`,
        restoreResponseStatus: "204",
      };
      const responseImports = new JavaImportCollector();
      responseImports.add(`${namespace}.core.domains.${domainName}.model.${entityType}`);
      const components = entity.attributes.map((attribute) => {
        const type = this.typeResolver.resolve(attribute.type);
        responseImports.add(type.import);
        return { name: attribute.name, type: type.name, description: `${entityType} ${attribute.name}.` };
      });
      if (entity.audited === true) {
        responseImports.add("java.time.LocalDateTime");
        components.push(
          { name: "createdAt", type: "LocalDateTime", description: `${entityType} createdAt.` },
          { name: "updatedAt", type: "LocalDateTime", description: `${entityType} updatedAt.` },
        );
      }
      const activeComponents = [...components, ...relationships.map((relationship) => {
        responseImports.add(relationship.identifierField.import);
        return { name: relationship.identifierField.name, type: relationship.identifierField.type, description: `${entityType} ${relationship.identifierField.name}.` };
      })];
      const response: JavaFactoryRestResponseTemplateModel = {
        packageName,
        imports: responseImports.values(),
        recordName: responseName,
        components: activeComponents,
        factoryMethodName: "from",
        factoryParameterType: entityType,
        factoryParameterName: toJavaFieldName(entityType),
        factoryArguments: [
          ...entity.attributes.map((attribute) => `${toJavaFieldName(entityType)}.get${attribute.name[0]?.toUpperCase() ?? ""}${attribute.name.slice(1)}()`),
          ...(entity.audited === true ? [`${toJavaFieldName(entityType)}.getCreatedAt()`, `${toJavaFieldName(entityType)}.getUpdatedAt()`] : []),
          ...relationships.map((relationship) => relationship.responseExpression.replaceAll("entity.", `${toJavaFieldName(entityType)}.`)),
        ],
      };
      const tombstoneResponseImports = new JavaImportCollector();
      tombstoneResponseImports.add(`${namespace}.core.domains.${domainName}.model.${entityType}Tombstone`);
      tombstoneResponseImports.add("java.time.Instant");
      for (const attribute of entity.attributes) tombstoneResponseImports.add(this.typeResolver.resolve(attribute.type).import);
      if (entity.audited === true) {
        tombstoneResponseImports.add("java.time.LocalDateTime");
      }
      const tombstoneResponse: JavaFactoryRestResponseTemplateModel = {
        packageName,
        imports: tombstoneResponseImports.values(),
        recordName: tombstoneResponseName,
        components: [...components, { name: "deletedAt", type: "Instant", description: `${entityType} deletion timestamp.` }],
        factoryMethodName: "from",
        factoryParameterType: `${entityType}Tombstone`,
        factoryParameterName: `${toJavaFieldName(entityType)}Tombstone`,
        factoryArguments: entity.audited === true
          ? [
              ...entity.attributes.map((attribute) => `${toJavaFieldName(entityType)}Tombstone.get${attribute.name[0]?.toUpperCase() ?? ""}${attribute.name.slice(1)}()`),
              `${toJavaFieldName(entityType)}Tombstone.getCreatedAt()`,
              `${toJavaFieldName(entityType)}Tombstone.getUpdatedAt()`,
              `${toJavaFieldName(entityType)}Tombstone.getDeletedAt()`,
            ]
          : [
              ...entity.attributes.map((attribute) => `${toJavaFieldName(entityType)}Tombstone.get${attribute.name[0]?.toUpperCase() ?? ""}${attribute.name.slice(1)}()`),
              `${toJavaFieldName(entityType)}Tombstone.getDeletedAt()`,
            ],
      };
      const variables = { packagePath: namespace.replaceAll(".", "/"), domainName };
      return [
        { templateId: "entrypoints-rest-api", model: controller, outputVariables: { ...variables, className: `${entityType}Api` } },
        { templateId: "entrypoints-rest-controller", model: controller, outputVariables: { ...variables, className: controllerName } },
        { templateId: "entrypoints-rest-response", model: response, outputVariables: { ...variables, className: responseName } },
        {
          templateId: "entrypoints-rest-domain-create-request",
          model: createRequestModel(entity.attributes, namespace, domainName, entityType, this.typeResolver, relationships),
          outputVariables: { ...variables, domainName, className: createRequestType },
        },
        {
          templateId: "entrypoints-rest-domain-update-request",
          model: createUpdateRequestModel(entity.attributes, identifier, namespace, domainName, entityType, this.typeResolver, relationships),
          outputVariables: { ...variables, domainName, className: updateRequestType },
        },
        {
          templateId: "entrypoints-rest-domain-patch-request",
          model: createPatchRequestModel(entity.attributes, identifier, namespace, domainName, entityType, this.typeResolver, relationships),
          outputVariables: { ...variables, domainName, className: patchRequestType },
        },
        { templateId: "entrypoints-rest-tombstone-response", model: tombstoneResponse, outputVariables: { ...variables, className: tombstoneResponseName } },
        {
          templateId: "entrypoints-rest-controller-test",
          model: createJavaRestControllerTestModel(entity, namespace, this.typeResolver, this.fixtureResolver, relationships),
          outputVariables: { ...variables, className: `${entityType}ControllerTests` },
        },
      ];
    });
    const packagePath = namespace.replaceAll(".", "/");
    const filterArtifacts: TemplateInvocation[] = [
      { templateId: "entrypoints-rest-filter-operator", model: { packageName: `${namespace}.entrypoint.rest.common.filter`, coreFilterPackage: `${namespace}.core.common.filter` }, outputVariables: { packagePath, className: "RestFilterOperator" } },
      { templateId: "entrypoints-rest-filter-field-definition", model: { packageName: `${namespace}.entrypoint.rest.common.filter`, exceptionPackage: `${namespace}.core.common.exception` }, outputVariables: { packagePath, className: "RestFilterFieldDefinition" } },
      { templateId: "entrypoints-rest-filter-definition", model: { packageName: `${namespace}.entrypoint.rest.common.filter`, exceptionPackage: `${namespace}.core.common.exception` }, outputVariables: { packagePath, className: "RestFilterDefinition" } },
      { templateId: "entrypoints-rest-filter-parser", model: { packageName: `${namespace}.entrypoint.rest.common.filter`, coreFilterPackage: `${namespace}.core.common.filter`, exceptionPackage: `${namespace}.core.common.exception` }, outputVariables: { packagePath, className: "RestFilterParser" } },
      { templateId: "entrypoints-rest-filter-parser-test", model: { packageName: `${namespace}.entrypoint.rest.common.filter`, exceptionPackage: `${namespace}.core.common.exception`, coreFilterPackage: `${namespace}.core.common.filter` }, outputVariables: { packagePath, className: "RestFilterParserTests" } },
    ];
    const entityFilterArtifacts = request.application.entities.flatMap((entity) => {
      const domainName = toJavaPackageSegment(entity.name);
      const entityType = toJavaTypeName(entity.name);
      const definitionName = `${entityType}RestFilterDefinition`;
      const fields = entity.attributes.map((attribute) => ({
        name: attribute.name,
        operators: ["EQ", "NE", ...typeSpecificFilterOperators(attribute.type), "IN", "IS_NULL", "NOT_NULL"],
      }));
      return [
        { templateId: "entrypoints-rest-domain-filter-definition", model: { packageName: `${namespace}.entrypoint.rest.domains.${domainName}.filter`, commonFilterPackage: `${namespace}.entrypoint.rest.common.filter`, className: definitionName, fields }, outputVariables: { packagePath, domainName, className: definitionName } },
        { templateId: "entrypoints-rest-domain-filter-definition-test", model: { packageName: `${namespace}.entrypoint.rest.domains.${domainName}.filter`, commonFilterPackage: `${namespace}.entrypoint.rest.common.filter`, exceptionPackage: `${namespace}.core.common.exception`, definitionName, className: `${definitionName}Tests`, fields }, outputVariables: { packagePath, domainName, className: `${definitionName}Tests` } },
      ];
    });
    const sortArtifacts: TemplateInvocation[] = [
      { templateId: "entrypoints-rest-common-sort-field-definition", model: { packageName: `${namespace}.entrypoint.rest.common.sort`, exceptionPackage: `${namespace}.core.common.exception`, className: "RestSortFieldDefinition" }, outputVariables: { packagePath, className: "RestSortFieldDefinition" } },
      { templateId: "entrypoints-rest-common-sort-definition", model: { packageName: `${namespace}.entrypoint.rest.common.sort`, exceptionPackage: `${namespace}.core.common.exception`, className: "RestSortDefinition" }, outputVariables: { packagePath, className: "RestSortDefinition" } },
      { templateId: "entrypoints-rest-common-sort-parser", model: { packageName: `${namespace}.entrypoint.rest.common.sort`, exceptionPackage: `${namespace}.core.common.exception`, corePagingPackage: `${namespace}.core.common.paging`, className: "RestSortParser" }, outputVariables: { packagePath, className: "RestSortParser" } },
      { templateId: "entrypoints-rest-common-sort-parser-test", model: { packageName: `${namespace}.entrypoint.rest.common.sort`, exceptionPackage: `${namespace}.core.common.exception`, corePagingPackage: `${namespace}.core.common.paging`, className: "RestSortParserTests" }, outputVariables: { packagePath, className: "RestSortParserTests" } },
      ...request.application.entities.flatMap((entity) => {
        const domainName = toJavaPackageSegment(entity.name);
        const entityType = toJavaTypeName(entity.name);
        const definitionName = `${entityType}RestSortDefinition`;
        const fields = entity.attributes.map((attribute) => ({ publicName: attribute.name, domainName: attribute.name }));
        return [
          { templateId: "entrypoints-rest-domain-sort-definition", model: { packageName: `${namespace}.entrypoint.rest.domains.${domainName}.sort`, commonSortPackage: `${namespace}.entrypoint.rest.common.sort`, className: definitionName, fields }, outputVariables: { packagePath, domainName, className: definitionName } },
          { templateId: "entrypoints-rest-domain-sort-definition-test", model: { packageName: `${namespace}.entrypoint.rest.domains.${domainName}.sort`, commonSortPackage: `${namespace}.entrypoint.rest.common.sort`, exceptionPackage: `${namespace}.core.common.exception`, className: `${definitionName}Tests`, definitionName, fields }, outputVariables: { packagePath, domainName, className: `${definitionName}Tests` } },
        ];
      }),
    ];
    const subResourceArtifacts = this.subResourceArtifacts(request.application, namespace);
    return [...entityArtifacts, ...subResourceArtifacts, ...filterArtifacts, ...entityFilterArtifacts, ...sortArtifacts,
      { templateId: "entrypoints-rest-response-status", model: { packageName: `${namespace}.entrypoint.rest.common`, className: "ResponseStatus" }, outputVariables: { packagePath, className: "ResponseStatus" } },
      ...request.application.entities.map((entity) => {
        const entityType = toJavaTypeName(entity.name);
        return {
          templateId: "entrypoints-rest-page-response",
          model: { packageName: `${namespace}.entrypoint.rest.common`, pageResultPackageName: `${namespace}.core.common.paging`, responsePackageName: `${namespace}.entrypoint.rest.domains.${toJavaPackageSegment(entity.name)}`, responseType: `${entityType}Response`, className: `${entityType}PageResponse` },
          outputVariables: { packagePath, className: `${entityType}PageResponse` },
        };
      }),
      ...request.application.entities.map((entity) => {
        const entityType = toJavaTypeName(entity.name);
        return {
          templateId: "entrypoints-rest-tombstone-page-response",
          model: { packageName: `${namespace}.entrypoint.rest.common`, pageResultPackageName: `${namespace}.core.common.paging`, responsePackageName: `${namespace}.entrypoint.rest.domains.${toJavaPackageSegment(entity.name)}`, responseType: `${entityType}TombstoneResponse`, className: `${entityType}TombstonePageResponse` },
          outputVariables: { packagePath, className: `${entityType}TombstonePageResponse` },
        };
      }),
      { templateId: "entrypoints-rest-test-application", model: { packageName: namespace, className: "RestTestApplication" }, outputVariables: { packagePath, className: "RestTestApplication" } },
    ];
  }
}

function createRequestModel(
  attributes: readonly { readonly name: string; readonly type: Parameters<JavaTypeResolver["resolve"]>[0]; readonly identifier?: boolean }[],
  namespace: string,
  domainName: string,
  entityType: string,
  typeResolver: JavaTypeResolver,
  relationships: readonly JavaRelationshipCoreRestModel[],
): JavaCreateRestRequestTemplateModel {
  const commandType = `Create${entityType}Command`;
  const imports = new JavaImportCollector();
  imports.add(`${namespace}.core.domains.${domainName}.usecase.create.${commandType}`);
  const components = attributes.map((attribute) => {
    const type = typeResolver.resolve(attribute.type);
    imports.add(type.import);
    return { name: attribute.name, type: type.name };
  });
  for (const relationship of relationships) {
    imports.add(relationship.identifierField.import);
    components.push({ name: relationship.identifierField.name, type: relationship.identifierField.type });
  }
  return {
    packageName: `${namespace}.entrypoint.rest.domains.${domainName}.request`,
    imports: imports.values(),
    recordName: `Create${entityType}Request`,
    components,
    commandType,
    commandPackageName: `${namespace}.core.domains.${domainName}.usecase.create`,
    commandArguments: identifierFirstValues(attributes, components.map((component) => component.name)),
  };
}

function createUpdateRequestModel(
  attributes: readonly { readonly name: string; readonly type: Parameters<JavaTypeResolver["resolve"]>[0]; readonly identifier?: boolean }[],
  identifier: { readonly name: string; readonly type: Parameters<JavaTypeResolver["resolve"]>[0] },
  namespace: string,
  domainName: string,
  entityType: string,
  typeResolver: JavaTypeResolver,
  relationships: readonly JavaRelationshipCoreRestModel[],
): JavaUpdateRestRequestTemplateModel {
  const commandType = `Update${entityType}Command`;
  const imports = new JavaImportCollector();
  imports.add(`${namespace}.core.domains.${domainName}.usecase.update.${commandType}`);
  const components = attributes
    .filter((attribute) => !attribute.identifier)
    .map((attribute) => {
      const type = typeResolver.resolve(attribute.type);
      imports.add(type.import);
      return { name: attribute.name, type: type.name };
    });
  for (const relationship of relationships) {
    imports.add(relationship.identifierField.import);
    components.push({ name: relationship.identifierField.name, type: relationship.identifierField.type });
  }
  const identifierType = typeResolver.resolve(identifier.type);
  imports.add(identifierType.import);
  return {
    packageName: `${namespace}.entrypoint.rest.domains.${domainName}.request`,
    imports: imports.values(),
    recordName: `Update${entityType}Request`,
    components,
    identifierType: identifierType.name,
    identifierParameterName: identifier.name,
    commandType,
    commandPackageName: `${namespace}.core.domains.${domainName}.usecase.update`,
    commandArguments: [identifier.name, ...components.map((component) => component.name)],
  };
}

function createPatchRequestModel(
  attributes: readonly { readonly name: string; readonly type: Parameters<JavaTypeResolver["resolve"]>[0]; readonly identifier?: boolean }[],
  identifier: { readonly name: string; readonly type: Parameters<JavaTypeResolver["resolve"]>[0] },
  namespace: string,
  domainName: string,
  entityType: string,
  typeResolver: JavaTypeResolver,
  relationships: readonly JavaRelationshipCoreRestModel[],
): JavaPatchRestRequestTemplateModel {
  const commandType = `Patch${entityType}Command`;
  const imports = new JavaImportCollector();
  imports.add(`${namespace}.core.domains.${domainName}.usecase.patch.${commandType}`);
  const components = attributes
    .filter((attribute) => !attribute.identifier)
    .map((attribute) => {
      const type = typeResolver.resolve(attribute.type);
      imports.add(type.import);
      return { name: attribute.name, type: type.name, accessorName: `get${toJavaTypeName(attribute.name)}`, setterName: `set${toJavaTypeName(attribute.name)}` };
    });
  for (const relationship of relationships) {
    const { name, type } = relationship.identifierField;
    imports.add(relationship.identifierField.import);
    components.push({ name, type, accessorName: `get${toJavaTypeName(name)}`, setterName: `set${toJavaTypeName(name)}` });
  }
  const identifierType = typeResolver.resolve(identifier.type);
  imports.add(identifierType.import);
  return {
    packageName: `${namespace}.entrypoint.rest.domains.${domainName}.request`,
    imports: imports.values(),
    className: `Patch${entityType}Request`,
    components,
    identifierType: identifierType.name,
    identifierParameterName: identifier.name,
    commandType,
    commandPackageName: `${namespace}.core.domains.${domainName}.usecase.patch`,
    commandArguments: [identifier.name, ...components.flatMap((component) => [component.name, `${component.name}Provided`])],
  };
}
