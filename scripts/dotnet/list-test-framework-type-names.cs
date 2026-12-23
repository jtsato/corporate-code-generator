// Lists the public top-level non-generic types in one namespace, `Xunit` unless
// another is given, that the generated tests import (`using Xunit;`) from the
// packages a restored test project compiles against.
//
// Usage: dotnet run scripts/dotnet/list-test-framework-type-names.cs -- <project.assets.json> <output-file> [namespace]
//
// <project.assets.json> is the restore result (obj/project.assets.json) of a
// generated test project: UnitTest.Core for `Xunit`, IntegrationTest.Infra.Persistence of
// `persistence=efcore` for `Microsoft.EntityFrameworkCore`. The script reads the compile
// assets of every package in its net10.0 target, so it follows whatever they resolve to.
//
// The output is one "Name<TAB>Namespace" line per type, sorted ordinally by name, with
// LF line endings and no byte order mark. TestFrameworkTypeNames.ts and
// EfCoreTypeNames.ts in packages/adapter-dotnet/src/naming are derived from it and
// tests/smoke/dotnet-solution-build.smoke.test.ts checks that they still agree.
//
// Exit codes: 0 success, 2 wrong arguments, 3 no net10.0 target in the assets file, 4 a package assembly
// the assets file lists is missing from every package folder.
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;
using System.Text;
using System.Text.Json;

if (args.Length is not (2 or 3))
{
    Console.Error.WriteLine("Expected the project.assets.json path, the output file path and optionally a namespace.");
    return 2;
}

string listedNamespace = args.Length == 3 ? args[2] : "Xunit";

using JsonDocument assets = JsonDocument.Parse(File.ReadAllText(args[0]));
JsonElement root = assets.RootElement;

if (!root.TryGetProperty("targets", out JsonElement targets)
    || !targets.TryGetProperty("net10.0", out JsonElement target))
{
    Console.Error.WriteLine("The assets file has no 'net10.0' target.");
    return 3;
}

string[] packageFolders = root.TryGetProperty("packageFolders", out JsonElement folders)
    ? folders.EnumerateObject().Select(folder => folder.Name).ToArray()
    : [];

var found = new HashSet<string>(StringComparer.Ordinal);
foreach (JsonProperty package in target.EnumerateObject())
{
    if (!package.Value.TryGetProperty("type", out JsonElement kind) || kind.GetString() != "package")
    {
        continue;
    }

    if (!package.Value.TryGetProperty("compile", out JsonElement compile))
    {
        continue;
    }

    // "xunit.v3.assert/4.0.4" -> <folder>/xunit.v3.assert/4.0.4/<compile path>
    string[] idAndVersion = package.Name.Split('/');
    foreach (JsonProperty item in compile.EnumerateObject())
    {
        if (item.Name.EndsWith("/_._", StringComparison.Ordinal))
        {
            continue;
        }

        string? assemblyPath = packageFolders
            .Select(folder => Path.Combine(folder, idAndVersion[0].ToLowerInvariant(), idAndVersion[1], item.Name))
            .FirstOrDefault(File.Exists);
        if (assemblyPath is null)
        {
            Console.Error.WriteLine($"Package assembly not found for {package.Name}: {item.Name}");
            return 4;
        }

        using FileStream stream = File.OpenRead(assemblyPath);
        using var peReader = new PEReader(stream);
        if (!peReader.HasMetadata)
        {
            continue;
        }

        MetadataReader reader = peReader.GetMetadataReader();
        foreach (TypeDefinitionHandle handle in reader.TypeDefinitions)
        {
            TypeDefinition definition = reader.GetTypeDefinition(handle);
            if (!definition.GetDeclaringType().IsNil)
            {
                continue;
            }

            if ((definition.Attributes & System.Reflection.TypeAttributes.VisibilityMask)
                != System.Reflection.TypeAttributes.Public)
            {
                continue;
            }

            string name = reader.GetString(definition.Name);
            if (name.Contains('`') || reader.GetString(definition.Namespace) != listedNamespace)
            {
                continue;
            }

            found.Add(name);
        }
    }
}

IEnumerable<string> lines = found
    .OrderBy(name => name, StringComparer.Ordinal)
    .Select(name => $"{name}\t{listedNamespace}\n");

File.WriteAllText(args[1], string.Concat(lines), new UTF8Encoding(false));
Console.WriteLine($"Read {args[0]}");
return 0;
