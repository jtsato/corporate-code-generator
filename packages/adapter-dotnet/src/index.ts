export {
  DOTNET_NUGET_SOURCE,
  DOTNET_PACKAGE_VERSIONS,
  DOTNET_SDK_ALLOW_PRERELEASE,
  DOTNET_SDK_ROLL_FORWARD,
  DOTNET_SDK_VERSION,
  DOTNET_TARGET_FRAMEWORK,
  DOTNET_TEST_RUNNER,
  INTEGRATION_TEST_PACKAGE_REFERENCES,
  UNIT_TEST_PACKAGE_REFERENCES,
} from "./platform/DotNetPlatform.js";

export type { DotNetNuGetSource, DotNetPackageVersion } from "./platform/DotNetPlatform.js";

export { CSharpSampleValueResolver } from "./types/CSharpSampleValueResolver.js";

export { CSharpTypeResolver } from "./types/CSharpTypeResolver.js";

export {
  IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
  IDENTIFIER_REQUIRED_MESSAGE_KEY,
  VALIDATION_DEFAULT_MESSAGE,
  VALIDATION_MESSAGE_KEY,
  notFoundDefaultMessage,
  notFoundMessageKey,
  requiredDefaultMessage,
  requiredMessageKey,
} from "./rules/CoreMessageRules.js";

export {
  isValidCSharpName,
  toCSharpName,
  toCSharpRootNamespace,
  toFeatureName,
} from "./naming/CSharpNames.js";

export { alreadyExistsMessage } from "./rules/PersistenceMessageRules.js";

export { entityTypeNames, generatedTypeNames } from "./naming/GeneratedTypeNames.js";

export type { EntityTypeNames, GeneratedTypeName } from "./naming/GeneratedTypeNames.js";

export { IMPLICIT_USING_TYPE_NAMES } from "./naming/ImplicitUsingTypeNames.js";

export { TEST_FRAMEWORK_TYPE_NAMES } from "./naming/TestFrameworkTypeNames.js";

export {
  GENERATED_TYPE_LOCATIONS,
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
  DotNetEntityNamesTemplateModel,
  DotNetEntityNamespacesTemplateModel,
  DotNetEntityTemplateModel,
  DotNetIdentifierTemplateModel,
  DotNetInitializerTemplateModel,
  DotNetMissingValueTestTemplateModel,
  DotNetPropertyTemplateModel,
  DotNetSolutionFolderTemplateModel,
  DotNetSolutionTemplateModel,
  DotNetViolationExpectationTemplateModel,
  DotNetViolationTemplateModel,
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

export {
  DotNetCleanArchitectureInfraPersistenceArtifactProducer,
} from "./generation/DotNetCleanArchitectureInfraPersistenceArtifactProducer.js";
