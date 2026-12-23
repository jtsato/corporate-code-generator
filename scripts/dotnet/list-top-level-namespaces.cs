// Lists the first segment of every namespace, public or not, that the assemblies
// under a build output declare or, given a namespace, the public types it declares
// there. A generated entity cannot be named like one of the first (ADR-136). Part
// of the manual audit of docs/project/QUALITY-GATES.md, for use after a package
// upgrade; no gate runs it.
//
// Usage: dotnet run scripts/dotnet/list-top-level-namespaces.cs -- <build-output-directory> [<namespace>]
using System.Reflection;
using System.Reflection.Metadata;
using System.Reflection.PortableExecutable;

if (args.Length is 0 or > 2 || !Directory.Exists(args[0]))
{
    Console.Error.WriteLine("Usage: dotnet run list-top-level-namespaces.cs -- <build-output-directory> [<namespace>]");
    return 1;
}

var names = new SortedSet<string>(StringComparer.Ordinal);

foreach (var path in Directory.EnumerateFiles(args[0], "*.dll", SearchOption.AllDirectories))
{
    using var stream = File.OpenRead(path);
    using var assembly = new PEReader(stream);
    if (!assembly.HasMetadata) continue;

    var metadata = assembly.GetMetadataReader();
    foreach (var handle in metadata.TypeDefinitions)
    {
        var type = metadata.GetTypeDefinition(handle);
        var space = metadata.GetString(type.Namespace);

        if (args.Length == 1 && space.Length > 0) names.Add(space.Split('.')[0]);
        // Nested types have another visibility, so only top-level ones match.
        if (args.Length == 2 && space == args[1] && (type.Attributes & TypeAttributes.VisibilityMask) == TypeAttributes.Public)
        {
            names.Add(metadata.GetString(type.Name));
        }
    }
}

foreach (var name in names) Console.WriteLine(name);

return 0;
