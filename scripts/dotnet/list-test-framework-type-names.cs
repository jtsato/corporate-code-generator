// Lists the public top-level non-generic types in the `Xunit` namespace that the
// generated unit tests import (`using Xunit;`) from the packages a restored test
// project compiles against.
//
// Usage: dotnet run scripts/dotnet/list-test-framework-type-names.cs -- <project.assets.json> <output-file>
//
// <project.assets.json> is the restore result (obj/project.assets.json) of a
// generated UnitTest.Core project. The script reads the compile assets of every
// package in its net10.0 target, so it follows whatever xunit.v3 resolves to.
//
// The output is one "Name<TAB>Xunit" line per type, sorted ordinally by name, with
// LF line endings and no byte order mark. packages/adapter-dotnet/src/naming/
// TestFrameworkTypeNames.ts is derived from it and
// tests/smoke/dotnet-solution-build.smoke.test.ts checks that the two still agree.
//
// Exit codes: 0 success, 2 wrong arguments, 3 no net10.0 target in the assets file, 4 a package assembly
// the assets file lists is missing from every package folder.
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;
using System.Text;
using System.Text.Json;

if (args.Length != 2)
{
    Console.Error.WriteLine("Expected two arguments: the project.assets.json path and the output file path.");
    return 2;
}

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
            if (name.Contains('`') || reader.GetString(definition.Namespace) != "Xunit")
            {
                continue;
            }

            found.Add(name);
        }
    }
}

IEnumerable<string> lines = found
    .OrderBy(name => name, StringComparer.Ordinal)
    .Select(name => $"{name}\tXunit\n");

File.WriteAllText(args[1], string.Concat(lines), new UTF8Encoding(false));
Console.WriteLine($"Read {args[0]}");
return 0;
