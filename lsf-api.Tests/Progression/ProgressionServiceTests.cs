using LsfApi.Features.Progression;
using LsfApi.Tests.Helpers;

namespace LsfApi.Tests.Progression;

public class ProgressionServiceTests
{
    private static async Task<ModuleProgression> Module1(ProgressionSeed seed) =>
        (await new ProgressionService(seed.Db).ComputeAsync(seed.UserId))[1];

    [Fact]
    public async Task Compute_NewUser_FirstLessonOpenOnly()
    {
        var seed = new ProgressionSeed();

        var m = await Module1(seed);

        Assert.Equal(new LessonProgressDto(0, true), m.Lessons[seed.A]);
        Assert.Equal(new LessonProgressDto(0, false), m.Lessons[seed.B]);
        Assert.Equal(new LessonProgressDto(0, false), m.Lessons[seed.C]);
        Assert.Equal(new ModuleProgressDto(0, 9, false, false), m.Module);
    }

    [Fact]
    public async Task Compute_UsesBestScoreAcrossGames()
    {
        var seed = new ProgressionSeed();
        seed.Score(seed.A, "quiz", 60, 6, 4).Score(seed.A, "vitesse", 300, 10, 0);

        var m = await Module1(seed);

        Assert.Equal(3, m.Lessons[seed.A].Stars);
        Assert.True(m.Lessons[seed.B].IsUnlocked);
    }

    [Fact]
    public async Task Compute_CompletionGivesOneStar()
    {
        var seed = new ProgressionSeed();
        seed.Completed(seed.A);

        var m = await Module1(seed);

        Assert.Equal(1, m.Lessons[seed.A].Stars);
        Assert.True(m.Lessons[seed.B].IsUnlocked);
    }

    [Fact]
    public async Task Compute_OldScoresWithoutCounts()
    {
        var seed = new ProgressionSeed();
        seed.Score(seed.A, "quiz", 91).Score(seed.B, "vitesse", 22);

        var m = await Module1(seed);

        Assert.Equal(2, m.Lessons[seed.A].Stars);
        Assert.Equal(0, m.Lessons[seed.B].Stars);
    }

    [Fact]
    public async Task Compute_IgnoresOtherUsersScores()
    {
        var seed = new ProgressionSeed();
        seed.Score(seed.A, "quiz", 100, 10, 0, userId: seed.OtherUserId);

        var m = await Module1(seed);

        Assert.Equal(0, m.Lessons[seed.A].Stars);
    }

    [Fact]
    public async Task Compute_UnpublishedLessonIgnored()
    {
        var seed = new ProgressionSeed();
        seed.Score(seed.A, "quiz", 50, 1, 1);

        var m = await Module1(seed);

        Assert.False(m.Lessons.ContainsKey(seed.D));
        Assert.True(m.Lessons[seed.B].IsUnlocked);
    }

    [Fact]
    public async Task Compute_BossUnlockedWhenAllLessonsHaveStars()
    {
        var seed = new ProgressionSeed();
        seed.Completed(seed.A).Completed(seed.B).Completed(seed.C);

        var m = await Module1(seed);

        Assert.Equal(new ModuleProgressDto(3, 9, true, false), m.Module);
    }

    [Fact]
    public async Task Compute_EmptyModule()
    {
        var seed = new ProgressionSeed();

        var m = (await new ProgressionService(seed.Db).ComputeAsync(seed.UserId))[2];

        Assert.Equal(new ModuleProgressDto(0, 0, false, false), m.Module);
        Assert.Empty(m.Lessons);
    }

    [Fact]
    public async Task Compute_FilterByModule()
    {
        var seed = new ProgressionSeed();

        var result = await new ProgressionService(seed.Db).ComputeAsync(seed.UserId, 2);

        Assert.Equal([2], result.Keys);
    }

    [Fact]
    public async Task Compute_BossWon_WhenVictoryRecorded()
    {
        var seed = new ProgressionSeed();
        Assert.False((await Module1(seed)).Module.BossWon);

        seed.Db.UserBossVictories.Add(new LsfApi.Domain.UserBossVictory { UserId = seed.UserId, ModuleId = 1 });
        seed.Db.SaveChanges();

        Assert.True((await Module1(seed)).Module.BossWon);
    }
}
