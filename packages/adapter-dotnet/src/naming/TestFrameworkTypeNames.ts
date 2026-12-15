/**
 * Public top-level non-generic types of the `Xunit` namespace that the packages
 * of a generated unit-test project (xunit.v3 and its transitive dependencies) put
 * in scope through `using Xunit;`, as "Name<TAB>Namespace" lines sorted ordinally
 * by name.
 *
 * Derived from the restored UnitTest.Core project by
 * scripts/dotnet/list-test-framework-type-names.cs; the .NET solution build smoke
 * re-runs that script and fails if this list is stale, for example after the
 * xunit.v3 version in DotNetPlatform.ts changes. Do not edit by hand.
 */
const TEST_FRAMEWORK_LINES = `
AssemblyFixtureAttribute	Xunit
AssemblyUtility	Xunit
Assert	Xunit
AssertEquivalenceComparer	Xunit
CaptureConsoleAttribute	Xunit
CaptureTraceAttribute	Xunit
ClassDataAttribute	Xunit
CollectionAttribute	Xunit
CollectionBehavior	Xunit
CollectionBehaviorAttribute	Xunit
CollectionDefinitionAttribute	Xunit
CulturedFactAttribute	Xunit
CulturedFactAttributeDiscoverer	Xunit
CulturedTheoryAttribute	Xunit
CulturedTheoryAttributeDiscoverer	Xunit
FactAttribute	Xunit
FrontControllerFindAndRunSettings	Xunit
FrontControllerFindSettings	Xunit
FrontControllerLaunchOptions	Xunit
FrontControllerRunSettings	Xunit
FrontControllerSettingsBase	Xunit
IAsyncLifetime	Xunit
IFrontController	Xunit
IFrontControllerDiscoverer	Xunit
ITestContext	Xunit
ITestContextAccessor	Xunit
ITestContextExtensions	Xunit
ITestOutputHelper	Xunit
ITheoryDataRow	Xunit
InlineDataAttribute	Xunit
MediaTypeUtility	Xunit
MemberDataAttribute	Xunit
Record	Xunit
TestCaseOrdererAttribute	Xunit
TestClassAttribute	Xunit
TestClassOrdererAttribute	Xunit
TestCollectionOrdererAttribute	Xunit
TestContext	Xunit
TestContextExtensions	Xunit
TestEngineStatus	Xunit
TestFrameworkAttribute	Xunit
TestMethodOrdererAttribute	Xunit
TestPipelineStage	Xunit
TestResult	Xunit
TestResultState	Xunit
TheoryAttribute	Xunit
TheoryData	Xunit
TheoryDataRow	Xunit
TheoryDataRowBase	Xunit
TheoryDataRowBaseExtensions	Xunit
TraitAttribute	Xunit
`;

function parse(lines: string): ReadonlyMap<string, string> {
  const entries = new Map<string, string>();

  for (const line of lines.split("\n")) {
    const [name, namespace] = line.split("\t");
    if (name !== undefined && namespace !== undefined) entries.set(name, namespace);
  }

  return entries;
}

/** Type simple name -> the namespace that declares it (always `Xunit`). */
export const TEST_FRAMEWORK_TYPE_NAMES: ReadonlyMap<string, string> = parse(TEST_FRAMEWORK_LINES);
