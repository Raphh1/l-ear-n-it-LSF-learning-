using LsfApi.Common;
using LsfApi.Domain;
using LsfApi.Features.Badges;
using LsfApi.Features.Boss;
using LsfApi.Features.Progress;
using LsfApi.Features.Progression;
using LsfApi.Tests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Tests.Boss;

public class BossServiceTests
{
    // Module 1 de ProgressionSeed (leçons A, B, C publiées, D non publiée) avec des signes :
    // A : s1, s2 ; B : s2 (partagé), s3 ; C : leçon de phrases dont la phrase utilise s4 ; D : s5 (non publiée)
    private static (BossService svc, ProgressionSeed seed) Setup(bool unlocked = true)
    {
        var seed = new ProgressionSeed();
        var db = seed.Db;
        db.UserProgress.Add(new UserProgress { UserId = seed.UserId });
        db.Badges.Add(new Badge { Id = 1, Slug = "boss_premier", Title = "Tombeur de boss", Description = "", Icon = "" });

        var signs = Enumerable.Range(1, 5)
            .Select(i => new Sign { Id = Guid.NewGuid(), Word = $"s{i}", Slug = $"s{i}", IsPublished = true })
            .ToList();
        db.Signs.AddRange(signs);
        void Link(Guid lesson, int sign, int order) => db.LessonSigns.Add(new LessonSign { LessonId = lesson, SignId = signs[sign - 1].Id, SortOrder = order });
        Link(seed.A, 1, 1);
        Link(seed.A, 2, 2);
        Link(seed.B, 2, 1);
        Link(seed.B, 3, 2);
        Link(seed.D, 5, 1);

        var phrase = new Phrase { Id = Guid.NewGuid(), TextFr = "Phrase", TextLsf = "S4", IsPublished = true };
        db.Phrases.Add(phrase);
        db.PhraseSigns.Add(new PhraseSign { PhraseId = phrase.Id, SignId = signs[3].Id, Position = 0 });
        db.LessonPhrases.Add(new LessonPhrase { LessonId = seed.C, PhraseId = phrase.Id, SortOrder = 1 });
        db.SaveChanges();

        if (unlocked) seed.Completed(seed.A).Completed(seed.B).Completed(seed.C);

        var progress = new ProgressService(db, new BadgeService(db));
        return (new BossService(db, new ProgressionService(db), progress), seed);
    }

    [Fact]
    public async Task Get_ReturnsDistinctSignsOfModule()
    {
        var (svc, seed) = Setup();

        var boss = (await svc.GetAsync(seed.UserId, 1)).Value!;

        Assert.Equal(["s1", "s2", "s3", "s4"], boss.Signs.Select(s => s.Word).OrderBy(w => w));
        Assert.True(boss.IsUnlocked);
        Assert.False(boss.AlreadyWon);
        Assert.Equal("Alphabet", boss.ModuleTitle);
    }

    [Fact]
    public async Task Get_UnknownModule_NotFound()
    {
        var (svc, seed) = Setup();

        var result = await svc.GetAsync(seed.UserId, 99);

        Assert.Equal(Error.NotFound, result.Error);
    }

    [Fact]
    public async Task Get_EmptyModule_NoSigns()
    {
        var (svc, seed) = Setup();

        var boss = (await svc.GetAsync(seed.UserId, 2)).Value!;

        Assert.Empty(boss.Signs);
        Assert.False(boss.IsUnlocked);
    }

    [Fact]
    public async Task Complete_Locked_Forbidden()
    {
        var (svc, seed) = Setup(unlocked: false);

        var result = await svc.CompleteAsync(seed.UserId, 1, 4, 0);

        Assert.Equal(Error.Forbidden, result.Error);
        Assert.Empty(seed.Db.UserBossVictories);
        Assert.Equal(0, (await seed.Db.UserProgress.FindAsync(seed.UserId))!.XpTotal);
    }

    [Fact]
    public async Task Complete_FirstVictory_GivesBonusAndRecords()
    {
        var (svc, seed) = Setup();
        var before = (await seed.Db.UserProgress.FindAsync(seed.UserId))!.XpTotal;

        var result = (await svc.CompleteAsync(seed.UserId, 1, 4, 2)).Value!;

        Assert.Equal(new BossResultDto(true, true, BossService.XpBonus, before + BossService.XpBonus), result);
        Assert.Single(seed.Db.UserBossVictories);
        Assert.True(await seed.Db.UserBadges.AnyAsync(ub => ub.UserId == seed.UserId));
    }

    [Fact]
    public async Task Complete_SecondVictory_NoBonus()
    {
        var (svc, seed) = Setup();
        await svc.CompleteAsync(seed.UserId, 1, 4, 0);
        var afterFirst = (await seed.Db.UserProgress.FindAsync(seed.UserId))!.XpTotal;

        var result = (await svc.CompleteAsync(seed.UserId, 1, 4, 0)).Value!;

        Assert.Equal(new BossResultDto(true, false, 0, null), result);
        Assert.Single(seed.Db.UserBossVictories);
        Assert.Equal(afterFirst, (await seed.Db.UserProgress.FindAsync(seed.UserId))!.XpTotal);
    }

    [Fact]
    public async Task Complete_TooManyErrors_NotWon()
    {
        var (svc, seed) = Setup();

        var result = (await svc.CompleteAsync(seed.UserId, 1, 4, BossService.MaxErrors)).Value!;

        Assert.Equal(new BossResultDto(false, false, 0, null), result);
        Assert.Empty(seed.Db.UserBossVictories);
    }

    private static void AddSignsToLessonA(ProgressionSeed seed, int count)
    {
        for (var i = 0; i < count; i++)
        {
            var sign = new Sign { Id = Guid.NewGuid(), Word = $"extra{i}", Slug = $"extra{i}", IsPublished = true };
            seed.Db.Signs.Add(sign);
            seed.Db.LessonSigns.Add(new LessonSign { LessonId = seed.A, SignId = sign.Id, SortOrder = 10 + i });
        }
        seed.Db.SaveChanges();
    }

    [Fact]
    public async Task Get_ModuleWithFewSigns_ReturnsAll()
    {
        var (svc, seed) = Setup();

        var boss = (await svc.GetAsync(seed.UserId, 1)).Value!;

        Assert.Equal(4, boss.Signs.Count());
    }

    [Fact]
    public async Task Get_ModuleWith30Signs_Returns20_SameOnEveryCall()
    {
        var (svc, seed) = Setup();
        AddSignsToLessonA(seed, 26);

        var first = (await svc.GetAsync(seed.UserId, 1)).Value!.Signs.Select(s => s.Id).ToList();
        var second = (await svc.GetAsync(seed.UserId, 1)).Value!.Signs.Select(s => s.Id).ToList();

        Assert.Equal(BossService.MaxSigns, first.Count);
        Assert.Equal(first, second);
    }

    [Fact]
    public async Task Complete_ModuleWith30Signs_WinsWith20Correct()
    {
        var (svc, seed) = Setup();
        AddSignsToLessonA(seed, 26);

        var result = (await svc.CompleteAsync(seed.UserId, 1, BossService.MaxSigns, 0)).Value!;

        Assert.True(result.Won);
    }

    [Fact]
    public async Task Complete_WrongCount_NotWon()
    {
        var (svc, seed) = Setup();

        var result = (await svc.CompleteAsync(seed.UserId, 1, 3, 0)).Value!;

        Assert.False(result.Won);
        Assert.Empty(seed.Db.UserBossVictories);
    }
}
