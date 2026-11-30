using LsfApi.Domain;
using LsfApi.Features.Modules;
using LsfApi.Features.Progression;
using LsfApi.Tests.Helpers;

namespace LsfApi.Tests.Modules;

public class ModuleServiceTests
{
    private static (ModuleService svc, ProgressionSeed seed) Setup()
    {
        var seed = new ProgressionSeed();
        seed.Completed(seed.A);
        return (new ModuleService(seed.Db, new ProgressionService(seed.Db)), seed);
    }

    [Fact]
    public async Task GetAll_Visitor_ProgressIsNull()
    {
        var (svc, _) = Setup();

        var modules = (await svc.GetAllAsync(null)).ToList();

        Assert.All(modules, m => Assert.Null(m.Progress));
        Assert.Equal(3, modules.Single(m => m.Id == 1).LessonCount);
    }

    [Fact]
    public async Task GetAll_User_HasModuleProgress()
    {
        var (svc, seed) = Setup();

        var modules = await svc.GetAllAsync(seed.UserId);

        Assert.Equal(new ModuleProgressDto(1, 9, false, false), modules.Single(m => m.Id == 1).Progress);
    }

    [Fact]
    public async Task GetById_User_LessonsHaveStarsAndLocks()
    {
        var (svc, seed) = Setup();

        var module = (await svc.GetByIdAsync(1, seed.UserId)).Value!;
        var lessons = module.Lessons.ToDictionary(l => l.Id);

        Assert.Equal(new LessonProgressDto(1, true), lessons[seed.A].Progress);
        Assert.Equal(new LessonProgressDto(0, true), lessons[seed.B].Progress);
        Assert.Equal(new LessonProgressDto(0, false), lessons[seed.C].Progress);
        Assert.Equal(new ModuleProgressDto(1, 9, false, false), module.Progress);
    }

    [Fact]
    public async Task GetAll_ReturnsThemeAndLessonKinds()
    {
        var (svc, seed) = Setup();
        seed.Db.Modules.Add(new Module { Id = 3, Title = "Mixte", Theme = "nature", SortOrder = 3, IsPublished = true });
        seed.Db.Lessons.Add(new Lesson { Id = Guid.NewGuid(), ModuleId = 3, Title = "S", SortOrder = 1, IsPublished = true, LessonType = "signs" });
        seed.Db.Lessons.Add(new Lesson { Id = Guid.NewGuid(), ModuleId = 3, Title = "P", SortOrder = 2, IsPublished = true, LessonType = "phrases" });
        seed.Db.SaveChanges();

        var module = (await svc.GetAllAsync(null)).Single(m => m.Id == 3);

        Assert.Equal("nature", module.Theme);
        Assert.True(module.HasSignLessons);
        Assert.True(module.HasPhraseLessons);
    }

    [Fact]
    public async Task GetById_ReturnsTheme()
    {
        var (svc, seed) = Setup();
        seed.Db.Modules.Find(1)!.Theme = "alphabet";
        seed.Db.SaveChanges();

        var module = (await svc.GetByIdAsync(1, null)).Value!;

        Assert.Equal("alphabet", module.Theme);
    }

    [Fact]
    public async Task GetById_Visitor_LessonsProgressIsNull()
    {
        var (svc, _) = Setup();

        var module = (await svc.GetByIdAsync(1, null)).Value!;

        Assert.Null(module.Progress);
        Assert.All(module.Lessons, l => Assert.Null(l.Progress));
    }
}
