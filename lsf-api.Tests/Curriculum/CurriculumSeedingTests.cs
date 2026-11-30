using LsfApi.Data;
using LsfApi.Data.Curriculum;
using LsfApi.Domain;
using LsfApi.Tests.Helpers;

namespace LsfApi.Tests.Curriculum;

public class CurriculumSeedingTests
{
    // Les leçons telles que les fichiers de seed les décrivent : titre de l'ancien module, ordre d'origine.
    private static readonly (string Module, string Lesson, string Type, int Order)[] SeedLessons =
    [
        ("Old One", "Hello dup", "signs", 1),
        ("Old One", "Hello old", "signs", 2),
        ("Old One", "Other", "signs", 3),
        ("Old Split", "Split A", "signs", 1),
        ("Old Split", "Split B", "signs", 2),
        ("Old Split", "Split P", "phrases", 3),
        ("Old Split", "Same", "signs", 4),
        ("Beta", "Beta 1", "signs", 1),
        ("Beta", "Same", "signs", 2),
        ("Beta", "Beta phrases", "phrases", 3),
    ];

    private readonly string _dbName = Guid.NewGuid().ToString();
    private readonly AppDbContext _db;

    public CurriculumSeedingTests() => _db = DbHelper.CreateDb(_dbName);

    private static Task<CurriculumReport> Apply(AppDbContext db) =>
        new CurriculumMigrator(db, TestCurriculum.Map).ApplyAsync();

    private static Task<SeededLesson?> Seed(CurriculumSeeding seeding, string module, string lesson, string type = "signs", int order = 1) =>
        seeding.FindOrCreateLessonAsync(module, lesson, type, order, "Description", 15);

    private CurriculumSeeding Seeding(AppDbContext? db = null) => new(db ?? _db, TestCurriculum.Map);

    private Module ModuleTitled(string title) => _db.Modules.Single(m => m.Title == title);

    private Lesson AddLesson(Module m, Guid id, string title, bool published, string type = "signs")
    {
        var l = new Lesson { Id = id, ModuleId = m.Id, Title = title, SortOrder = 1, IsPublished = published, LessonType = type };
        _db.Lessons.Add(l);
        _db.SaveChanges();
        return l;
    }

    private static Guid IdOf(int n) => Guid.Parse($"00000000-0000-0000-0000-{n:D12}");

    [Fact]
    public async Task OldTitle_CreatesLessonUnderTargetTitleWithSortKey()
    {
        await Apply(_db);

        var seeded = await Seed(Seeding(), "Old One", "Hello old", order: 3);
        _db.SaveChanges();

        Assert.True(seeded!.Created);
        var lesson = _db.Lessons.Single();
        Assert.Equal(ModuleTitled("Alpha").Id, lesson.ModuleId);
        Assert.Equal("Hello", lesson.Title);
        Assert.Equal(1003, lesson.SortOrder);
        Assert.Equal("signs", lesson.LessonType);
        Assert.Equal("Description", lesson.Description);
        Assert.Equal(15, lesson.XpReward);
        Assert.True(lesson.IsPublished);
        Assert.DoesNotContain(_db.Modules, m => m.Title == "Old One");
    }

    [Fact]
    public async Task SecondCall_ReturnsExistingLesson()
    {
        await Apply(_db);
        var seeding = Seeding();

        var first = await Seed(seeding, "Old One", "Hello old");
        var sameRun = await Seed(seeding, "Old One", "Hello old");
        _db.SaveChanges();
        var nextStart = await Seed(Seeding(DbHelper.CreateDb(_dbName)), "Old One", "Hello old");

        Assert.False(sameRun!.Created);
        Assert.False(nextStart!.Created);
        Assert.Equal(first!.Lesson.Id, sameRun.Lesson.Id);
        Assert.Equal(first.Lesson.Id, nextStart.Lesson.Id);
        Assert.Single(DbHelper.CreateDb(_dbName).Lessons);
    }

