import { EF_CORE_NAMESPACE } from "./EfCoreTypeNames.js";
import { PERSISTENCE_TRANSACTION_TYPE_NAME } from "./GeneratedTypeNames.js";
import { WEB_API_TYPE_NAMES } from "./WebApiTypeNames.js";

/**
 * Namespace segments the generated project layout owns, now or in a later
 * milestone. An entity whose type name equals one of them would have its simple
 * name resolve to the namespace.
 */
export const RESERVED_LAYOUT_SEGMENTS: readonly string[] = [
  "Core",
  "Domains",
  "Models",
  "Commons",
  "Commands",
  "Queries",
  "UseCases",
  "Gateways",
  "Infra",
  "Persistence",
  "Providers",
  "Repositories",
  "Mappers",
  "EntryPoint",
  "WebApi",
  "EntryPoints",
  "Presenters",
  "Localization",
  "Bootstrap",
  "UnitTest",
  "IntegrationTest",
];

/**
 * Members every C# record declares or inherits. A property with one of these
 * names either fails to compile or hides the member.
 */
export const RECORD_MEMBER_NAMES: readonly string[] = [
  "Clone",
  "EqualityContract",
  "Equals",
  "GetHashCode",
  "GetType",
  "MemberwiseClone",
  "PrintMembers",
  "ReferenceEquals",
  "ToString",
];

/**
 * Public types the generated code itself declares and refers to by their simple
 * name, mapped to the namespace (relative to the root namespace) that declares
 * them. An entity with one of these type names would declare a second type of
 * that name that generated code could not tell apart.
 */
export const GENERATED_TYPE_LOCATIONS: ReadonlyMap<string, string> = new Map([
  ["ConflictException", "Core.Commons.Exceptions"],
  ["CoreException", "Core.Commons.Exceptions"],
  ["FieldViolation", "Core.Commons.Exceptions"],
  ["NotFoundException", "Core.Commons.Exceptions"],
  ["ValidationException", "Core.Commons.Exceptions"],
  ["PageRequest", "Core.Commons.Paging"],
  ["PageResult", "Core.Commons.Paging"],
  ["SortDirection", "Core.Commons.Paging"],
  ["SortOrder", "Core.Commons.Paging"],
  ["FilterOperator", "Core.Commons.Filters"],
  ["FilterCondition", "Core.Commons.Filters"],
  ["FilterExpression", "Core.Commons.Filters"],
  ["InMemoryFilter", "Infra.Persistence.Commons.Filters"],
  ["InMemorySort", "Infra.Persistence.Commons.Sorting"],
  ["ResponseStatus", "EntryPoint.WebApi.Commons.Models"],
  ["ResponseStatusField", "EntryPoint.WebApi.Commons.Models"],
  ["WebApiExceptionHandler", "EntryPoint.WebApi.Commons.Exceptions"],
  ["InvariantText", "EntryPoint.WebApi.Commons.Presenters"],
  ["DateTimeOffsetJsonConverter", "EntryPoint.WebApi.Commons.Presenters"],
  ["FilterValueKind", "EntryPoint.WebApi.Commons.Presenters"],
  ["FilterFieldDefinition", "EntryPoint.WebApi.Commons.Presenters"],
  ["FilterParser", "EntryPoint.WebApi.Commons.Presenters"],
  ["SortParser", "EntryPoint.WebApi.Commons.Presenters"],
  ["LocaleNegotiation", "EntryPoint.WebApi.Commons.Localization"],
  ["MessageCatalog", "EntryPoint.WebApi.Commons.Localization"],
  ["WebApiTestHost", "IntegrationTest.EntryPoint.WebApi.Commons"],
  // Generated into the UnitTest.Core assembly by the Microsoft Testing Platform build targets.
  ["SelfRegisteredExtensions", "UnitTest.Core"],
]);

/**
 * Framework types the generated web API code refers to by their simple name, from
 * the namespaces it imports. A namespace segment spelled like one of them would
 * make that simple name resolve to the namespace. `JsonPropertyName` is used as
 * an attribute; the framework declares it as `JsonPropertyNameAttribute`.
 */
