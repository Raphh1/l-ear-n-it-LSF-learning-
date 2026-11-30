using System.Text.Json;
using LsfApi.Domain;

namespace LsfApi.Data.Curriculum;

public record LessonTarget(CurriculumModule Module, string LessonTitle, int SourceIndex)
{
    // Les leçons d'un même ancien module restent groupées, dans leur ordre d'origine. Celles du
    // module lui-même (SourceIndex -1) passent avant les arrivées : c'est déjà le cas en base migrée,
    // où elles ne sont pas renumérotées, et une base neuve doit aboutir au même ordre.
    public int SortKey(int originalSortOrder) => (SourceIndex + 1) * 1000 + originalSortOrder;
}

public sealed class CurriculumMap
{
    private readonly CurriculumFile _file;
    private readonly Dictionary<string, CurriculumModule> _byKey;
    private readonly Dictionary<string, CurriculumModule> _byTitle;
    private readonly Dictionary<string, int> _sourceIndex;

    public CurriculumMap(CurriculumFile file)
    {
        _file = file;
        _byKey = file.Modules.ToDictionary(m => m.Key);
        _byTitle = file.Modules.ToDictionary(m => m.Title);
        _sourceIndex = new Dictionary<string, int>();
        for (var i = 0; i < file.Sources.Count; i++)
            _sourceIndex.TryAdd(file.Sources[i].Module, i);
    }

    public static CurriculumMap Load(string path)
    {
        var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        var file = JsonSerializer.Deserialize<CurriculumFile>(File.ReadAllText(path), options)
            ?? throw new InvalidOperationException("Fichier de découpage vide.");
        return new CurriculumMap(file);
    }

    public IReadOnlyList<CurriculumTheme> Themes => _file.Themes;

    public IReadOnlyList<CurriculumModule> Modules => _file.Modules;

    public IReadOnlyList<CurriculumDuplicate> Duplicates => _file.Duplicates;

    public CurriculumModule ModuleByKey(string key) => _byKey[key];

    public int SortOrderOf(CurriculumModule m) => (_file.Modules.IndexOf(m) + 1) * 10;

    public bool IsTargetTitle(string moduleTitle) => _byTitle.ContainsKey(moduleTitle);

    public bool IsRetiredTitle(string moduleTitle) =>
        _sourceIndex.ContainsKey(moduleTitle) && !_byTitle.ContainsKey(moduleTitle);

    public LessonTarget? Resolve(string moduleTitle, string lessonTitle, string? lessonType)
    {
        // Les sources d'abord : 33 anciens titres sont aussi des titres cibles.
        if (_sourceIndex.TryGetValue(moduleTitle, out var index))
        {
            var source = _file.Sources[index];
            var key = source.To ?? source.Lessons?
                .FirstOrDefault(l => l.Title == lessonTitle && LessonKind.Same(l.Type, lessonType))?.To;
            if (key is null) return null;

            var renamed = _file.Renames.FirstOrDefault(r =>
                r.Module == moduleTitle && r.Lesson == lessonTitle && LessonKind.Same(r.Type, lessonType));
            var module = _byKey[key];
            return new LessonTarget(module, renamed?.Title ?? lessonTitle, module.Title == moduleTitle ? -1 : index);
        }

        return _byTitle.TryGetValue(moduleTitle, out var target)
            ? new LessonTarget(target, lessonTitle, -1)
            : null;
    }
}
