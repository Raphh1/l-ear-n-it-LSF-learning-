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
        Assert.Equal(1, report.LessonsRenamed);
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
    public async Task Apply_EmptyTypeLessonsOfSplitSource_AreMovedToTheirTargets()
    {
        var old = AddModule("Old Split");
        var a = AddLesson(old, "Split A", 1, "");
        var b = AddLesson(old, "Split B", 2, "");

        var report = await Apply();

        Assert.Equal(ModuleTitled("Beta").Id, LessonById(a.Id).ModuleId);
        Assert.Equal(ModuleTitled("Gamma").Id, LessonById(b.Id).ModuleId);
        Assert.False(_db.Modules.Any(m => m.Id == old.Id));
        Assert.Equal(2, report.LessonsMoved);
    }

    [Fact]
    public async Task Apply_OrdersEmptyTypeLessonsWithSignLessons_BeforePhrases()
    {
        var gamma = AddModule("Gamma");
        var phrases = AddLesson(gamma, "P", 1, "phrases");
        var legacy = AddLesson(gamma, "Legacy", 2, "");
        var signs = AddLesson(gamma, "Signs", 3);

        await Apply();

        Assert.Equal(1, LessonById(legacy.Id).SortOrder);
        Assert.Equal(2, LessonById(signs.Id).SortOrder);
        Assert.Equal(3, LessonById(phrases.Id).SortOrder);
    }

    [Fact]
    public async Task Apply_Duplicate_MatchesEmptyTypeLessons()
    {
        var old = AddModule("Old One");
        var dup = AddLesson(old, "Hello dup", 1, "");
        var keep = AddLesson(old, "Hello old", 2, "");

        var report = await Apply();

        Assert.Equal("Hello", LessonById(keep.Id).Title);
        Assert.True(LessonById(keep.Id).IsPublished);
        Assert.False(LessonById(dup.Id).IsPublished);
        Assert.Equal(1, report.LessonsUnpublished);
    }

    [Fact]
    public async Task Apply_SameTitledCopyWithEmptyType_IsMergedIntoSignLesson()
    {
        var first = AddModule("Old One");
        var second = AddModule("Old One");
        var kept = AddLesson(first, "Other", 1);
        var copy = AddLesson(second, "Other", 1, "");

        var report = await Apply();

        Assert.True(LessonById(kept.Id).IsPublished);
        Assert.False(LessonById(copy.Id).IsPublished);
        Assert.Equal(1, report.LessonsUnpublished);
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
        // Les leçons déjà en place gardent leur numéro, les arrivées passent après.
        Assert.Equal(1, LessonById(own.Id).SortOrder);
        Assert.Equal(2, LessonById(a.Id).SortOrder);
        Assert.Equal(1, report.LessonsMoved);
    }

    [Fact]
    public async Task Apply_KeptTitleOwnLessonsComeFirst_InMigratedAndFreshDatabases()
    {
        // Base migrée : les leçons sont dans leurs anciens modules.
        var beta = AddModule("Beta");
        AddLesson(beta, "Beta 1", 1);
        AddLesson(beta, "Beta 2", 2);
        var oldSplit = AddModule("Old Split");
        AddLesson(oldSplit, "Split A", 1);
        await Apply();

        // Base neuve : les leçons sont créées directement sous leur cible, avec SortKey.
        var fresh = DbHelper.CreateDb();
        var map = TestCurriculum.Map;
        await new CurriculumMigrator(fresh, map).ApplyAsync();
        foreach (var (module, title, order) in new[] { ("Old Split", "Split A", 1), ("Beta", "Beta 1", 1), ("Beta", "Beta 2", 2) })
        {
            var target = map.Resolve(module, title, "signs")!;
            fresh.Lessons.Add(new Lesson
            {
                Id = Guid.NewGuid(), ModuleId = fresh.Modules.Single(m => m.Title == target.Module.Title).Id,
                Title = target.LessonTitle, SortOrder = target.SortKey(order), LessonType = "signs", IsPublished = true,
            });
        }
        fresh.SaveChanges();
        await new CurriculumMigrator(fresh, map).ApplyAsync();

        string[] Order(AppDbContext db)
        {
            var id = db.Modules.Single(m => m.Title == "Beta").Id;
            return db.Lessons.Where(l => l.ModuleId == id).OrderBy(l => l.SortOrder).Select(l => l.Title).ToArray();
        }
        Assert.Equal(new[] { "Beta 1", "Beta 2", "Split A" }, Order(_db));
        Assert.Equal(Order(_db), Order(fresh));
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

    [Theory]
    [InlineData("signs")]
    [InlineData("")]
    public async Task Apply_Twice_SecondRunChangesNothing(string signType)
    {
        var user = Guid.NewGuid();
        var beta = AddModule("Beta");
        AddLesson(beta, "Beta phrases", 1, "phrases");
        AddLesson(beta, "Beta 1", 2, signType);
        AddLesson(beta, "Beta 2", 3, signType);
        AddLesson(beta, "Beta draft", 4, signType, published: false);
        var ownSame = AddLesson(beta, "Same", 5, signType);
        var oldOne = AddModule("Old One");
        var dup = AddLesson(oldOne, "Hello dup", 1, signType);
        AddLesson(oldOne, "Hello old", 2, signType);
        AddLesson(oldOne, "Other", 3, signType);
        var oldSplit = AddModule("Old Split");
        AddLesson(oldSplit, "Split A", 1, signType);
        AddLesson(oldSplit, "Split B", 2, signType);
        AddLesson(oldSplit, "Split P", 3, "phrases");
        AddLesson(oldSplit, "Not in the file", 4, signType);
        var incomingSame = AddLesson(oldSplit, "Same", 5, signType);
        AddVictory(user, oldOne, T0);
        AddVictory(user, beta, T0.AddDays(1));
        AddCompletion(user, dup, 10, T0);
        AddCompletion(user, ownSame, 20, T0);

        var first = await Apply();
        Assert.False(first.IsEmpty);
        var before = Snapshot(DbHelper.CreateDb(_dbName));

        var second = await Apply(DbHelper.CreateDb(_dbName));

        Assert.True(second.IsEmpty, second.ToString());
        Assert.Equal(before, Snapshot(DbHelper.CreateDb(_dbName)));
        var db = DbHelper.CreateDb(_dbName);
        Assert.Equal(("Same", true), db.Lessons.Where(l => l.Id == incomingSame.Id).Select(l => ValueTuple.Create(l.Title, l.IsPublished)).Single());
        Assert.Equal(("Beta · Same", false), db.Lessons.Where(l => l.Id == ownSame.Id).Select(l => ValueTuple.Create(l.Title, l.IsPublished)).Single());
        Assert.Equal(incomingSame.Id, db.UserLessonCompletions.Single(c => c.XpEarned == 20).LessonId);
    }

    [Fact]
    public async Task Apply_KeptTitleRename_IsNotReappliedToIncomingLesson()
    {
        // Ancien module créé avant le module au titre conservé : l'ordre des Id ne doit rien changer.
        var oldSplit = AddModule("Old Split");
        var incoming = AddLesson(oldSplit, "Same", 1);
        var beta = AddModule("Beta");
        var own = AddLesson(beta, "Same", 1);

        var first = await Apply();
        var second = await Apply(DbHelper.CreateDb(_dbName));

        var db = DbHelper.CreateDb(_dbName);
        var ownAfter = db.Lessons.Single(l => l.Id == own.Id);
        var incomingAfter = db.Lessons.Single(l => l.Id == incoming.Id);
        Assert.Equal("Beta · Same", ownAfter.Title);
        Assert.False(ownAfter.IsPublished);
        Assert.Equal("Same", incomingAfter.Title);
        Assert.True(incomingAfter.IsPublished);
        Assert.Equal(beta.Id, incomingAfter.ModuleId);
        Assert.Equal(1, first.LessonsRenamed);
        Assert.True(second.IsEmpty, second.ToString());
    }

    [Fact]
    public async Task Apply_RowsSharingAKeptTitle_MergeSameTitledLessons()
    {
        var user = Guid.NewGuid();
        var other = Guid.NewGuid();
        var betaFirst = AddModule("Beta");
        var betaSecond = AddModule("Beta");
        var kept = AddLesson(betaFirst, "Beta 1", 1);
        var copy = AddLesson(betaSecond, "Beta 1", 1);
        AddCompletion(user, kept, 10, T0.AddDays(1));
        AddCompletion(user, copy, 30, T0);
        AddCompletion(other, copy, 20, T0);
        _db.GameScores.Add(new GameScore { Id = Guid.NewGuid(), UserId = user, LessonId = copy.Id, GameType = "quiz", Score = 5 });
        _db.SaveChanges();

        var first = await Apply();
        var before = Snapshot(DbHelper.CreateDb(_dbName));
        var second = await Apply(DbHelper.CreateDb(_dbName));

        var published = Assert.Single(_db.Lessons.Where(l => l.ModuleId == betaFirst.Id && l.IsPublished));
        Assert.Equal(kept.Id, published.Id);
        Assert.False(LessonById(copy.Id).IsPublished);
        var completions = _db.UserLessonCompletions.ToList();
        Assert.All(completions, c => Assert.Equal(kept.Id, c.LessonId));
        Assert.Equal(30, completions.Single(c => c.UserId == user).XpEarned);
        Assert.Equal(20, completions.Single(c => c.UserId == other).XpEarned);
        Assert.Equal(kept.Id, _db.GameScores.Single().LessonId);
        Assert.Equal(1, first.LessonsUnpublished);
        Assert.Equal(1, first.CompletionsMerged);
        Assert.Equal(2, first.ProgressRowsMoved);
        Assert.True(second.IsEmpty, second.ToString());
        Assert.Equal(before, Snapshot(DbHelper.CreateDb(_dbName)));
    }

    [Fact]
    public async Task Apply_SameTitledCopiesOfADuplicate_AllMergeIntoKeptLesson()
    {
        var user = Guid.NewGuid();
        var n1 = AddModule("Old One");
        var n2 = AddModule("Old One");
        var keep = AddLesson(n1, "Hello old", 1);
        AddLesson(n1, "Hello dup", 2);
        var copy = AddLesson(n2, "Hello dup", 1);
        AddCompletion(user, copy, 40, T0);

        var first = await Apply();
        var second = await Apply(DbHelper.CreateDb(_dbName));

        var alpha = ModuleTitled("Alpha");
        Assert.Equal(keep.Id, Assert.Single(_db.Lessons.Where(l => l.ModuleId == alpha.Id && l.IsPublished)).Id);
        var completion = Assert.Single(_db.UserLessonCompletions);
        Assert.Equal(keep.Id, completion.LessonId);
        Assert.Equal(40, completion.XpEarned);
        Assert.Equal(2, first.LessonsUnpublished);
        Assert.True(second.IsEmpty, second.ToString());
    }

    [Fact]
    public async Task Apply_EmptyOldModuleWithVictories_IsUnpublishedNotDeleted()
    {
        var user = Guid.NewGuid();
        var old = AddModule("Old One");
        AddVictory(user, old, T0);

        var first = await Apply();
        var second = await Apply(DbHelper.CreateDb(_dbName));

        var kept = _db.Modules.Single(m => m.Id == old.Id);
        Assert.False(kept.IsPublished);
        Assert.Single(_db.UserBossVictories);
        Assert.Equal(1, first.ModulesUpdated);
        Assert.Equal(0, first.ModulesDeleted);
        Assert.True(second.IsEmpty, second.ToString());
    }

    [Fact]
    public async Task Apply_PublishedModuleOutsideTheCurriculum_IsWarnedAbout()
    {
        AddModule("Stray");
        AddModule("Old One");
        var hidden = AddModule("Hidden stray");
        hidden.IsPublished = false;
        _db.SaveChanges();
        var original = Console.Out;
        var captured = new StringWriter();
        Console.SetOut(TextWriter.Synchronized(captured));

        try { await Apply(); }
        finally { Console.SetOut(original); }

        var output = captured.ToString();
        Assert.Contains("[Curriculum]", output);
        Assert.Contains("« Stray »", output);
        Assert.DoesNotContain("« Old One »", output);
        Assert.DoesNotContain("« Hidden stray »", output);
        Assert.DoesNotContain("« Alpha »", output);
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
