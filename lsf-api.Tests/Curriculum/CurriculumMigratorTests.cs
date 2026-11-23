using LsfApi.Data;
using LsfApi.Data.Curriculum;
using LsfApi.Domain;
using LsfApi.Tests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Tests.Curriculum;

public class CurriculumMigratorTests
{
    private static readonly DateTime T0 = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    private readonly string _dbName = Guid.NewGuid().ToString();
    private readonly AppDbContext _db;

    public CurriculumMigratorTests() => _db = DbHelper.CreateDb(_dbName);

    private Task<CurriculumReport> Apply(AppDbContext? db = null) =>
        new CurriculumMigrator(db ?? _db, TestCurriculum.Map).ApplyAsync();

    private Module AddModule(string title)
    {
        var m = new Module { Title = title, IsPublished = true };
        _db.Modules.Add(m);
        _db.SaveChanges();
        return m;
    }

    private Lesson AddLesson(Module m, string title, int sortOrder, string type = "signs", bool published = true)
    {
        var l = new Lesson
        {
            Id = Guid.NewGuid(), ModuleId = m.Id, Title = title, SortOrder = sortOrder,
            LessonType = type, IsPublished = published,
        };
        _db.Lessons.Add(l);
        _db.SaveChanges();
        return l;
    }

    private void AddVictory(Guid userId, Module m, DateTime wonAt)
    {
        _db.UserBossVictories.Add(new UserBossVictory { UserId = userId, ModuleId = m.Id, WonAt = wonAt });
        _db.SaveChanges();
    }

    private void AddCompletion(Guid userId, Lesson l, int xp, DateTime at)
    {
        _db.UserLessonCompletions.Add(new UserLessonCompletion { UserId = userId, LessonId = l.Id, XpEarned = xp, CompletedAt = at });
        _db.SaveChanges();
    }

    private Module ModuleTitled(string title) => _db.Modules.Single(m => m.Title == title);

    private Lesson LessonById(Guid id) => _db.Lessons.Single(l => l.Id == id);

    [Fact]
    public async Task Apply_CreatesTargetModulesWithTheme()
    {
        var report = await Apply();

        Assert.Equal(4, report.ModulesCreated);
        var beta = ModuleTitled("Beta");
        Assert.Equal("t1", beta.Theme);
        Assert.Equal(2, beta.Level);
        Assert.Equal("Second module", beta.Description);
        Assert.Equal(20, beta.SortOrder);
        Assert.True(beta.IsPublished);
        Assert.Equal("t2", ModuleTitled("Delta").Theme);
    }

    [Fact]
    public async Task Apply_MovesLessonsAndKeepsTheirIds()
    {
        var old = AddModule("Old One");
        var hello = AddLesson(old, "Hello old", 1);
        var other = AddLesson(old, "Other", 2);

        var report = await Apply();

        var alpha = ModuleTitled("Alpha");
        Assert.Equal(alpha.Id, LessonById(hello.Id).ModuleId);
        Assert.Equal("Hello", LessonById(hello.Id).Title);
        Assert.Equal(alpha.Id, LessonById(other.Id).ModuleId);
        Assert.Equal(2, report.LessonsMoved);
    }

    [Fact]
    public async Task Apply_OrdersSignLessonsBeforePhraseLessons()
    {
        var old = AddModule("Old Split");
        var phrases = AddLesson(old, "Split P", 1, "phrases");
        var signs = AddLesson(old, "Split B", 2);

        await Apply();

        Assert.Equal(1, LessonById(signs.Id).SortOrder);
        Assert.Equal(2, LessonById(phrases.Id).SortOrder);
    }

    [Fact]
    public async Task Apply_SplitsLessonsOfOneOldModule()
    {
        var old = AddModule("Old Split");
        var a = AddLesson(old, "Split A", 1);
        var b = AddLesson(old, "Split B", 2);
        var p = AddLesson(old, "Split P", 3, "phrases");

        await Apply();

        Assert.Equal(ModuleTitled("Beta").Id, LessonById(a.Id).ModuleId);
        Assert.Equal(ModuleTitled("Gamma").Id, LessonById(b.Id).ModuleId);
        Assert.Equal(ModuleTitled("Gamma").Id, LessonById(p.Id).ModuleId);
    }

    [Fact]
    public async Task Apply_DeletesEmptiedOldModules()
    {
        var oldOne = AddModule("Old One");
        AddLesson(oldOne, "Hello old", 1);
        var oldSplit = AddModule("Old Split");
        AddLesson(oldSplit, "Split A", 1);
        var unknown = AddLesson(oldSplit, "Not in the file", 2);

        var report = await Apply();

        Assert.False(_db.Modules.Any(m => m.Id == oldOne.Id));
        Assert.Equal(oldSplit.Id, LessonById(unknown.Id).ModuleId);
        Assert.True(_db.Modules.Any(m => m.Id == oldSplit.Id));
        Assert.Equal(1, report.ModulesDeleted);
    }

