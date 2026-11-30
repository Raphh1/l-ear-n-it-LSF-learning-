using System.ComponentModel.DataAnnotations;
using LsfApi.Features.Lessons;

namespace LsfApi.Features.Boss;

public record BossDto(int ModuleId, string ModuleTitle, bool IsUnlocked, bool AlreadyWon, IEnumerable<SignInLessonDto> Signs);

public record BossCompleteRequest([Range(0, 10000)] int CorrectCount, [Range(0, 10000)] int WrongCount);

public record BossResultDto(bool Won, bool FirstVictory, int XpEarned, int? NewXpTotal);
