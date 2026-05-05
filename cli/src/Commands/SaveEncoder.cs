using System.Runtime.Serialization;
using System.Runtime.Serialization.Formatters.Binary;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace UltrakillSaveCli.Commands;

static class SaveEncoder
{
    private static readonly Regex LevelFilePattern = new(
        @"^lvl(\d+)progress\.bepis$",
        RegexOptions.IgnoreCase | RegexOptions.Compiled
    );

    private static readonly Regex DifficultyFilePattern = new(
        @"^difficulty\d+progress\.bepis$",
        RegexOptions.IgnoreCase | RegexOptions.Compiled
    );

    public static void Run(string[] args)
    {
        if (args.Length < 2)
            throw new ArgumentException("encode-save requires <input.json> [slotDirectory]");

        var inputPath = args[1];
        if (!File.Exists(inputPath))
            throw new FileNotFoundException("Input save JSON file not found.", inputPath);

        using var document = JsonDocument.Parse(File.ReadAllText(inputPath));
        var root = document.RootElement;

        var saveDirectory = args.Length >= 3
            ? args[2]
            : root.TryGetProperty("directory", out var directoryElement)
                ? directoryElement.GetString()
                : null;

        if (string.IsNullOrWhiteSpace(saveDirectory))
            throw new ArgumentException("A save slot directory is required.");

        saveDirectory = Path.GetFullPath(saveDirectory);
        Directory.CreateDirectory(saveDirectory);

        var written = new List<string>();
        var skipped = new List<string>();
        var gameAssembly = AssemblyLocator.GetGameAssembly();

        EncodeGroup(root, "levels", saveDirectory, gameAssembly, written, skipped);
        EncodeGroup(root, "special", saveDirectory, gameAssembly, written, skipped);
        EncodeGroup(root, "other", saveDirectory, gameAssembly, written, skipped);

        var payload = new
        {
            directory = saveDirectory,
            written,
            skipped
        };

        Console.WriteLine(JsonSerializer.Serialize(payload, new JsonSerializerOptions
        {
            WriteIndented = true
        }));
    }

    private static void EncodeGroup(
        JsonElement root,
        string groupName,
        string saveDirectory,
        System.Reflection.Assembly gameAssembly,
        List<string> written,
        List<string> skipped
    )
    {
        if (!root.TryGetProperty(groupName, out var group) ||
            group.ValueKind != JsonValueKind.Object)
        {
            return;
        }

        foreach (var entry in group.EnumerateObject())
        {
            var fileName = entry.Name;
            var targetType = TryGetSaveType(gameAssembly, fileName);
            if (targetType is null)
            {
                skipped.Add(fileName);
                continue;
            }

            var outputPath = ResolveSafeSavePath(saveDirectory, fileName);
            EncodeFile(entry.Value, targetType, outputPath);
            written.Add(fileName);
        }
    }

    private static Type? TryGetSaveType(System.Reflection.Assembly gameAssembly, string fileName)
    {
        var typeName = fileName.ToLowerInvariant() switch
        {
            "generalprogress.bepis" => "GameProgressMoneyAndGear",
            "cybergrindhighscore.bepis" => "CyberRankData",
            _ when LevelFilePattern.IsMatch(fileName) => "RankData",
            _ when DifficultyFilePattern.IsMatch(fileName) => "GameProgressData",
            _ => null
        };

        if (typeName is null)
            return null;

        return gameAssembly.GetType(typeName)
            ?? throw new InvalidOperationException($"{typeName} type not found in Assembly-CSharp.dll");
    }

    private static string ResolveSafeSavePath(string saveDirectory, string fileName)
    {
        if (Path.GetFileName(fileName) != fileName)
            throw new InvalidOperationException($"Invalid save file name: {fileName}");

        if (!fileName.EndsWith(".bepis", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException($"Invalid save file extension: {fileName}");

        return Path.Combine(saveDirectory, fileName);
    }

    private static void EncodeFile(JsonElement jsonValue, Type targetType, string outputPath)
    {
#pragma warning disable SYSLIB0050
        var data = FormatterServices.GetUninitializedObject(targetType);
#pragma warning restore SYSLIB0050

        var options = new JsonSerializerOptions { IncludeFields = true };
        foreach (var field in targetType.GetFields())
        {
            if (!jsonValue.TryGetProperty(field.Name, out var fieldValue))
                continue;

            var value = JsonSerializer.Deserialize(
                fieldValue.GetRawText(),
                field.FieldType,
                options
            );

            field.SetValue(data, value);
        }

        var tempPath = $"{outputPath}.tmp";

#pragma warning disable SYSLIB0011
        var formatter = new BinaryFormatter();
#pragma warning restore SYSLIB0011

        using (var fs = File.Create(tempPath))
        {
            formatter.Serialize(fs, data);
        }

        File.Move(tempPath, outputPath, true);
    }
}
