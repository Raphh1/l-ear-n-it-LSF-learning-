using LsfApi.Features.Progression;

namespace LsfApi.Features.Modules;

public record ModuleDto(
    int Id,
    string Title,
    string? Description,
    short Level,
    int SortOrder,
    int LessonCount,
    bool HasPhraseLessons,
    bool HasSignLessons,
    string Theme,
    ModuleProgressDto? Progress
);

public record LessonSummaryDto(
    Guid Id,
    string Title,
    string? Description,
    int SortOrder,
    int XpReward,
    int SignCount,
    string LessonType,
    int PhraseCount,
    LessonProgressDto? Progress
);

public record ModuleDetailDto(
    int Id,
    string Title,
    string? Description,
    short Level,
    int SortOrder,
    string Theme,
    IEnumerable<LessonSummaryDto> Lessons,
    ModuleProgressDto? Progress
);