    [Fact]
    public async Task Apply_ReusesModuleWhoseTitleIsKept()
    {
        var beta = AddModule("Beta");
        var own = AddLesson(beta, "Beta 1", 1);
        var old = AddModule("Old Split");
        var a = AddLesson(old, "Split A", 1);

        var report = await Apply();

        Assert.Equal(3, report.ModulesCreated);
        var kept = Assert.Single(_db.Modules.Where(m => m.Title == "Beta"));
        Assert.Equal(beta.Id, kept.Id);
        Assert.Equal("t1", kept.Theme);
        Assert.Equal(20, kept.SortOrder);
        Assert.Equal(beta.Id, LessonById(a.Id).ModuleId);
        // Groupées par ancien module, dans l'ordre des sources : "Old Split" (1) avant "Beta" (2).
        Assert.Equal(1, LessonById(a.Id).SortOrder);
        Assert.Equal(2, LessonById(own.Id).SortOrder);
        Assert.Equal(1, report.LessonsMoved);
    }

    [Fact]
    public async Task Apply_MergesRowsSharingAnOldTitle()
    {
        var user = Guid.NewGuid();
        var betaFirst = AddModule("Beta");
        var betaSecond = AddModule("Beta");
        AddLesson(betaFirst, "Beta 1", 1);
        var fromSecond = AddLesson(betaSecond, "Beta 2", 1);
        var oldOneN1 = AddModule("Old One");
        var oldOneN2 = AddModule("Old One");
        AddLesson(oldOneN1, "One N1", 1);
        AddLesson(oldOneN2, "One N2", 1);
        AddVictory(user, oldOneN1, T0.AddDays(2));
        AddVictory(user, oldOneN2, T0.AddDays(1));

        var report = await Apply();

        Assert.Equal(betaFirst.Id, LessonById(fromSecond.Id).ModuleId);
        Assert.Equal(betaFirst.Id, Assert.Single(_db.Modules.Where(m => m.Title == "Beta")).Id);
        Assert.Empty(_db.Modules.Where(m => m.Title == "Old One"));
        var alpha = ModuleTitled("Alpha");
        Assert.Equal(2, _db.Lessons.Count(l => l.ModuleId == alpha.Id));
        var victory = Assert.Single(_db.UserBossVictories);
        Assert.Equal(alpha.Id, victory.ModuleId);
        Assert.Equal(T0.AddDays(1), victory.WonAt);
        Assert.Equal(3, report.ModulesDeleted);
    }

    [Fact]
    public async Task Apply_Duplicate_UnpublishesSmallerLesson()
    {
        var old = AddModule("Old One");
        var dup = AddLesson(old, "Hello dup", 1);
        var keep = AddLesson(old, "Hello old", 2);

        var report = await Apply();

        Assert.False(LessonById(dup.Id).IsPublished);
        Assert.True(LessonById(keep.Id).IsPublished);
        Assert.Equal(1, LessonById(keep.Id).SortOrder);
        Assert.Equal(1, report.LessonsUnpublished);
    }

    [Fact]
    public async Task Apply_Duplicate_MergesProgressOnKeptLesson()
    {
        var old = AddModule("Old One");
        var dup = AddLesson(old, "Hello dup", 1);
        var keep = AddLesson(old, "Hello old", 2);
        var merged = Guid.NewGuid();
        var moved = Guid.NewGuid();
        var tie = Guid.NewGuid();
        AddCompletion(merged, dup, 10, T0);
        AddCompletion(merged, keep, 30, T0.AddDays(1));
        AddCompletion(moved, dup, 20, T0);
        AddCompletion(tie, dup, 30, T0);
        AddCompletion(tie, keep, 30, T0.AddDays(1));
        foreach (var score in new[] { 5, 7 })
            _db.GameScores.Add(new GameScore { Id = Guid.NewGuid(), UserId = merged, LessonId = dup.Id, GameType = "quiz", Score = score });
        _db.Quizzes.Add(new Quiz { Id = Guid.NewGuid(), Title = "Q", LessonId = dup.Id });
        _db.SaveChanges();

        var report = await Apply();

        Assert.Empty(_db.UserLessonCompletions.Where(c => c.LessonId == dup.Id));
        var onKeep = _db.UserLessonCompletions.Where(c => c.LessonId == keep.Id).ToDictionary(c => c.UserId);
        Assert.Equal(3, onKeep.Count);
        Assert.Equal(30, onKeep[merged].XpEarned);
        Assert.Equal(20, onKeep[moved].XpEarned);
        Assert.Equal(T0, onKeep[tie].CompletedAt);
        Assert.Equal(2, _db.GameScores.Count(s => s.LessonId == keep.Id));
        Assert.Equal(keep.Id, _db.Quizzes.Single().LessonId);
        Assert.Equal(2, report.CompletionsMerged);
        Assert.Equal(4, report.ProgressRowsMoved);
    }

