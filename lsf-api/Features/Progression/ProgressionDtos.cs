namespace LsfApi.Features.Progression;

public record LessonProgressDto(int Stars, bool IsUnlocked);

public record ModuleProgressDto(int StarsEarned, int StarsMax, bool BossUnlocked);

public record ModuleProgression(ModuleProgressDto Module, IReadOnlyDictionary<Guid, LessonProgressDto> Lessons);
