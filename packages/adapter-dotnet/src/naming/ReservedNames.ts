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
  ["CoreException", "Core.Commons.Exceptions"],
  ["FieldViolation", "Core.Commons.Exceptions"],
  ["NotFoundException", "Core.Commons.Exceptions"],
  ["ValidationException", "Core.Commons.Exceptions"],
  // Generated into the UnitTest.Core assembly by the Microsoft Testing Platform build targets.
  ["SelfRegisteredExtensions", "UnitTest.Core"],
]);
