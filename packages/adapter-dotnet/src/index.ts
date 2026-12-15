export {
  DOTNET_PACKAGE_VERSIONS,
  DOTNET_SDK_ALLOW_PRERELEASE,
  DOTNET_SDK_ROLL_FORWARD,
  DOTNET_SDK_VERSION,
  DOTNET_TARGET_FRAMEWORK,
} from "./platform/DotNetPlatform.js";

export type { DotNetPackageVersion } from "./platform/DotNetPlatform.js";

export { CSharpTypeResolver } from "./types/CSharpTypeResolver.js";

export {
  isValidCSharpName,
  toCSharpName,
  toCSharpRootNamespace,
  toFeatureName,
} from "./naming/CSharpNames.js";

export { IMPLICIT_USING_TYPE_NAMES } from "./naming/ImplicitUsingTypeNames.js";

export {
  RECORD_MEMBER_NAMES,
  RESERVED_LAYOUT_SEGMENTS,
} from "./naming/ReservedNames.js";

export { DotNetModelValidator } from "./validation/DotNetModelValidator.js";

export {
  DotNetModelValidationError,
} from "./validation/DotNetModelValidationError.js";

export type {
  DotNetModelValidationIssue,
} from "./validation/DotNetModelValidationError.js";

export type {
  DotNetApplicationTemplateModel,
  DotNetEntityTemplateModel,
  DotNetPropertyTemplateModel,
  DotNetSolutionFolderTemplateModel,
  DotNetSolutionTemplateModel,
} from "./model/DotNetTemplateModels.js";

export {
  DotNetApplicationTransformer,
} from "./transformers/DotNetApplicationTransformer.js";

export {
  DotNetSolutionTransformer,
} from "./transformers/DotNetSolutionTransformer.js";

export {
  DotNetCleanArchitectureBuildArtifactProducer,
} from "./generation/DotNetCleanArchitectureBuildArtifactProducer.js";

export {
  DotNetCleanArchitectureCoreArtifactProducer,
} from "./generation/DotNetCleanArchitectureCoreArtifactProducer.js";
