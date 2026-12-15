import type { ApplicationModel, Attribute, Entity } from "@corporate-code-generator/core";

import type {
  DotNetApplicationTemplateModel,
  DotNetEntityTemplateModel,
  DotNetPropertyTemplateModel,
} from "../model/DotNetTemplateModels.js";
import { toCSharpName, toCSharpRootNamespace, toFeatureName } from "../naming/CSharpNames.js";
import { CSharpTypeResolver } from "../types/CSharpTypeResolver.js";
import { DotNetModelValidator } from "../validation/DotNetModelValidator.js";

export class DotNetApplicationTransformer {
  public constructor(
    private readonly typeResolver: CSharpTypeResolver = new CSharpTypeResolver(),
    private readonly validator: DotNetModelValidator = new DotNetModelValidator(),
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
      entities: application.entities.map((entity) => this.transformEntity(rootNamespace, entity)),
    };
  }

  private transformEntity(rootNamespace: string, entity: Entity): DotNetEntityTemplateModel {
    const typeName = toCSharpName(entity.name);
    const featureName = toFeatureName(typeName);

    return {
      name: entity.name,
      typeName,
      featureName,
      namespace: `${rootNamespace}.Core.Domains.${featureName}.Models`,
      properties: entity.attributes.map((attribute) => this.transformProperty(attribute)),
    };
  }

  private transformProperty(attribute: Attribute): DotNetPropertyTemplateModel {
    // The identifier is always required and non-nullable, whatever its own flag says.
    const required = attribute.required || attribute.identifier;
    const type = this.typeResolver.resolve(attribute.type);

    return {
      name: toCSharpName(attribute.name),
      type: required ? type : `${type}?`,
      required,
      modifiers: required ? "public required" : "public",
    };
  }
}
