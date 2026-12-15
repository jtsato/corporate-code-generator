// Lists the public top-level non-generic types that the SDK's ImplicitUsings
// (System, System.Collections.Generic, System.IO, System.Linq, System.Net.Http,
// System.Threading, System.Threading.Tasks) bring into scope in a net10.0 project.
//
// Usage: dotnet run scripts/dotnet/list-implicit-using-type-names.cs -- <output-file>
//
// The output is one "Name<TAB>Namespace" line per type, sorted ordinally by name,
// with LF line endings. packages/adapter-dotnet/src/naming/ImplicitUsingTypeNames.ts
// is derived from it and tests/smoke/dotnet-solution-build.smoke.test.ts checks
// that the two still agree.
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;
using System.Runtime.InteropServices;
using System.Text;

if (args.Length != 1)
{
    Console.Error.WriteLine("Expected exactly one argument: the output file path.");
    return 2;
}

string[] implicitNamespaces =
[
    "System",
    "System.Collections.Generic",
    "System.IO",
    "System.Linq",
    "System.Net.Http",
    "System.Threading",
    "System.Threading.Tasks",
];

string? referenceDirectory = FindReferenceDirectory();
if (referenceDirectory is null)
{
    Console.Error.WriteLine("Microsoft.NETCore.App.Ref 10.0.x was not found next to the running SDK.");
    return 3;
}

var found = new List<(string Name, string Namespace)>();
foreach (string assemblyPath in Directory.EnumerateFiles(referenceDirectory, "*.dll"))
{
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

        string ns = reader.GetString(definition.Namespace);
        string name = reader.GetString(definition.Name);
        if (name.Contains('`') || !implicitNamespaces.Contains(ns))
        {
            continue;
        }

        found.Add((name, ns));
    }
}

var lines = found
    .Distinct()
    .OrderBy(entry => entry.Name, StringComparer.Ordinal)
    .ThenBy(entry => entry.Namespace, StringComparer.Ordinal)
    .Select(entry => $"{entry.Name}\t{entry.Namespace}\n");

File.WriteAllText(args[0], string.Concat(lines), new UTF8Encoding(false));
Console.WriteLine($"Read {referenceDirectory}");
return 0;

static string? FindReferenceDirectory()
{
    // <dotnet root>/shared/Microsoft.NETCore.App/<version>/ -> <dotnet root>/packs
    string runtimeDirectory = RuntimeEnvironment.GetRuntimeDirectory()
        .TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
    string? dotnetRoot = Path.GetDirectoryName(Path.GetDirectoryName(Path.GetDirectoryName(runtimeDirectory)));
    if (dotnetRoot is null)
    {
        return null;
    }

    string packs = Path.Combine(dotnetRoot, "packs", "Microsoft.NETCore.App.Ref");
    string exact = Path.Combine(packs, Environment.Version.ToString(), "ref", "net10.0");
    if (Directory.Exists(exact))
    {
        return exact;
    }

    if (!Directory.Exists(packs))
    {
        return null;
    }

    return Directory.EnumerateDirectories(packs, "10.0.*")
        .Select(directory => (Directory: directory, Version: Version.TryParse(Path.GetFileName(directory), out Version? v) ? v : null))
        .Where(candidate => candidate.Version is not null)
        .OrderByDescending(candidate => candidate.Version)
        .Select(candidate => Path.Combine(candidate.Directory, "ref", "net10.0"))
        .FirstOrDefault(Directory.Exists);
}
