using LsfApi.Common;
using LsfApi.Data;
using LsfApi.Domain;
using LsfApi.Features.Lessons;
using LsfApi.Features.Progress;
using LsfApi.Features.Progression;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Features.Boss;

public class BossService(AppDbContext db, ProgressionService progression, ProgressService progress)
{
    public const int XpBonus = 50;
    public const int MaxErrors = 3;
    public const int MaxSigns = 20;

    public async Task<Result<BossDto>> GetAsync(Guid userId, int moduleId)
    {
        var module = await db.Modules
            .Where(m => m.IsPublished && m.Id == moduleId)
            .Select(m => new { m.Id, m.Title })
            .FirstOrDefaultAsync();
        if (module is null) return Result<BossDto>.Fail(Error.NotFound);

        var state = (await progression.ComputeAsync(userId, moduleId))[moduleId].Module;
        var signs = await GetSignsAsync(moduleId);

        return Result<BossDto>.Ok(new BossDto(module.Id, module.Title, state.BossUnlocked, state.BossWon, signs));
    }

    // Le client déclare le résultat : on ne crédite qu'une victoire cohérente sur un boss ouvert
    public async Task<Result<BossResultDto>> CompleteAsync(Guid userId, int moduleId, int correctCount, int wrongCount)
    {
        var state = (await progression.ComputeAsync(userId, moduleId)).GetValueOrDefault(moduleId);
        if (state is null) return Result<BossResultDto>.Fail(Error.NotFound);
        if (!state.Module.BossUnlocked) return Result<BossResultDto>.Fail(Error.Forbidden);

        var signCount = (await GetSignsAsync(moduleId)).Count;
        var won = signCount > 0 && correctCount == signCount && wrongCount < MaxErrors;
        if (!won) return Result<BossResultDto>.Ok(new BossResultDto(false, false, 0, null));

        if (await db.UserBossVictories.AnyAsync(v => v.UserId == userId && v.ModuleId == moduleId))
            return Result<BossResultDto>.Ok(new BossResultDto(true, false, 0, null));

        db.UserBossVictories.Add(new UserBossVictory { UserId = userId, ModuleId = moduleId, WonAt = DateTime.UtcNow });
        await db.SaveChangesAsync();

        // AwardXpAsync attribue aussi les badges, dont « Tombeur de boss »
        var award = await progress.AwardXpAsync(userId, XpBonus);
        return Result<BossResultDto>.Ok(new BossResultDto(true, true, XpBonus, award?.NewXpTotal));
    }

    // Signes des leçons de signes et des phrases des leçons de phrases, sans doublon, limités à MaxSigns par ordre d'Id (liste stable : CompleteAsync compte sur la même)
    private async Task<List<SignInLessonDto>> GetSignsAsync(int moduleId)
    {
        var lessons = db.Lessons.Where(l => l.ModuleId == moduleId && l.IsPublished);

        var fromLessons = lessons.SelectMany(l => l.LessonSigns.Select(ls => ls.Sign!));
        var fromPhrases = lessons.SelectMany(l => l.LessonPhrases.SelectMany(lp => lp.Phrase.PhraseSigns.Select(ps => ps.Sign)));

        var signs = await fromLessons.Concat(fromPhrases)
            .Select(s => new SignInLessonDto(s.Id, s.Word, s.Slug, s.ThumbnailUrl, s.VideoUrl, s.GifUrl, s.Difficulty))
            .ToListAsync();

        return signs.DistinctBy(s => s.Id).OrderBy(s => s.Id).Take(MaxSigns).ToList();
    }
}
