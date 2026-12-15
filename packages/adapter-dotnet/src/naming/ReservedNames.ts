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