    [Fact]
    public async Task Apply_MovesBossVictoryToMainTarget()
    {
        var user = Guid.NewGuid();
        var old = AddModule("Old Split");
        AddLesson(old, "Split A", 1);
        AddLesson(old, "Split B", 2);
        AddLesson(old, "Split P", 3, "phrases");
        AddVictory(user, old, T0);

        var report = await Apply();

        var victory = Assert.Single(_db.UserBossVictories);
        Assert.Equal(ModuleTitled("Gamma").Id, victory.ModuleId);
        Assert.Equal(T0, victory.WonAt);
        Assert.Equal(1, report.BossVictoriesMoved);
    }

    [Fact]
    public async Task Apply_BossVictoryTie_GoesToFirstModuleInCurriculumOrder()
    {
        var user = Guid.NewGuid();
        var old = AddModule("Old Split");
        AddLesson(old, "Split B", 1);
        AddLesson(old, "Split A", 2);
        AddVictory(user, old, T0);

        await Apply();

        Assert.Equal(ModuleTitled("Beta").Id, Assert.Single(_db.UserBossVictories).ModuleId);
    }

    [Fact]
    public async Task Apply_BossVictoriesOnTwoMergedModules_KeepsOneRow()
    {
        var user = Guid.NewGuid();
        var other = Guid.NewGuid();
        var beta = AddModule("Beta");
        AddLesson(beta, "Beta 1", 1);
        var old = AddModule("Old Split");
        AddLesson(old, "Split A", 1);
        AddVictory(user, beta, T0.AddDays(3));
        AddVictory(user, old, T0.AddDays(1));
        AddVictory(other, old, T0);

        var report = await Apply();

        var victories = _db.UserBossVictories.ToList();
        Assert.Equal(2, victories.Count);
        Assert.All(victories, v => Assert.Equal(beta.Id, v.ModuleId));
        Assert.Equal(T0.AddDays(1), victories.Single(v => v.UserId == user).WonAt);
        Assert.Equal(2, report.BossVictoriesMoved);
    }

    [Fact]
    public async Task Apply_Twice_SecondRunChangesNothing()
    {
        var user = Guid.NewGuid();
        var beta = AddModule("Beta");
        AddLesson(beta, "Beta phrases", 1, "phrases");
        AddLesson(beta, "Beta 1", 2);
        AddLesson(beta, "Beta 2", 3);
        AddLesson(beta, "Beta draft", 4, published: false);
        var oldOne = AddModule("Old One");
        var dup = AddLesson(oldOne, "Hello dup", 1);
        AddLesson(oldOne, "Hello old", 2);
        AddLesson(oldOne, "Other", 3);
        var oldSplit = AddModule("Old Split");
        AddLesson(oldSplit, "Split A", 1);
        AddLesson(oldSplit, "Split B", 2);
        AddLesson(oldSplit, "Split P", 3, "phrases");
        AddLesson(oldSplit, "Not in the file", 4);
        AddVictory(user, oldOne, T0);
        AddVictory(user, beta, T0.AddDays(1));
        AddCompletion(user, dup, 10, T0);

        var first = await Apply();
        Assert.False(first.IsEmpty);
        var before = Snapshot(DbHelper.CreateDb(_dbName));

        var second = await Apply(DbHelper.CreateDb(_dbName));

        Assert.True(second.IsEmpty, second.ToString());
        Assert.Equal(before, Snapshot(DbHelper.CreateDb(_dbName)));
    }

    private static string Snapshot(AppDbContext db) => string.Join("\n",
        db.Modules.OrderBy(m => m.Id).AsEnumerable()
            .Select(m => $"M {m.Id} {m.Title} {m.Theme} {m.Level} {m.SortOrder} {m.IsPublished}")
        .Concat(db.Lessons.OrderBy(l => l.Id).AsEnumerable()
            .Select(l => $"L {l.Id} {l.ModuleId} {l.Title} {l.SortOrder} {l.IsPublished}"))
        .Concat(db.UserBossVictories.OrderBy(v => v.ModuleId).AsEnumerable()
            .Select(v => $"V {v.UserId} {v.ModuleId} {v.WonAt:O}"))
        .Concat(db.UserLessonCompletions.OrderBy(c => c.LessonId).AsEnumerable()
            .Select(c => $"C {c.UserId} {c.LessonId} {c.XpEarned}")));
}
