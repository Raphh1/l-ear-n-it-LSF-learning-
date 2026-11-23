namespace LsfApi.Data.Curriculum;

public record CurriculumFile(
    List<CurriculumTheme> Themes,
    List<CurriculumModule> Modules,
    List<CurriculumSource> Sources,
    List<CurriculumRename> Renames,
    List<CurriculumDuplicate> Duplicates);

public record CurriculumTheme(string Slug, string Label);

public record CurriculumModule(
    string Key,
    string Title,
    string Description,
    string Theme,
    short Level,
    bool SizeException = false,
    string? Note = null);

public record CurriculumSource(string Module, string? To, List<CurriculumLessonTarget>? Lessons);

public record CurriculumLessonTarget(string Title, string Type, string To);

public record CurriculumRename(string Module, string Lesson, string Type, string Title);

public record CurriculumDuplicate(string Module, string Lesson, string Type, string Keep);
