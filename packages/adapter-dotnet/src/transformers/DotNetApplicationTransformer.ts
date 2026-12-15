import type { ApplicationModel, Attribute, Entity } from "@corporate-code-generator/core";

import type {
  DotNetApplicationTemplateModel,
  DotNetEntityNamesTemplateModel,
  DotNetEntityNamespacesTemplateModel,
  DotNetEntityTemplateModel,
  DotNetIdentifierTemplateModel,
  DotNetInitializerTemplateModel,
  DotNetPropertyTemplateModel,
  DotNetViolationTemplateModel,
} from "../model/DotNetTemplateModels.js";
import { toCSharpName, toCSharpRootNamespace, toFeatureName } from "../naming/CSharpNames.js";
import { entityTypeNames } from "../naming/GeneratedTypeNames.js";
import {
  IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
  IDENTIFIER_REQUIRED_MESSAGE_KEY,
  VALIDATION_MESSAGE_KEY,
  notFoundDefaultMessage,
  notFoundMessageKey,
  requiredDefaultMessage,
  requiredMessageKey,
} from "../rules/CoreMessageRules.js";
import { alreadyExistsMessage } from "../rules/PersistenceMessageRules.js";
import { CSharpSampleValueResolver } from "../types/CSharpSampleValueResolver.js";
import { CSharpTypeResolver } from "../types/CSharpTypeResolver.js";
import { DotNetModelValidator } from "../validation/DotNetModelValidator.js";

/** An attribute with the facts every derived value needs, computed once. */
interface ResolvedAttribute {
  readonly attribute: Attribute;
  readonly propertyName: string;
  /** The identifier is always required, whatever its own flag says. */
  readonly required: boolean;
  readonly baseType: string;
  readonly valueType: boolean;
  readonly sampleValue: string;
}

export class DotNetApplicationTransformer {
  public constructor(
    private readonly typeResolver: CSharpTypeResolver = new CSharpTypeResolver(),
    private readonly validator: DotNetModelValidator = new DotNetModelValidator(),
    private readonly sampleResolver: CSharpSampleValueResolver = new CSharpSampleValueResolver(),
  ) {}

  /**
   * Validates first, so every producer that transforms the application rejects
   * the same models, and no template renders for a model that cannot compile.
   */
  public transform(application: ApplicationModel): DotNetApplicationTemplateModel {
    this.validator.validate(application);

    // Validation guarantees the namespace is present.
    const rootNamespace = toCSharpRootNamespace(application.namespace as string);

    return {
      rootNamespace,
      commonsNamespace: `${rootNamespace}.Core.Commons.Exceptions`,
      unitTestRootNamespace: `${rootNamespace}.UnitTest.Core`,
      infraPersistenceRootNamespace: `${rootNamespace}.Infra.Persistence`,
      integrationTestRootNamespace: `${rootNamespace}.IntegrationTest.Infra.Persistence`,
      entities: application.entities.map((entity) => this.transformEntity(rootNamespace, entity)),
    };
  }

  private transformEntity(rootNamespace: string, entity: Entity): DotNetEntityTemplateModel {
    const typeName = toCSharpName(entity.name);
    const featureName = toFeatureName(typeName);
    const namespaces = this.namespacesOf(rootNamespace, featureName);
    const attributes = entity.attributes.map((attribute) => this.resolveAttribute(attribute));
    // Validation guarantees exactly one identifier.
    const identifier = attributes.find((resolved) => resolved.attribute.identifier) as ResolvedAttribute;
    const identifierViolation = this.violation(typeName, identifier, "query");
    const sampleInitializers = this.initializers(attributes);
    const createViolations = attributes
      .filter((resolved) => resolved.required)
      .map((resolved) => ({ resolved, violation: this.violation(typeName, resolved, "command") }));

    return {
      name: entity.name,
      typeName,
      featureName,
      namespace: namespaces.models,
      namespaces,
      names: this.namesOf(typeName),
      properties: attributes.map((resolved) => this.transformProperty(resolved)),
      identifier: this.transformIdentifier(identifier),
      validationMessageKey: VALIDATION_MESSAGE_KEY,
      createViolations: createViolations.map(({ violation }) => violation),
      getByIdViolations: [identifierViolation],
      sampleInitializers,
      createMissingValueTests: createViolations.map(({ resolved, violation }) => ({
        methodName: `RejectsAMissing${resolved.propertyName}`,
        initializers: this.initializers(attributes, resolved),
        violation: this.expectation(violation),
      })),
      getByIdMissingValueTest: {
        methodName: `RejectsAMissing${identifier.propertyName}`,
        violation: this.expectation(identifierViolation),
      },
      notFound: {
        messageKey: notFoundMessageKey(typeName),
        defaultMessage: notFoundDefaultMessage(typeName),
      },
      alreadyExistsMessage: alreadyExistsMessage(typeName),
    };
  }

