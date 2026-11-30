using System.Text.Json;
using LsfApi.Data.Curriculum;
using LsfApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Data;

public static class DatabaseSeeder
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    public static async Task SeedAsync(AppDbContext db)
    {
        var curriculumPath = FindDataFile("curriculum.json");
        await CheckCurriculumFileAsync(db, curriculumPath);
        var map = curriculumPath is null ? null : CurriculumMap.Load(curriculumPath);
        // Avant les seeds : sinon, ne trouvant plus les leçons dans leurs anciens modules, ils en recréeraient.
        if (map is not null) await MigrateCurriculumAsync(db, map);
        var curriculum = map is null ? null : new CurriculumSeeding(db, map);

        // Catalogue complet exporté de la base (scripts/export_catalog.py) : en premier pour garder
        // les catégories à jour ; les anciens fichiers ne font ensuite qu'ajouter ce qui manque
        await SeedCatalogAsync(db, curriculum);

        foreach (var fileName in new[] { "seed-data.json", "seed-data-extra.json", "seed-data-elix.json" })
            await SeedFileAsync(db, fileName, curriculum);

        await SeedBadgesAsync(db);
        await SeedPhrasesAsync(db, curriculum);
        await SeedSignMeaningsAsync(db);

        // Après : doublons et numérotation des leçons que les seeds viennent de créer.
        if (map is not null) await MigrateCurriculumAsync(db, map);
    }

    // Sans le fichier, les seeds recréeraient les anciens modules sur une base déjà rangée : mieux vaut ne pas démarrer.
    public static async Task CheckCurriculumFileAsync(AppDbContext db, string? curriculumPath)
    {
        if (curriculumPath is null && await db.Modules.AnyAsync(m => m.Theme != ""))
            throw new InvalidOperationException(
                "curriculum.json introuvable alors que la base est déjà rangée par thème : démarrage interrompu pour ne pas recréer les anciens modules.");
    }

    private static async Task MigrateCurriculumAsync(AppDbContext db, CurriculumMap map)
    {
        var report = await new CurriculumMigrator(db, map).ApplyAsync();
        if (!report.IsEmpty)
            Console.WriteLine($"[Curriculum] {report}");
    }

    private static string? FindDataFile(string fileName)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Data", fileName);
        if (File.Exists(path)) return path;
        path = Path.Combine(Directory.GetCurrentDirectory(), "Data", fileName);
        return File.Exists(path) ? path : null;
    }

    // ── Catalogue : catégories, signes, modules et leçons de signes (insertion des manquants) ──

    private static async Task SeedCatalogAsync(AppDbContext db, CurriculumSeeding? curriculum)
    {
        var path = FindDataFile("seed-catalog.json");
        if (path is null) return;

        await using var stream = File.OpenRead(path);
        var catalog = await JsonSerializer.DeserializeAsync<SeedCatalog>(stream, JsonOptions);
        if (catalog is null) return;

        // Catégories
        var categories = await db.Categories.ToDictionaryAsync(c => c.Slug);
        foreach (var c in catalog.Categories.Where(c => !categories.ContainsKey(c.Slug)))
        {
            var category = new Category { Name = c.Name, Slug = c.Slug, SortOrder = c.SortOrder };
            db.Categories.Add(category);
            categories[c.Slug] = category;
        }
        await db.SaveChangesAsync();

        // Signes
        var signs = await db.Signs.ToDictionaryAsync(s => s.Slug);
        var addedSigns = 0;
        foreach (var s in catalog.Signs)
        {
            if (signs.ContainsKey(s.Slug) || !categories.TryGetValue(s.CategorySlug, out var category))
                continue;
            var sign = new Sign
            {
                Id = Guid.NewGuid(),
                Word = s.Word,
                Slug = s.Slug,
                Definition = s.Definition,
                VideoUrl = s.VideoUrl,
                GifUrl = s.GifUrl,
                ThumbnailUrl = s.ThumbnailUrl,
                CategoryId = category.Id,
                Difficulty = s.Difficulty,
                Tags = s.Tags ?? [],
                IsPublished = s.IsPublished,
            };
            db.Signs.Add(sign);
            signs[s.Slug] = sign;
            addedSigns++;
        }
        await db.SaveChangesAsync();

        // Modules et leçons
        var modules = (await db.Modules.ToListAsync())
            .GroupBy(m => m.Title).ToDictionary(g => g.Key, g => g.First());
        var lessons = await db.Lessons.ToListAsync();
        var lessonSigns = (await db.LessonSigns.Select(ls => new { ls.LessonId, ls.SignId }).ToListAsync())
            .Select(ls => (ls.LessonId, ls.SignId)).ToHashSet();
        var addedLessons = 0;

        async Task<Module> OldModuleAsync(SeedCatalogModule m)
        {
            if (!modules.TryGetValue(m.Title, out var module))
            {
                module = new Module { Title = m.Title, Description = m.Description, Theme = m.Theme ?? string.Empty, Level = m.Level, SortOrder = m.SortOrder, IsPublished = true };
                db.Modules.Add(module);
                await db.SaveChangesAsync();
                modules[m.Title] = module;
            }
            return module;
        }

        foreach (var m in catalog.Modules)
        {
            // Un module connu du découpage n'est créé que s'il garde une leçon que le découpage ne range pas.
            var module = curriculum?.Knows(m.Title) == true ? null : await OldModuleAsync(m);

            foreach (var l in m.Lessons)
            {
                var lessonType = LessonKind.Normalize(l.LessonType);
                var seeded = curriculum is null ? null
                    : await curriculum.FindOrCreateLessonAsync(m.Title, l.Title, lessonType, l.SortOrder, l.Description, l.XpReward);
                if (seeded is { Created: true }) addedLessons++;

                var lesson = seeded?.Lesson;
                if (lesson is null)
                {
                    var oldModule = module ??= await OldModuleAsync(m);
                    lesson = lessons.FirstOrDefault(x => x.ModuleId == oldModule.Id && x.Title == l.Title && LessonKind.Same(x.LessonType, lessonType));
                    if (lesson is null)
                    {
                        lesson = new Lesson
                        {
                            Id = Guid.NewGuid(),
                            ModuleId = oldModule.Id,
                            Title = l.Title,
                            Description = l.Description,
                            SortOrder = l.SortOrder,
                            XpReward = l.XpReward,
                            LessonType = lessonType,
                            IsPublished = true,
                        };
                        db.Lessons.Add(lesson);
                        lessons.Add(lesson);
                        addedLessons++;
                    }
                }

                var order = 0;
                foreach (var slug in l.SignSlugs ?? [])
                {
                    order++;
                    if (!signs.TryGetValue(slug, out var sign) || lessonSigns.Contains((lesson.Id, sign.Id)))
                        continue;
                    db.LessonSigns.Add(new LessonSign { LessonId = lesson.Id, SignId = sign.Id, SortOrder = order });
                    lessonSigns.Add((lesson.Id, sign.Id));
                }
            }
        }
        await db.SaveChangesAsync();

        Console.WriteLine($"[Seeder] Catalogue : +{addedSigns} signes, +{addedLessons} leçons");
    }

    // ── Sens et variantes vidéo (scripts/elix_meanings.py) ──────────────────────────

    private static async Task SeedSignMeaningsAsync(AppDbContext db)
    {
        var path = FindDataFile("seed-sign-meanings.json");
        if (path is null) return;

        await using var stream = File.OpenRead(path);
        var bySlug = await JsonSerializer.DeserializeAsync<Dictionary<string, List<SeedMeaning>>>(stream, JsonOptions);
        if (bySlug is null) return;

        var signIds = await db.Signs.ToDictionaryAsync(s => s.Slug, s => s.Id);

        // Empreinte de l'existant : on ne réécrit un signe que si ses sens ont changé
        var existing = (await db.SignMeanings
                .Select(m => new { m.SignId, m.SortOrder, m.IsPrimary, Urls = m.Videos.OrderBy(v => v.SortOrder).Select(v => v.VideoUrl).ToList() })
                .ToListAsync())
            .GroupBy(m => m.SignId)
            .ToDictionary(g => g.Key, g => string.Join("|", g.OrderBy(m => m.SortOrder).Select(m => $"{m.IsPrimary}:{string.Join(",", m.Urls)}")));

        var updated = 0;
        foreach (var (slug, meanings) in bySlug)
        {
            if (!signIds.TryGetValue(slug, out var signId)) continue;

            var fingerprint = string.Join("|", meanings.Select(m => $"{m.IsPrimary}:{string.Join(",", m.Videos.Select(v => v.VideoUrl))}"));
            if (existing.TryGetValue(signId, out var current) && current == fingerprint) continue;

            if (existing.ContainsKey(signId))
                await db.SignMeanings.Where(m => m.SignId == signId).ExecuteDeleteAsync();

            db.SignMeanings.AddRange(meanings.Select((m, i) => new SignMeaning
            {
                Id = Guid.NewGuid(),
                SignId = signId,
                SortOrder = i,
                IsPrimary = m.IsPrimary,
                Definition = m.Definition,
                DefinitionVideoUrl = m.DefinitionVideoUrl,
                DefinitionThumbnailUrl = m.DefinitionThumbnailUrl,
                Videos = m.Videos.Select((v, j) => new SignMeaningVideo
                {
                    Id = Guid.NewGuid(),
                    SortOrder = j,
                    VideoUrl = v.VideoUrl,
                    ThumbnailUrl = v.ThumbnailUrl,
                    Author = v.Author,
                }).ToList(),
            }));

            if (++updated % 500 == 0)
            {
                await db.SaveChangesAsync();
                db.ChangeTracker.Clear();
            }
        }
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        if (updated > 0)
            Console.WriteLine($"[Seeder] Sens et variantes : {updated} signes mis à jour");
    }

    private static async Task SeedBadgesAsync(AppDbContext db)
    {
        var badges = new[]
        {
            new Badge { Slug = "premiere_lecon", Title = "Première leçon",   Description = "Complète ta première leçon.",                  Icon = "🎓" },
            new Badge { Slug = "streak_3",       Title = "3 jours de suite", Description = "Joue 3 jours d'affilée.",                       Icon = "🔥" },
            new Badge { Slug = "streak_7",       Title = "7 jours de suite", Description = "Joue 7 jours d'affilée.",                       Icon = "⚡" },
            new Badge { Slug = "streak_14",      Title = "14 jours de suite",Description = "Joue 14 jours d'affilée.",                      Icon = "📆" },
            new Badge { Slug = "streak_30",      Title = "1 mois intensif",  Description = "Joue 30 jours d'affilée.",                      Icon = "🏆" },
            new Badge { Slug = "xp_100",         Title = "Apprenti",         Description = "Gagne 100 XP au total.",                        Icon = "📚" },
            new Badge { Slug = "xp_500",         Title = "Expert",           Description = "Gagne 500 XP au total.",                        Icon = "🧠" },
            new Badge { Slug = "xp_1000",        Title = "Maître LSF",       Description = "Gagne 1000 XP au total.",                       Icon = "👑" },
            new Badge { Slug = "xp_5000",        Title = "Légende",          Description = "Gagne 5000 XP au total.",                       Icon = "✨" },
            new Badge { Slug = "survie_10",      Title = "Survivant",        Description = "Atteins un score de 10 en mode Survie.",         Icon = "🏃" },
            new Badge { Slug = "survie_20",      Title = "Guerrier",         Description = "Atteins un score de 20 en mode Survie.",         Icon = "⚔️" },
            new Badge { Slug = "survie_50",      Title = "Machine",          Description = "Atteins un score de 50 en mode Survie.",         Icon = "🤖" },
            new Badge { Slug = "quiz_parfait",   Title = "Sans faute",       Description = "Réponds correctement à toutes les questions.",   Icon = "💎" },
            new Badge { Slug = "phrases_5",      Title = "Polyglotte",       Description = "Termine 5 modules de phrases.",                  Icon = "💬" },
            new Badge { Slug = "oiseau_nuit",    Title = "Oiseau de nuit",   Description = "Complète une leçon après minuit.",               Icon = "🦉" },
            new Badge { Slug = "boss_premier",   Title = "Tombeur de boss",  Description = "Bats le boss d'un module.",                     Icon = "🐉" }
        };

        foreach (var badge in badges)
        {
            if (!await db.Badges.AnyAsync(b => b.Slug == badge.Slug))
                db.Badges.Add(badge);
        }

        await db.SaveChangesAsync();
    }

    private static async Task SeedFileAsync(AppDbContext db, string fileName, CurriculumSeeding? curriculum)
    {
        var jsonPath = Path.Combine(AppContext.BaseDirectory, "Data", fileName);
        if (!File.Exists(jsonPath))
            jsonPath = Path.Combine(Directory.GetCurrentDirectory(), "Data", fileName);
        if (!File.Exists(jsonPath))
            return;

        Console.WriteLine($"[Seeder] Lecture de : {jsonPath}");

        await using var stream = File.OpenRead(jsonPath);
        var entries = await JsonSerializer.DeserializeAsync<List<SeedEntry>>(stream, JsonOptions);
        if (entries is null) return;

        Console.WriteLine($"[Seeder] {entries.Count} entrees dans {fileName}");

        foreach (var entry in entries)
            await SeedEntryAsync(db, entry, curriculum);
    }

    private static async Task SeedEntryAsync(AppDbContext db, SeedEntry entry, CurriculumSeeding? curriculum)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Slug == entry.Category.Slug);
        if (category is null)
        {
            category = new Category
            {
                Name = entry.Category.Name,
                Slug = entry.Category.Slug,
                SortOrder = entry.Category.SortOrder,
            };
            db.Categories.Add(category);
            await db.SaveChangesAsync();
        }

        async Task<Module> OldModuleAsync()
        {
            var old = await db.Modules.FirstOrDefaultAsync(m => m.Title == entry.Module.Title);
            if (old is null)
            {
                old = new Module
                {
                    Title = entry.Module.Title,
                    Description = entry.Module.Description,
                    Level = (short)entry.Module.Level,
                    SortOrder = entry.Module.SortOrder,
                    IsPublished = true,
                };
                db.Modules.Add(old);
                await db.SaveChangesAsync();
            }
            return old;
        }

        var module = curriculum?.Knows(entry.Module.Title) == true ? null : await OldModuleAsync();

        foreach (var lessonData in entry.Lessons)
        {
            var seeded = curriculum is null ? null
                : await curriculum.FindOrCreateLessonAsync(entry.Module.Title, lessonData.Title, LessonKind.Signs,
                    lessonData.SortOrder, lessonData.Description, lessonData.XpReward);
            if (seeded is { Created: true }) await db.SaveChangesAsync();

            var lesson = seeded?.Lesson;
            if (lesson is null)
            {
                var oldModule = module ??= await OldModuleAsync();
                lesson = await db.Lessons.FirstOrDefaultAsync(l =>
                    l.ModuleId == oldModule.Id && l.Title == lessonData.Title);
                if (lesson is null)
                {
                    lesson = new Lesson
                    {
                        Id = Guid.NewGuid(),
                        ModuleId = oldModule.Id,
                        Title = lessonData.Title,
                        Description = lessonData.Description,
                        SortOrder = lessonData.SortOrder,
                        XpReward = lessonData.XpReward,
                        IsPublished = true,
                    };
                    db.Lessons.Add(lesson);
                    await db.SaveChangesAsync();
                }
            }

            // Résout chaque signe : réutilise l'existant si le slug est déjà en base
            var resolvedSigns = new List<Sign>();
            foreach (var s in lessonData.Signs)
            {
                if (string.IsNullOrWhiteSpace(s.Word) || string.IsNullOrWhiteSpace(s.Slug))
                    continue;

                var existing = await db.Signs.FirstOrDefaultAsync(x => x.Slug == s.Slug);
                if (existing is not null)
                {
                    resolvedSigns.Add(existing);
                }
                else
                {
                    var sign = new Sign
                    {
                        Id = Guid.NewGuid(),
                        Word = s.Word,
                        Slug = s.Slug,
                        Definition = s.Definition,
                        ThumbnailUrl = s.ThumbnailUrl,
                        VideoUrl = s.VideoUrl,
                        GifUrl = s.GifUrl,
                        CategoryId = category.Id,
                        Difficulty = lessonData.Difficulty,
                        Tags = lessonData.Tags,
                        IsPublished = true,
                    };
                    db.Signs.Add(sign);
                    await db.SaveChangesAsync();
                    resolvedSigns.Add(sign);
                }
            }

            // N'insère la LessonSign que si elle n'existe pas déjà
            // (et jamais pour un signe dépublié, ex. sans vidéo)
            var existingLessonSignIds = await db.LessonSigns
                .Where(ls => ls.LessonId == lesson.Id)
                .Select(ls => ls.SignId)
                .ToListAsync();

            var newLessonSigns = resolvedSigns
                .Select((s, i) => new { Sign = s, Order = i + 1 })
                .Where(x => x.Sign.IsPublished && !existingLessonSignIds.Contains(x.Sign.Id))
                .Select(x => new LessonSign
                {
                    LessonId = lesson.Id,
                    SignId = x.Sign.Id,
                    SortOrder = x.Order,
                })
                .ToList();

            if (newLessonSigns.Count > 0)
            {
                db.LessonSigns.AddRange(newLessonSigns);
                await db.SaveChangesAsync();
            }
        }
    }

    private static async Task SeedPhrasesAsync(AppDbContext db, CurriculumSeeding? curriculum)
    {
        var dataDir = Directory.Exists(Path.Combine(AppContext.BaseDirectory, "Data"))
            ? Path.Combine(AppContext.BaseDirectory, "Data")
            : Path.Combine(Directory.GetCurrentDirectory(), "Data");

        var phraseFiles = Directory.GetFiles(dataDir, "seed-phrases*.json")
            .OrderBy(f => f)
            .ToArray();

        if (phraseFiles.Length == 0)
        {
            Console.WriteLine("[Seeder] Aucun fichier seed-phrases*.json trouvé, skip.");
            return;
        }

        var phraseModules = new List<SeedPhraseModule>();
        foreach (var jsonPath in phraseFiles)
        {
            Console.WriteLine($"[Seeder] Lecture de : {jsonPath}");
            await using var stream = File.OpenRead(jsonPath);
            var modules = await JsonSerializer.DeserializeAsync<List<SeedPhraseModule>>(stream, JsonOptions);
            if (modules is not null)
                phraseModules.AddRange(modules);
        }

        if (phraseModules.Count == 0) return;

        // Build a case-insensitive word → Sign lookup from the DB
        var allSigns = await db.Signs.ToListAsync();
        var signByWord = allSigns
            .Where(s => !string.IsNullOrWhiteSpace(s.Word))
            .GroupBy(s => s.Word.Trim().ToLowerInvariant())
            .ToDictionary(g => g.Key, g => g.First());

        foreach (var seedModule in phraseModules)
        {
            if (seedModule?.Module is null || string.IsNullOrWhiteSpace(seedModule.Module.Title))
            {
                Console.WriteLine("[Seeder-Phrases] Module invalide (null/titre vide), entrée ignorée.");
                continue;
            }

            // Upsert module by title
            async Task<Module> OldModuleAsync()
            {
                var old = await db.Modules.FirstOrDefaultAsync(m => m.Title == seedModule.Module.Title);
                if (old is null)
                {
                    old = new Module
                    {
                        Title = seedModule.Module.Title,
                        Description = seedModule.Module.Description,
                        Level = (short)seedModule.Module.Level,
                        SortOrder = seedModule.Module.SortOrder,
                        IsPublished = true,
                    };
                    db.Modules.Add(old);
                    await db.SaveChangesAsync();
                    Console.WriteLine($"[Seeder-Phrases] Module créé : {old.Title}");
                }
                return old;
            }

            var module = curriculum?.Knows(seedModule.Module.Title) == true ? null : await OldModuleAsync();

            int lessonOrder = 1;
            foreach (var seedLesson in seedModule.Lessons ?? [])
            {
                if (seedLesson is null || string.IsNullOrWhiteSpace(seedLesson.Title))
                {
                    Console.WriteLine("[Seeder-Phrases] Leçon invalide (null/titre vide), entrée ignorée.");
                    continue;
                }

                var seeded = curriculum is null ? null
                    : await curriculum.FindOrCreateLessonAsync(seedModule.Module.Title, seedLesson.Title, LessonKind.Phrases,
                        lessonOrder, seedLesson.Description, seedLesson.XpReward);
                if (seeded is { Created: true })
                {
                    await db.SaveChangesAsync();
                    Console.WriteLine($"[Seeder-Phrases] Leçon créée : {seeded.Lesson.Title}");
                }

                var lesson = seeded?.Lesson;
                if (lesson is null)
                {
                    // Upsert lesson by title + moduleId + LessonType
                    var oldModule = module ??= await OldModuleAsync();
                    lesson = await db.Lessons.FirstOrDefaultAsync(l =>
                        l.ModuleId == oldModule.Id &&
                        l.Title == seedLesson.Title &&
                        l.LessonType == LessonKind.Phrases);

                    if (lesson is null)
                    {
                        lesson = new Lesson
                        {
                            Id = Guid.NewGuid(),
                            ModuleId = oldModule.Id,
                            Title = seedLesson.Title,
                            Description = seedLesson.Description,
                            SortOrder = lessonOrder,
                            XpReward = seedLesson.XpReward,
                            LessonType = LessonKind.Phrases,
                            IsPublished = true,
                        };
                        db.Lessons.Add(lesson);
                        await db.SaveChangesAsync();
                        Console.WriteLine($"[Seeder-Phrases] Leçon créée : {lesson.Title}");
                    }
                }

                lessonOrder++;

                int phraseOrder = 0;
                foreach (var seedPhrase in seedLesson.Phrases ?? [])
                {
                    if (seedPhrase is null || string.IsNullOrWhiteSpace(seedPhrase.TextFr))
                    {
                        Console.WriteLine("[Seeder-Phrases] Phrase invalide (null/TextFr vide), entrée ignorée.");
                        continue;
                    }

                    // Upsert phrase by textFr
                    var phrase = await db.Phrases.FirstOrDefaultAsync(p => p.TextFr == seedPhrase.TextFr);
                    if (phrase is null)
                    {
                        phrase = new Phrase
                        {
                            Id = Guid.NewGuid(),
                            TextFr = seedPhrase.TextFr,
                            TextLsf = seedPhrase.TextLsf,
                            Difficulty = (short)seedPhrase.Difficulty,
                            Tags = seedPhrase.Tags,
                            IsPublished = true,
                        };
                        db.Phrases.Add(phrase);
                        await db.SaveChangesAsync();
                    }

                    // Synchronise les PhraseSign avec signWords (rattache aussi les signes ajoutés après coup)
                    var wanted = new List<PhraseSign>();
                    int position = 0;
                    foreach (var word in seedPhrase.SignWords ?? [])
                    {
                        if (!string.IsNullOrWhiteSpace(word) && signByWord.TryGetValue(word.Trim().ToLowerInvariant(), out var sign))
                        {
                            if (wanted.All(w => w.SignId != sign.Id)) // clé (PhraseId, SignId)
                                wanted.Add(new PhraseSign { PhraseId = phrase.Id, SignId = sign.Id, Position = position });
                        }
                        else
                            Console.WriteLine($"[Seeder-Phrases] Signe introuvable : '{word}' (phrase: {seedPhrase.TextFr})");
                        position++;
                    }

                    var current = await db.PhraseSigns.Where(ps => ps.PhraseId == phrase.Id).ToListAsync();
                    var same = current.Count == wanted.Count && wanted.All(w =>
                        current.Any(c => c.SignId == w.SignId && c.Position == w.Position));
                    if (!same)
                    {
                        db.PhraseSigns.RemoveRange(current);
                        await db.SaveChangesAsync();
                        db.PhraseSigns.AddRange(wanted);
                        await db.SaveChangesAsync();
                    }

                    // Upsert LessonPhrase link
                    var alreadyLinked = await db.LessonPhrases
                        .AnyAsync(lp => lp.LessonId == lesson.Id && lp.PhraseId == phrase.Id);

                    if (!alreadyLinked)
                    {
                        db.LessonPhrases.Add(new LessonPhrase
                        {
                            LessonId = lesson.Id,
                            PhraseId = phrase.Id,
                            SortOrder = phraseOrder,
                        });
                        await db.SaveChangesAsync();
                    }

                    phraseOrder++;
                }
            }
    }
    // ── FIN Seeder Phrases ────────────────────────────────────────────────────────
}

    // ── DTOs de désérialisation ───────────────────────────────────────────────────

    private sealed class SeedEntry
    {
        public SeedCategory Category { get; set; } = null!;
        public SeedModule Module { get; set; } = null!;
        public List<SeedLesson> Lessons { get; set; } = [];
    }

    private sealed class SeedCategory
    {
        public string Name { get; set; } = null!;
        public string Slug { get; set; } = null!;
        public int SortOrder { get; set; }
    }

    private sealed class SeedModule
    {
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public int Level { get; set; }
        public int SortOrder { get; set; }
    }

    private sealed class SeedLesson
    {
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public int SortOrder { get; set; }
        public int XpReward { get; set; }
        public string[] Tags { get; set; } = [];
        public short Difficulty { get; set; }
        public List<SeedSign> Signs { get; set; } = [];
    }

    private sealed class SeedSign
    {
        public string Word { get; set; } = null!;
        public string Slug { get; set; } = null!;
        public string? Definition { get; set; }
        public string? ThumbnailUrl { get; set; }
        public string? VideoUrl { get; set; }
        public string? GifUrl { get; set; }
    }

    // ── DTOs catalogue ────────────────────────────────────────────────────────────

    private sealed class SeedCatalog
    {
        public List<SeedCategory> Categories { get; set; } = [];
        public List<SeedCatalogSign> Signs { get; set; } = [];
        public List<SeedCatalogModule> Modules { get; set; } = [];
    }

    private sealed class SeedCatalogSign
    {
        public string Word { get; set; } = null!;
        public string Slug { get; set; } = null!;
        public string? Definition { get; set; }
        public string? VideoUrl { get; set; }
        public string? GifUrl { get; set; }
        public string? ThumbnailUrl { get; set; }
        public string CategorySlug { get; set; } = null!;
        public short Difficulty { get; set; } = 1;
        public string[]? Tags { get; set; }
        public bool IsPublished { get; set; }
    }

    private sealed class SeedCatalogModule
    {
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public string? Theme { get; set; }
        public short Level { get; set; }
        public int SortOrder { get; set; }
        public List<SeedCatalogLesson> Lessons { get; set; } = [];
    }

    private sealed class SeedCatalogLesson
    {
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public int SortOrder { get; set; }
        public int XpReward { get; set; }
        public string? LessonType { get; set; }
        public List<string>? SignSlugs { get; set; }
    }

    private sealed class SeedMeaning
    {
        public string? Definition { get; set; }
        public string? DefinitionVideoUrl { get; set; }
        public string? DefinitionThumbnailUrl { get; set; }
        public bool IsPrimary { get; set; }
        public List<SeedMeaningVideo> Videos { get; set; } = [];
    }

    private sealed class SeedMeaningVideo
    {
        public string VideoUrl { get; set; } = null!;
        public string? ThumbnailUrl { get; set; }
        public string? Author { get; set; }
    }

    // ── DTOs phrases ──────────────────────────────────────────────────────────────

    private sealed class SeedPhraseModule
    {
        public SeedPhraseModuleInfo Module { get; set; } = null!;
        public List<SeedPhraseLesson> Lessons { get; set; } = [];
    }

    private sealed class SeedPhraseModuleInfo
    {
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public int Level { get; set; }
        public int SortOrder { get; set; }
    }

    private sealed class SeedPhraseLesson
    {
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public int XpReward { get; set; }
        public List<SeedPhrase> Phrases { get; set; } = [];
    }

    private sealed class SeedPhrase
    {
        public string TextFr { get; set; } = null!;
        public string TextLsf { get; set; } = null!;
        public int Difficulty { get; set; } = 1;
        public string[] Tags { get; set; } = [];
        public string[] SignWords { get; set; } = [];
    }
}