    [Fact]
    public async Task TargetRowWithUnpublishedCopy_ReturnsPublishedLesson()
    {
        await Apply(_db);
        var beta = ModuleTitled("Beta");
        AddLesson(beta, IdOf(1), "Same", published: false);
        var published = AddLesson(beta, IdOf(2), "Same", published: true);
        AddLesson(beta, IdOf(3), "Same", published: true);

        var seeded = await Seed(Seeding(), "Old Split", "Same");

        Assert.False(seeded!.Created);
        Assert.Equal(published.Id, seeded.Lesson.Id);
    }

    [Fact]
    public async Task OnlyUnpublishedCopies_LowestIdIsReturnedAndNothingCreated()
    {
        await Apply(_db);
        var beta = ModuleTitled("Beta");
        AddLesson(beta, IdOf(2), "Beta · Same", published: false);
        var lowest = AddLesson(beta, IdOf(1), "Beta · Same", published: false);

        var seeded = await Seed(Seeding(), "Beta", "Same");
        _db.SaveChanges();

        Assert.False(seeded!.Created);
        Assert.Equal(lowest.Id, seeded.Lesson.Id);
        Assert.Equal(2, _db.Lessons.Count());
    }

    [Fact]
    public async Task PhraseLesson_IsNotMatchedBySignLessonOfSameTitle()
    {
        await Apply(_db);
        var seeding = Seeding();

        var signs = await Seed(seeding, "Old One", "Same title");
        var phrases = await Seed(seeding, "Old One", "Same title", "phrases");

        Assert.True(phrases!.Created);
        Assert.NotEqual(signs!.Lesson.Id, phrases.Lesson.Id);
        Assert.Equal("phrases", phrases.Lesson.LessonType);
    }

    [Fact]
    public async Task EmptyTypeLesson_IsFoundWhenSeedingSigns()
    {
        await Apply(_db);
        var legacy = AddLesson(ModuleTitled("Beta"), IdOf(1), "Split A", published: true, type: "");

        var seeded = await Seed(Seeding(), "Old Split", "Split A");
        _db.SaveChanges();

        Assert.False(seeded!.Created);
        Assert.Equal(legacy.Id, seeded.Lesson.Id);
        Assert.Single(_db.Lessons);
    }

    [Fact]
    public async Task EmptyTypeRequested_IsSeededAsSignLesson()
    {
        await Apply(_db);

        var seeded = await Seed(Seeding(), "Old Split", "Split A", "");
        _db.SaveChanges();

        Assert.True(seeded!.Created);
        Assert.Equal(ModuleTitled("Beta").Id, seeded.Lesson.ModuleId);
        Assert.Equal("signs", seeded.Lesson.LessonType);
    }

    [Fact]
    public async Task MigratedDatabaseWithEmptyTypes_CreatesNoCopy_AndMatchesFreshDatabase()
    {
        var freshName = Guid.NewGuid().ToString();
        await Start(DbHelper.CreateDb(freshName));

        var migratedName = Guid.NewGuid().ToString();
        var migrated = DbHelper.CreateDb(migratedName);
        foreach (var group in SeedLessons.GroupBy(s => s.Module))
        {
            var module = new Module { Title = group.Key, IsPublished = true };
            migrated.Modules.Add(module);
            migrated.SaveChanges();
            foreach (var s in group)
                migrated.Lessons.Add(new Lesson
                {
                    Id = Guid.NewGuid(), ModuleId = module.Id, Title = s.Lesson, SortOrder = s.Order,
                    LessonType = s.Type == "phrases" ? "phrases" : "", IsPublished = true,
                });
            migrated.SaveChanges();
        }
        var migratedStart = await Start(DbHelper.CreateDb(migratedName));

        Assert.Equal(0, migratedStart.Created);
        Assert.True(migratedStart.After.IsEmpty, migratedStart.After.ToString());
        Assert.Equal(
            Snapshot(DbHelper.CreateDb(freshName), normalizeType: true),
            Snapshot(DbHelper.CreateDb(migratedName), normalizeType: true));
    }

    [Fact]
    public async Task UnknownModule_ReturnsNullAndCreatesNothing()
    {
        await Apply(_db);

        var seeded = await Seed(Seeding(), "Not in the file", "Any");
        _db.SaveChanges();

        Assert.Null(seeded);
        Assert.Empty(_db.Lessons);
        Assert.DoesNotContain(_db.Modules, m => m.Title == "Not in the file");
    }

