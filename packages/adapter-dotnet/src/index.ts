export {
  BOOTSTRAP_PACKAGE_REFERENCES,
  BOOTSTRAP_TEST_PACKAGE_REFERENCES,
  DOTNET_NUGET_SOURCE,
  DOTNET_PACKAGE_VERSIONS,
  DOTNET_SDK_ALLOW_PRERELEASE,
  DOTNET_SDK_ROLL_FORWARD,
  DOTNET_SDK_VERSION,
  DOTNET_TARGET_FRAMEWORK,
  DOTNET_TEST_RUNNER,
  DOTNET_WEB_SDK_IMPLICIT_USINGS,
  INTEGRATION_TEST_PACKAGE_REFERENCES,
  UNIT_TEST_PACKAGE_REFERENCES,
  WEB_API_FRAMEWORK_REFERENCES,
  WEB_API_INTEGRATION_TEST_PACKAGE_REFERENCES,
} from "./platform/DotNetPlatform.js";

export type { DotNetNuGetSource, DotNetPackageVersion } from "./platform/DotNetPlatform.js";

export { CSharpSampleValueResolver } from "./types/CSharpSampleValueResolver.js";

export { CSharpTypeResolver } from "./types/CSharpTypeResolver.js";

export { JsonSampleValueResolver } from "./types/JsonSampleValueResolver.js";

export {
  IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
  IDENTIFIER_REQUIRED_MESSAGE_KEY,
  PATCH_EMPTY_DEFAULT_MESSAGE,
  PATCH_EMPTY_FIELD,
  PATCH_EMPTY_MESSAGE_KEY,
  VALIDATION_DEFAULT_MESSAGE,
  VALIDATION_MESSAGE_KEY,
  notFoundDefaultMessage,
  notFoundMessageKey,
  requiredDefaultMessage,
  requiredMessageKey,
} from "./rules/CoreMessageRules.js";

export {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  catalogOf,
  commonMessages,
  notFoundText,
  requiredText,
} from "./rules/LocalizationRules.js";

export type { LocalizationEntity, LocalizedMessage, SupportedLocale } from "./rules/LocalizationRules.js";

export { REGISTRATION_METHOD } from "./rules/RegistrationRules.js";

export {
  isValidCSharpName,
  toCSharpName,
  toCSharpRootNamespace,
  toFeatureName,
} from "./naming/CSharpNames.js";

export {
  CONFLICT_FIELD_DEFAULT_MESSAGE,
  CONFLICT_FIELD_MESSAGE_KEY,
  alreadyExistsMessage,
  alreadyExistsMessageKey,
} from "./rules/PersistenceMessageRules.js";
export { conflictCondition, fieldsLiteral, isUniqueComparable, reportedFields } from "./rules/UniquenessRules.js";
export type { UniqueCheck, UniqueMember } from "./rules/UniquenessRules.js";

export {
  INTERNAL_SERVER_ERROR_MESSAGE,
  INTERNAL_SERVER_ERROR_MESSAGE_KEY,
  INVALID_VALUE_DEFAULT_MESSAGE,
  INVALID_VALUE_MESSAGE_KEY,
  UNHANDLED_EXCEPTION_LOG_MESSAGE,
} from "./rules/WebMessageRules.js";

export {
  collectionPath,
  collectionSegment,
  createEndpointName,
  deleteEndpointName,
  endpointTag,
  getByIdEndpointName,
  getByIdPath,
  HEALTH_LIVE_PATH,
  HEALTH_READY_PATH,
  mapEndpointsMethodName,
  OPEN_API_DOCUMENT_PATH,
  patchEndpointName,
  toKebabCase,
  updateEndpointName,
} from "./naming/RestNames.js";

export { orderUsings } from "./naming/Usings.js";

export { entityTypeNames, generatedTypeNames } from "./naming/GeneratedTypeNames.js";

export type { EntityTypeNames, GeneratedTypeName } from "./naming/GeneratedTypeNames.js";

export { IMPLICIT_USING_TYPE_NAMES } from "./naming/ImplicitUsingTypeNames.js";

export { TEST_FRAMEWORK_TYPE_NAMES } from "./naming/TestFrameworkTypeNames.js";

export { WEB_API_TYPE_NAMES } from "./naming/WebApiTypeNames.js";

export {
  BOOTSTRAP_REFERENCED_TYPE_LOCATIONS,
  GENERATED_TYPE_LOCATIONS,
  RECORD_MEMBER_NAMES,
  RESERVED_LAYOUT_SEGMENTS,
  WEB_API_REFERENCED_FRAMEWORK_TYPES,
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
  DotNetBootstrapEntityTemplateModel,
  DotNetBootstrapTemplateModel,
  DotNetEntityNamesTemplateModel,
  DotNetEntityNamespacesTemplateModel,
  DotNetEntityTemplateModel,
  DotNetEntityWebTemplateModel,
  DotNetIdentifierParserTemplateModel,
  DotNetIdentifierTemplateModel,
  DotNetEntityLocalizedTemplateModel,
  DotNetInitializerTemplateModel,
  DotNetLocaleCatalogTemplateModel,
  DotNetLocaleTemplateModel,
  DotNetLocalizationTemplateModel,
  DotNetLocalizedEntryTemplateModel,
  DotNetMalformedIdentifierTestTemplateModel,
  DotNetMissingValueTestTemplateModel,
  DotNetMutablePropertyTemplateModel,
  DotNetPropertyTemplateModel,
  DotNetReadmeApiTemplateModel,
  DotNetReadmeEndpointTemplateModel,
  DotNetReadmeEntityTemplateModel,
  DotNetReadmeHostTemplateModel,
  DotNetReadmeModuleTemplateModel,
  DotNetReadmeTemplateModel,
  DotNetRegistrationTemplateModel,
  DotNetSingletonAssertionTemplateModel,
  DotNetSolutionFolderTemplateModel,
  DotNetSolutionTemplateModel,
  DotNetUniquenessCheckTemplateModel,
  DotNetUniquenessHttpTestTemplateModel,
  DotNetUniquenessScenarioTemplateModel,
  DotNetUniquenessTemplateModel,
  DotNetViolationExpectationTemplateModel,
  DotNetViolationTemplateModel,
  DotNetWebApiNamespacesTemplateModel,
  DotNetWebApiTemplateModel,
} from "./model/DotNetTemplateModels.js";

export {
  DotNetApplicationTransformer,
} from "./transformers/DotNetApplicationTransformer.js";

export {
  DotNetSolutionTransformer,
} from "./transformers/DotNetSolutionTransformer.js";

export {
  DotNetCleanArchitectureBootstrapArtifactProducer,
} from "./generation/DotNetCleanArchitectureBootstrapArtifactProducer.js";

export {
  DotNetCleanArchitectureBuildArtifactProducer,
} from "./generation/DotNetCleanArchitectureBuildArtifactProducer.js";

export {
  DotNetCleanArchitectureCoreArtifactProducer,
} from "./generation/DotNetCleanArchitectureCoreArtifactProducer.js";

export {
  DotNetCleanArchitectureInfraPersistenceArtifactProducer,
} from "./generation/DotNetCleanArchitectureInfraPersistenceArtifactProducer.js";

export {
  DotNetCleanArchitectureWebApiArtifactProducer,
} from "./generation/DotNetCleanArchitectureWebApiArtifactProducer.js";
