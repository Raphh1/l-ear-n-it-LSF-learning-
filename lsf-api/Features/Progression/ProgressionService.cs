using LsfApi.Data;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Features.Progression;

public class ProgressionService(AppDbContext db)
{
    public async Task<IReadOnlyDictionary<int, ModuleProgression>> ComputeAsync(Guid userId, int? moduleId = null)
    {
        var modules = await db.Modules
            .Where(m => m.IsPublished && (moduleId == null || m.Id == moduleId))
            .Select(m => new
            {
                m.Id,
                Lessons = m.Lessons.Where(l => l.IsPublished).OrderBy(l => l.SortOrder).Select(l => l.Id).ToList(),
            })
            .ToListAsync();

        var lessonIds = modules.SelectMany(m => m.Lessons).ToList();

        var percentsByLesson = (await db.GameScores
                .Where(gs => gs.UserId == userId && lessonIds.Contains(gs.LessonId))
                .Select(gs => new { gs.LessonId, gs.GameType, gs.Score, gs.CorrectCount, gs.WrongCount })
                .ToListAsync())
            .ToLookup(gs => gs.LessonId, gs => StarRules.AccuracyPercent(gs.GameType, gs.Score, gs.CorrectCount, gs.WrongCount));

        var completed = (await db.UserLessonCompletions
                .Where(c => c.UserId == userId && lessonIds.Contains(c.LessonId))
                .Select(c => c.LessonId)
                .ToListAsync())
            .ToHashSet();

        var bossesWon = (await db.UserBossVictories
                .Where(v => v.UserId == userId)
                .Select(v => v.ModuleId)
                .ToListAsync())
            .ToHashSet();

        return modules.ToDictionary(m => m.Id, m =>
        {
            var stars = m.Lessons.Select(id => StarRules.BestStars(percentsByLesson[id], completed.Contains(id))).ToList();
            var unlocked = UnlockRules.Unlocked(stars);

            var lessons = m.Lessons
                .Select((id, i) => (id, progress: new LessonProgressDto(stars[i], unlocked[i])))
                .ToDictionary(x => x.id, x => x.progress);

            var module = new ModuleProgressDto(stars.Sum(), 3 * m.Lessons.Count, UnlockRules.BossUnlocked(stars), bossesWon.Contains(m.Id));
            return new ModuleProgression(module, lessons);
        });
    }
}