    [Fact]
    public async Task MissingTargetModule_IsCreatedFromCurriculum()
    {
        var seeded = await Seed(Seeding(), "Old One", "Other");
        _db.SaveChanges();

        var alpha = Assert.Single(_db.Modules);
        Assert.Equal("Alpha", alpha.Title);
        Assert.Equal("First module", alpha.Description);
        Assert.Equal("t1", alpha.Theme);
        Assert.Equal(1, alpha.Level);
        Assert.Equal(10, alpha.SortOrder);
        Assert.True(alpha.IsPublished);
        Assert.Equal(alpha.Id, seeded!.Lesson.ModuleId);
    }

    [Fact]
    public async Task FreshDatabase_SecondStartChangesNothing_AndMatchesMigratedDatabase()
    {
        var freshName = Guid.NewGuid().ToString();
        var firstStart = await Start(DbHelper.CreateDb(freshName));
        var afterFirstStart = Snapshot(DbHelper.CreateDb(freshName));
        var secondStart = await Start(DbHelper.CreateDb(freshName));

        Assert.Equal(SeedLessons.Length, firstStart.Created);
        Assert.True(secondStart.Before.IsEmpty, secondStart.Before.ToString());
        Assert.Equal(0, secondStart.Created);
        Assert.True(secondStart.After.IsEmpty, secondStart.After.ToString());
        Assert.Equal(afterFirstStart, Snapshot(DbHelper.CreateDb(freshName)));

        // Même catalogue qu'une base où les leçons étaient dans leurs anciens modules.
        var migratedName = Guid.NewGuid().ToString();
        var migrated = DbHelper.CreateDb(migratedName);
        foreach (var group in SeedLessons.GroupBy(s => s.Module))
        {
            var module = new Module { Title = group.Key, IsPublished = true };
            migrated.Modules.Add(module);
            migrated.SaveChanges();
            foreach (var s in group)
                migrated.Lessons.Add(new Lesson
                {
                    Id = Guid.NewGuid(), ModuleId = module.Id, Title = s.Lesson, SortOrder = s.Order,
                    LessonType = s.Type, IsPublished = true,
                });
            migrated.SaveChanges();
        }
        var migratedStart = await Start(DbHelper.CreateDb(migratedName));

        Assert.Equal(0, migratedStart.Created);
        Assert.True(migratedStart.After.IsEmpty, migratedStart.After.ToString());
        Assert.Equal(afterFirstStart, Snapshot(DbHelper.CreateDb(migratedName)));
    }

    // Un démarrage de l'API : migration, seeds, migration.
    private static async Task<(CurriculumReport Before, int Created, CurriculumReport After)> Start(AppDbContext db)
    {
        var before = await Apply(db);
        var seeding = new CurriculumSeeding(db, TestCurriculum.Map);
        var created = 0;
        foreach (var s in SeedLessons)
            if ((await Seed(seeding, s.Module, s.Lesson, s.Type, s.Order))!.Created)
                created++;
        db.SaveChanges();
        var after = await Apply(db);
        return (before, created, after);
    }

    // Sans les Id, qui diffèrent d'une base à l'autre.
    // normalizeType : en base migrée, le type '' des anciennes leçons n'est corrigé que par la migration EF.
    private static string Snapshot(AppDbContext db, bool normalizeType = false)
    {
        var modules = db.Modules.ToDictionary(m => m.Id);
        return string.Join("\n",
            modules.Values.OrderBy(m => m.Title)
                .Select(m => $"M {m.Title} {m.Theme} {m.Level} {m.SortOrder} {m.IsPublished}")
            .Concat(db.Lessons.AsEnumerable()
                .Select(l => $"L {modules[l.ModuleId].Title} {l.SortOrder} {l.Title} {(normalizeType && l.LessonType != "phrases" ? "signs" : l.LessonType)} {l.IsPublished}")
                .Order(StringComparer.Ordinal)));
    }
}
