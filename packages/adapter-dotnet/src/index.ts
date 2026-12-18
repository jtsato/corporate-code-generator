export {
  BOOTSTRAP_PACKAGE_REFERENCES,
  BOOTSTRAP_TEST_PACKAGE_REFERENCES,
  DOTNET_NUGET_SOURCE,
  DOTNET_CONTAINER_BUILD_WORKING_DIRECTORY,
  DOTNET_CONTAINER_BUILDER_IMAGE,
  DOTNET_CONTAINER_DOCKERFILE,
  DOTNET_CONTAINER_APPLICATION_SOURCE_DIRECTORY,
  DOTNET_CONTAINER_DOTNET_COMMAND,
  DOTNET_CONTAINER_GROUP_ID,
  DOTNET_CONTAINER_GROUP_NAME,
  DOTNET_CONTAINER_HEALTHCHECK_INTERVAL,
  DOTNET_CONTAINER_HEALTHCHECK_RETRIES,
  DOTNET_CONTAINER_HEALTHCHECK_START_PERIOD,
  DOTNET_CONTAINER_HEALTHCHECK_TIMEOUT,
  DOTNET_CONTAINER_PORT,
  DOTNET_CONTAINER_PUBLISH_OUTPUT_PATH,
  DOTNET_CONTAINER_RESTART_POLICY,
  DOTNET_CONTAINER_RUNTIME_IMAGE,
  DOTNET_CONTAINER_RUNTIME_PUBLISH_PATH,
  DOTNET_CONTAINER_RUNTIME_WORKING_DIRECTORY,
  DOTNET_CONTAINER_SERVICE_NAME,
  DOTNET_CONTAINER_USER_ID,
  DOTNET_CONTAINER_USER_NAME,
  DOTNET_CONTAINER_WGET_COMMAND,
  DOTNET_GITHUB_ACTIONS_CHECKOUT_REF,
  DOTNET_GITHUB_ACTIONS_SETUP_DOTNET_REF,
  DOTNET_NUGET_AUDIT_ENABLED,
  DOTNET_NUGET_AUDIT_ERROR_CODES,
  DOTNET_NUGET_AUDIT_LEVEL,
  DOTNET_NUGET_AUDIT_MODE,
  DOTNET_NUGET_AUDIT_PIPELINE_PROPERTY,
  DOTNET_NUGET_AUDIT_WARNING_CODES,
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
export type { DockerComposeTemplateModel } from "./model/DockerComposeTemplateModel.js";
export type { DockerfileProjectCopyTemplateModel, DockerfileTemplateModel } from "./model/DockerfileTemplateModel.js";
export { normalizeDockerImageName } from "./naming/DockerImageName.js";

export { CSharpSampleValueResolver } from "./types/CSharpSampleValueResolver.js";

export { PERSISTENCE_OPTION_ID, persistenceOf } from "./options/PersistenceOption.js";
export type { PersistenceOption } from "./options/PersistenceOption.js";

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
  DotNetBuildTemplateModel,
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
  DotNetReadmeContainerTemplateModel,
  DotNetReadmeCiTemplateModel,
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
export type { GithubActionsDotNetCiTemplateModel } from "./model/GithubActionsDotNetCiTemplateModel.js";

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