  private namespacesOf(rootNamespace: string, featureName: string): DotNetEntityNamespacesTemplateModel {
    const feature = `${rootNamespace}.Core.Domains.${featureName}`;
    const persistence = `${rootNamespace}.Infra.Persistence.Domains.${featureName}`;

    return {
      commons: `${rootNamespace}.Core.Commons.Exceptions`,
      models: `${feature}.Models`,
      commands: `${feature}.Commands`,
      queries: `${feature}.Queries`,
      gateways: `${feature}.Gateways`,
      useCases: `${feature}.UseCases`,
      unitTests: `${rootNamespace}.UnitTest.Core.Domains.${featureName}.UseCases`,
      persistenceModels: `${persistence}.Models`,
      persistenceMappers: `${persistence}.Mappers`,
      persistenceRepositories: `${persistence}.Repositories`,
      persistenceProviders: `${persistence}.Providers`,
      integrationTests: `${rootNamespace}.IntegrationTest.Infra.Persistence.Domains.${featureName}.Providers`,
    };
  }

  private namesOf(typeName: string): DotNetEntityNamesTemplateModel {
    const names = entityTypeNames(typeName);

    return {
      createCommand: names.createCommand,
      createCommandValidator: names.createCommandValidator,
      createGateway: names.createGateway,
      createGatewayFake: `FakeCreate${typeName}Gateway`,
      createUseCaseInterface: names.createUseCaseInterface,
      createUseCase: names.createUseCase,
      createUseCaseTests: `Create${typeName}UseCaseTests`,
      getByIdQuery: names.getByIdQuery,
      getByIdQueryValidator: names.getByIdQueryValidator,
      getByIdGateway: names.getByIdGateway,
      getByIdGatewayFake: `FakeGet${typeName}ByIdGateway`,
      getByIdUseCaseInterface: names.getByIdUseCaseInterface,
      getByIdUseCase: names.getByIdUseCase,
      getByIdUseCaseTests: `Get${typeName}ByIdUseCaseTests`,
      persistenceEntity: names.persistenceEntity,
      mapper: names.mapper,
      repository: names.repository,
      createProvider: names.createProvider,
      getByIdProvider: names.getByIdProvider,
      createProviderTests: `${names.createProvider}Tests`,
      getByIdProviderTests: `${names.getByIdProvider}Tests`,
    };
  }

  private resolveAttribute(attribute: Attribute): ResolvedAttribute {
    return {
      attribute,
      propertyName: toCSharpName(attribute.name),
      required: attribute.required || attribute.identifier,
      baseType: this.typeResolver.resolve(attribute.type),
      valueType: this.typeResolver.isValueType(attribute.type),
      sampleValue: this.sampleResolver.resolve(attribute.type),
    };
  }

  private transformProperty(resolved: ResolvedAttribute): DotNetPropertyTemplateModel {
    const { propertyName, required, baseType, valueType, sampleValue } = resolved;

    return {
      name: propertyName,
      type: required ? baseType : `${baseType}?`,
      required,
      modifiers: required ? "public required" : "public",
      inputType: `${baseType}?`,
      commandValue: this.valueOf("command", propertyName, required, valueType),
      sampleValue,
      toEntityValue: `model.${propertyName}`,
      toModelValue: `entity.${propertyName}`,
    };
  }

  private transformIdentifier(resolved: ResolvedAttribute): DotNetIdentifierTemplateModel {
    return {
      name: resolved.propertyName,
      type: resolved.baseType,
      inputType: `${resolved.baseType}?`,
      queryValue: this.valueOf("query", resolved.propertyName, true, resolved.valueType),
      entityValue: `entity.${resolved.propertyName}`,
      sampleValue: resolved.sampleValue,
    };
  }

  /**
   * The expression that turns the nullable input into the entity's value: a
   * required value type unwraps with `.Value`, a required string only asserts
   * non-null (validation has already rejected it otherwise), an optional input
   * is assigned as is.
   */
  private valueOf(
    source: string,
    propertyName: string,
    required: boolean,
    valueType: boolean,
  ): string {
    if (!required) return `${source}.${propertyName}`;

    return valueType ? `${source}.${propertyName}!.Value` : `${source}.${propertyName}!`;
  }

  /** Presence only: `is null` for value types, blank for strings. */
  private violation(
    typeName: string,
    resolved: ResolvedAttribute,
    source: string,
  ): DotNetViolationTemplateModel {
    const access = `${source}.${resolved.propertyName}`;
    const condition = resolved.valueType ? `${access} is null` : `string.IsNullOrWhiteSpace(${access})`;
    const field = resolved.attribute.name;

    if (resolved.attribute.identifier) {
      return {
        condition,
        field,
        messageKey: IDENTIFIER_REQUIRED_MESSAGE_KEY,
        defaultMessage: IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
      };
    }

    return {
      condition,
      field,
      messageKey: requiredMessageKey(typeName, field),
      defaultMessage: requiredDefaultMessage(resolved.propertyName),
    };
  }

  private expectation(violation: DotNetViolationTemplateModel): {
    readonly field: string;
    readonly messageKey: string;
    readonly defaultMessage: string;
  } {
    return {
      field: violation.field,
      messageKey: violation.messageKey,
      defaultMessage: violation.defaultMessage,
    };
  }

  /** Every property with its sample value, `null` for the one `missing` names. */
  private initializers(
    attributes: readonly ResolvedAttribute[],
    missing?: ResolvedAttribute,
  ): readonly DotNetInitializerTemplateModel[] {
    return attributes.map((resolved) => ({
      name: resolved.propertyName,
      value: resolved === missing ? "null" : resolved.sampleValue,
    }));
  }
}
