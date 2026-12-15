import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import { DotNetApplicationTransformer } from "../transformers/DotNetApplicationTransformer.js";

export class DotNetCleanArchitectureCoreArtifactProducer
  implements GenerationArtifactProducer {

  public readonly profileId = "dotnet-clean-architecture";
  public readonly moduleId = "core";

  public constructor(
    private readonly transformer: DotNetApplicationTransformer =
      new DotNetApplicationTransformer(),
  ) {}

  public produce(
    request: GenerationRequest,
  ): readonly TemplateInvocation[] {
    const application = this.transformer.transform(request.application);
    const projectNamespace = `${application.rootNamespace}.Core`;

    return [
      {
        templateId: "core-project",
        // RootNamespace and AssemblyName are the same value.
        model: { rootNamespace: projectNamespace, assemblyName: projectNamespace },
        outputVariables: {},
      },
      ...application.entities.map((entity) => ({
        templateId: "core-domain-model",
        model: entity,
        outputVariables: {
          featureName: entity.featureName,
          typeName: entity.typeName,
        },
      })),
    ];
  }
}
