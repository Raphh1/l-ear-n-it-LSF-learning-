using LsfApi.Features.Lessons;
using LsfApi.Features.Progression;
using LsfApi.Tests.Helpers;

namespace LsfApi.Tests.Lessons;

public class LessonServiceTests
{
    private static (LessonService svc, ProgressionSeed seed) Setup()
    {
        var seed = new ProgressionSeed();
        seed.Completed(seed.A);
        return (new LessonService(seed.Db, new ProgressionService(seed.Db)), seed);
    }

    [Fact]
    public async Task GetById_User_HasLessonProgress()
    {
        var (svc, seed) = Setup();

        var lesson = (await svc.GetByIdAsync(seed.C, seed.UserId)).Value!;

        Assert.Equal(new LessonProgressDto(0, false), lesson.Progress);
    }

    [Fact]
    public async Task GetById_Visitor_ProgressIsNull()
    {
        var (svc, seed) = Setup();

        var lesson = (await svc.GetByIdAsync(seed.A, null)).Value!;

        Assert.Null(lesson.Progress);
    }
}
