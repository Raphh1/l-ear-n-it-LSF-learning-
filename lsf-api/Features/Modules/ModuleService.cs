using LsfApi.Common;
using LsfApi.Data;
using LsfApi.Domain;
using LsfApi.Features.Progression;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Features.Modules;

public class ModuleService(AppDbContext db, ProgressionService progression)
{
    public async Task<IEnumerable<ModuleDto>> GetAllAsync(Guid? userId)
    {
        var modules = await db.Modules
            .Where(m => m.IsPublished)
            .OrderBy(m => m.SortOrder)
            .Select(m => new ModuleDto(
                m.Id,
                m.Title,
                m.Description,
                m.Level,
                m.SortOrder,
                m.Lessons.Count(l => l.IsPublished),
                m.Lessons.Any(l => l.IsPublished && l.LessonType == LessonKind.Phrases),
                m.Lessons.Any(l => l.IsPublished && l.LessonType != LessonKind.Phrases),
                m.Theme,
                null
            ))
            .ToListAsync();

        if (userId is not Guid uid) return modules;

        var progress = await progression.ComputeAsync(uid);
        return modules.Select(m => m with { Progress = progress.GetValueOrDefault(m.Id)?.Module }).ToList();
    }

    public async Task<Result<ModuleDetailDto>> GetByIdAsync(int id, Guid? userId)
    {
        var module = await db.Modules
            .Where(m => m.IsPublished && m.Id == id)
            .Select(m => new ModuleDetailDto(
                m.Id,
                m.Title,
                m.Description,
                m.Level,
                m.SortOrder,
                m.Theme,
                m.Lessons
                    .Where(l => l.IsPublished)
                    .OrderBy(l => l.SortOrder)
                    .Select(l => new LessonSummaryDto(
                        l.Id,
                        l.Title,
                        l.Description,
                        l.SortOrder,
                        l.XpReward,
                        l.LessonSigns.Count,
                        l.LessonType,
                        l.LessonPhrases.Count,
                        null
                    )),
                null
            ))
            .FirstOrDefaultAsync();

        if (module is null) return Result<ModuleDetailDto>.Fail(Error.NotFound);
        if (userId is not Guid uid) return Result<ModuleDetailDto>.Ok(module);

        var progress = (await progression.ComputeAsync(uid, id))[id];
        return Result<ModuleDetailDto>.Ok(module with
        {
            Progress = progress.Module,
            Lessons = module.Lessons.Select(l => l with { Progress = progress.Lessons.GetValueOrDefault(l.Id) }).ToList(),
        });
    }
}
