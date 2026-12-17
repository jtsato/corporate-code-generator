import type {
  GenerationArtifactProducer,
  GenerationRequest,
  TemplateInvocation,
} from "@corporate-code-generator/core";

import {
  DOTNET_NUGET_SOURCE,
  DOTNET_PACKAGE_VERSIONS,
  DOTNET_SDK_ALLOW_PRERELEASE,
  DOTNET_SDK_ROLL_FORWARD,
  DOTNET_SDK_VERSION,
  DOTNET_TARGET_FRAMEWORK,
  DOTNET_TEST_RUNNER,
} from "../platform/DotNetPlatform.js";
import { DotNetApplicationTransformer } from "../transformers/DotNetApplicationTransformer.js";
import { DotNetSolutionTransformer } from "../transformers/DotNetSolutionTransformer.js";

export class DotNetCleanArchitectureBuildArtifactProducer
  implements GenerationArtifactProducer {

  public readonly profileId = "dotnet-clean-architecture";
  public readonly moduleId = "build";

  public constructor(
    private readonly applicationTransformer: DotNetApplicationTransformer =
      new DotNetApplicationTransformer(),
    private readonly solutionTransformer: DotNetSolutionTransformer =
      new DotNetSolutionTransformer(),
  ) {}

  public produce(
    request: GenerationRequest,
  ): readonly TemplateInvocation[] {
    // Transforming the application validates it: a model the Core module would
    // reject must not produce a build skeleton either.
    const readme = this.applicationTransformer.transformReadme(request.application, {
      sdkVersion: DOTNET_SDK_VERSION,
      targetFramework: DOTNET_TARGET_FRAMEWORK,
      languageVersion: request.profile.technology.languageVersion,
      moduleIds: request.modules.map((module) => module.id),
    });

    const model = {
      sdkVersion: DOTNET_SDK_VERSION,
      sdkRollForward: DOTNET_SDK_ROLL_FORWARD,
      sdkAllowPrerelease: DOTNET_SDK_ALLOW_PRERELEASE,
      targetFramework: DOTNET_TARGET_FRAMEWORK,
      languageVersion: request.profile.technology.languageVersion,
      testRunner: DOTNET_TEST_RUNNER,
      nugetSource: DOTNET_NUGET_SOURCE,
      packageVersions: DOTNET_PACKAGE_VERSIONS,
      ...this.solutionTransformer.transform(request.modules.map((module) => module.id)),
    };

    return [
      { templateId: "build-global-json", model, outputVariables: {} },
      { templateId: "build-directory-build-props", model, outputVariables: {} },
      { templateId: "build-directory-packages-props", model, outputVariables: {} },
      { templateId: "build-nuget-config", model, outputVariables: {} },
      {
        templateId: "build-solution",
        model,
        outputVariables: { solutionName: request.application.name },
      },
      { templateId: "build-gitignore", model, outputVariables: {} },
      { templateId: "build-readme", model: readme, outputVariables: {} },
    ];
  }
}
