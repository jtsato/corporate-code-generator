// Lists the public top-level non-generic types, in the namespaces the generated web
// API and Bootstrap code imports, that a restored IntegrationTest.Bootstrap project
// compiles against: the Microsoft.AspNetCore.App and Microsoft.NETCore.App reference
// packs next to the running SDK, plus the compile assemblies of the
// Microsoft.AspNetCore.Mvc.Testing, Microsoft.AspNetCore.OpenApi and
// Microsoft.AspNetCore.TestHost packages.
//
// Usage: dotnet run scripts/dotnet/list-web-api-type-names.cs -- <project.assets.json> <output-file>
//
// <project.assets.json> is the restore result (obj/project.assets.json) of a
// generated IntegrationTest.Bootstrap project. It references the three packages
// above directly or through Bootstrap, and the script reads their compile assets in
// the net10.0 target, so it follows whatever versions the generated package catalog
// pins.
//
// The output is one "Name<TAB>Namespace" line per type, sorted ordinally by name and
// then by namespace, with LF line endings and no byte order mark. A type declared in
// more than one of those namespaces has one line per namespace.
// packages/adapter-dotnet/src/naming/WebApiTypeNames.ts is derived from it and
// tests/smoke/dotnet-solution-build.smoke.test.ts checks that the two still agree.
//
// Exit codes: 0 success, 2 wrong arguments, 3 no net10.0 target in the assets file,
// 4 a reference pack was not found next to the running SDK, 5 the assets file has no
// compile assembly of any of those packages or an assembly is missing from every
// package folder.
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;

if (args.Length != 2)
{
    Console.Error.WriteLine("Expected two arguments: the project.assets.json path and the output file path.");
    return 2;
}

string[] webApiNamespaces =
[
    "Microsoft.AspNetCore.Builder",
    "Microsoft.AspNetCore.Diagnostics",
    "Microsoft.AspNetCore.Hosting",
    "Microsoft.AspNetCore.Http",
    "Microsoft.AspNetCore.Http.HttpResults",
    "Microsoft.AspNetCore.Mvc.Testing",
    "Microsoft.AspNetCore.Routing",
    "Microsoft.AspNetCore.TestHost",
    "Microsoft.Extensions.Configuration",
    "Microsoft.Extensions.DependencyInjection",
    "Microsoft.Extensions.Hosting",
    "Microsoft.Extensions.Logging",
    "System.Globalization",
    "System.Net.Http.Json",
    "System.Text.Json",
    "System.Text.Json.Serialization",
];

using JsonDocument assets = JsonDocument.Parse(File.ReadAllText(args[0]));
JsonElement root = assets.RootElement;

if (!root.TryGetProperty("targets", out JsonElement targets)
    || !targets.TryGetProperty("net10.0", out JsonElement target))
{
    Console.Error.WriteLine("The assets file has no 'net10.0' target.");
    return 3;
}

string[] packageIds = ["Microsoft.AspNetCore.Mvc.Testing", "Microsoft.AspNetCore.OpenApi", "Microsoft.AspNetCore.TestHost"];
var assemblyPaths = new List<string>();
foreach (string pack in new[] { "Microsoft.NETCore.App.Ref", "Microsoft.AspNetCore.App.Ref" })
{
    string? referenceDirectory = FindReferenceDirectory(pack);
    if (referenceDirectory is null)
    {
        Console.Error.WriteLine($"{pack} 10.0.x was not found next to the running SDK.");
        return 4;
    }

    Console.WriteLine($"Read {referenceDirectory}");
    assemblyPaths.AddRange(Directory.EnumerateFiles(referenceDirectory, "*.dll"));
}

string[] packageFolders = root.TryGetProperty("packageFolders", out JsonElement folders)
    ? folders.EnumerateObject().Select(folder => folder.Name).ToArray()
    : [];

int packageAssemblies = 0;
foreach (JsonProperty package in target.EnumerateObject())
{
    // "Microsoft.AspNetCore.Mvc.Testing/10.0.16" -> <folder>/microsoft.aspnetcore.mvc.testing/10.0.16/<compile path>
    string[] idAndVersion = package.Name.Split('/');
    if (!packageIds.Contains(idAndVersion[0])
        || !package.Value.TryGetProperty("compile", out JsonElement compile))
    {
        continue;
    }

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
            return 5;
        }

        assemblyPaths.Add(assemblyPath);
        packageAssemblies++;
    }
}

if (packageAssemblies == 0)
{
    Console.Error.WriteLine("The assets file has no compile assembly of Microsoft.AspNetCore.Mvc.Testing, Microsoft.AspNetCore.OpenApi or Microsoft.AspNetCore.TestHost.");
    return 5;
}

var found = new HashSet<(string Name, string Namespace)>();
foreach (string assemblyPath in assemblyPaths)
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
        if (name.Contains('`') || !webApiNamespaces.Contains(ns))
        {
            continue;
        }

        found.Add((name, ns));
    }
}

IEnumerable<string> lines = found
    .OrderBy(entry => entry.Name, StringComparer.Ordinal)
    .ThenBy(entry => entry.Namespace, StringComparer.Ordinal)
    .Select(entry => $"{entry.Name}\t{entry.Namespace}\n");

File.WriteAllText(args[1], string.Concat(lines), new UTF8Encoding(false));
Console.WriteLine($"Read {args[0]}");
return 0;

static string? FindReferenceDirectory(string pack)
{
    // <dotnet root>/shared/Microsoft.NETCore.App/<version>/ -> <dotnet root>/packs
    string runtimeDirectory = RuntimeEnvironment.GetRuntimeDirectory()
        .TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
    string? dotnetRoot = Path.GetDirectoryName(Path.GetDirectoryName(Path.GetDirectoryName(runtimeDirectory)));
    if (dotnetRoot is null)
    {
        return null;
    }

    string packs = Path.Combine(dotnetRoot, "packs", pack);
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