const WEB_API_REFERENCED_FRAMEWORK_TYPE_NAMES: readonly string[] = [
  "BadHttpRequestException",
  "HttpContext",
  "StatusCodes",
  "Created",
  "NoContent",
  "Ok",
  "TypedResults",
  "CultureInfo",
  "DateTimeStyles",
  "NumberStyles",
  "ExceptionHandlerOptions",
  "WebApplication",
  "WebApplicationOptions",
  "IExceptionHandler",
  "IEndpointRouteBuilder",
  "RouteGroupBuilder",
  "RouteHandlerOptions",
  "ILogger",
  "IServiceCollection",
  "JsonException",
  "JsonSerializer",
  "JsonSerializerOptions",
  "JsonTokenType",
  "Utf8JsonReader",
  "Utf8JsonWriter",
  "JsonConverter",
  "JsonIgnore",
  "JsonNumberHandling",
  "JsonPropertyName",
  // Used by the shared hosting contract (ADR-106 D2) and by the OpenAPI document test.
  "IApplicationBuilder",
  "JsonDocument",
];

/**
 * Types of the Bootstrap project that generated code refers to by their simple
 * name, mapped to the namespace (relative to the root namespace) that declares
 * them. They are kept apart from GENERATED_TYPE_LOCATIONS on purpose: a
 * namespace segment spelled like one of them is rejected (DOTNET017), but an
 * entity of that name stays valid, because the Bootstrap project never refers to
 * the entity's record (ADR-106 D4).
 */
export const BOOTSTRAP_REFERENCED_TYPE_LOCATIONS: ReadonlyMap<string, string> = new Map([
  ["Program", "Bootstrap"],
]);

/**
 * Generated types that only a model with relationships refers to next to the
 * record of an entity, mapped to the namespace (relative to the root namespace)
 * that declares them. An entity of that name would make both ambiguous (ADR-135).
 */
export const RELATIONSHIP_IMPORTED_TYPE_LOCATIONS: ReadonlyMap<string, string> = new Map([
  [PERSISTENCE_TRANSACTION_TYPE_NAME, "Infra.Persistence.Commons.Transactions"],
  ["ApplicationDbContext", "Infra.Persistence.Database"],
  ["PostgreSqlTestDatabase", "IntegrationTest.Infra.Persistence.Commons"],
]);

/**
 * Types that only the code and the tests of a relationship refer to by their
 * simple name, mapped to the namespace that declares them. A namespace segment
 * spelled like one of them would make that name resolve to the namespace, so it is
 * rejected only in a model with relationships (DOTNET017). The set is the same for
 * both persistence options: a model stays valid when the option changes.
 */
export const RELATIONSHIP_REFERENCED_TYPE_LOCATIONS: ReadonlyMap<string, string> = new Map([
  [PERSISTENCE_TRANSACTION_TYPE_NAME, "Infra.Persistence.Commons.Transactions"],
  ["PostgreSqlTestDatabase", "IntegrationTest.Infra.Persistence.Commons"],
  ["ActivatorUtilities", "Microsoft.Extensions.DependencyInjection"],
  ["CoreEventId", `${EF_CORE_NAMESPACE}.Diagnostics`],
  ["DeleteBehavior", EF_CORE_NAMESPACE],
  ["IDatabaseProvider", `${EF_CORE_NAMESPACE}.Storage`],
  ["IDbContextOptions", `${EF_CORE_NAMESPACE}.Infrastructure`],
  ["IsolationLevel", "System.Data"],
  ["NpgsqlCommand", "Npgsql"],
  ["NpgsqlConnection", "Npgsql"],
  ["NpgsqlConnectionStringBuilder", "Npgsql"],
]);

/** The test of this module asserts that every curated name resolves; the lookup cannot fail otherwise. */
function declaringNamespace(name: string): string {
  return (WEB_API_TYPE_NAMES.get(name) ?? WEB_API_TYPE_NAMES.get(`${name}Attribute`) as readonly string[])[0] as string;
}

/** The curated framework types above, mapped to the namespace WebApiTypeNames derives for each. */
export const WEB_API_REFERENCED_FRAMEWORK_TYPES: ReadonlyMap<string, string> = new Map(
  WEB_API_REFERENCED_FRAMEWORK_TYPE_NAMES.map((name): [string, string] => [name, declaringNamespace(name)]),
);
