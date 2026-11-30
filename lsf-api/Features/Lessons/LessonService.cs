using LsfApi.Common;
using LsfApi.Data;
using LsfApi.Features.Progression;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Features.Lessons;

public class LessonService(AppDbContext db, ProgressionService progression)
{
    public async Task<Result<LessonDetailDto>> GetByIdAsync(Guid id, Guid? userId)
    {
        var lesson = await db.Lessons
            .Where(l => l.IsPublished && l.Id == id)
            .Select(l => new LessonDetailDto(
                l.Id,
                l.ModuleId,
                l.Title,
                l.Description,
                l.SortOrder,
                l.XpReward,
                l.LessonType,
                l.LessonSigns
                    .OrderBy(ls => ls.SortOrder)
                    .Select(ls => new SignInLessonDto(
                        ls.Sign!.Id,
                        ls.Sign.Word,
                        ls.Sign.Slug,
                        ls.Sign.ThumbnailUrl,
                        ls.Sign.VideoUrl,
                        ls.Sign.GifUrl,
                        ls.Sign.Difficulty
                    )),
                null
            ))
            .FirstOrDefaultAsync();

        if (lesson is null) return Result<LessonDetailDto>.Fail(Error.NotFound);
        if (userId is not Guid uid) return Result<LessonDetailDto>.Ok(lesson);

        var progress = (await progression.ComputeAsync(uid, lesson.ModuleId)).GetValueOrDefault(lesson.ModuleId);
        return Result<LessonDetailDto>.Ok(lesson with { Progress = progress?.Lessons.GetValueOrDefault(lesson.Id) });
    }
}
