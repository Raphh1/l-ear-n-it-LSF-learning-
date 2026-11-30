using LsfApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Data.Curriculum;

public record CurriculumReport(
    int ModulesCreated, int ModulesUpdated, int LessonsMoved, int LessonsRenamed, int LessonsReordered,
    int LessonsUnpublished, int ProgressRowsMoved, int CompletionsMerged, int BossVictoriesMoved, int ModulesDeleted)
{
    public bool IsEmpty =>
        ModulesCreated == 0 && ModulesUpdated == 0 && LessonsMoved == 0 && LessonsRenamed == 0
        && LessonsReordered == 0 && LessonsUnpublished == 0 && ProgressRowsMoved == 0
        && CompletionsMerged == 0 && BossVictoriesMoved == 0 && ModulesDeleted == 0;
}

public sealed class CurriculumMigrator(AppDbContext db, CurriculumMap map)
{
    private Tally _tally = new();

    public async Task<CurriculumReport> ApplyAsync()
    {
        _tally = new Tally();

        var modules = await db.Modules.ToListAsync();
        var targets = AlignTargetModules(modules);
        await db.SaveChangesAsync();

        // Tri en mémoire : l'ordre des Guid diffère entre Postgres et .NET, il faut le même partout.
        var lessons = (await db.Lessons.ToListAsync()).OrderBy(l => l.Id).ToList();
        var merges = new List<(Lesson Duplicate, Lesson Kept)>();
        var mainTargets = MoveLessons(modules, targets, lessons, merges);
        // Doublons avant la numérotation : sinon la leçon dépubliée laisse un trou
        // que le passage suivant comblerait (migration non rejouable sans effet).
        UnpublishDuplicates(targets, lessons, merges);
        await MergeProgressAsync(merges);
        Reorder(targets, lessons);
        await MoveBossVictoriesAsync(mainTargets);
        await DeleteEmptiedModulesAsync(modules, targets, lessons, mainTargets);
        await db.SaveChangesAsync();

        await WarnAboutModulesOutsideCurriculumAsync();
        return _tally.ToReport();
    }

    private bool IsCurriculumTitle(string title) => map.IsRetiredTitle(title) || map.IsTargetTitle(title);

    // Un module publié absent du fichier (ex. ajouté par un seed futur) s'afficherait sous « Divers » dans le front.
    private async Task WarnAboutModulesOutsideCurriculumAsync()
    {
        var titles = await db.Modules.Where(m => m.IsPublished).Select(m => m.Title).ToListAsync();
        foreach (var title in titles.Where(t => !IsCurriculumTitle(t)).Distinct().Order())
            Console.WriteLine($"[Curriculum] Module « {title} » publié mais absent du découpage : il sera rangé sous « Divers »");
    }

    private Dictionary<string, Module> AlignTargetModules(List<Module> modules)
    {
        var targets = new Dictionary<string, Module>();
        foreach (var target in map.Modules)
        {
            // Plusieurs lignes peuvent porter le même titre (« En cuisine » N1 et N2) : la plus ancienne reçoit tout.
            var row = modules.Where(m => m.Title == target.Title).MinBy(m => m.Id);
            var created = row is null;
            if (row is null)
            {
                row = new Module { Title = target.Title, IsPublished = true };
                db.Modules.Add(row);
                _tally.ModulesCreated++;
            }

            var sortOrder = map.SortOrderOf(target);
            if (row.Theme != target.Theme || row.Level != target.Level
                || row.Description != target.Description || row.SortOrder != sortOrder)
            {
                row.Theme = target.Theme;
                row.Level = target.Level;
                row.Description = target.Description;
                row.SortOrder = sortOrder;
                if (!created) _tally.ModulesUpdated++;
            }
            targets[target.Key] = row;
        }
        return targets;
    }

    // Renvoie, pour chaque ancien module, le module cible qui a reçu le plus de ses leçons.
    private Dictionary<int, Module> MoveLessons(
        List<Module> modules, Dictionary<string, Module> targets, List<Lesson> lessons,
        List<(Lesson Duplicate, Lesson Kept)> merges)
    {
        var targetIds = targets.Values.Select(m => m.Id).ToHashSet();
        var lessonsByModule = lessons.ToLookup(l => l.ModuleId);
        var mainTargets = new Dictionary<int, Module>();
        var plans = new List<(Lesson Lesson, LessonTarget Target, Module Destination)>();

        foreach (var old in modules.Where(m => IsCurriculumTitle(m.Title)).OrderBy(m => m.Id))
        {
            var received = new Dictionary<CurriculumModule, int>();
            foreach (var lesson in lessonsByModule[old.Id].OrderBy(l => l.SortOrder).ThenBy(l => l.Id))
            {
                var target = map.Resolve(old.Title, lesson.Title, lesson.LessonType);
                if (target is null)
                {
                    // Dans un module cible, une leçon inconnue de sa source y a été déplacée lors d'un passage précédent.
                    if (!targetIds.Contains(old.Id))
                        Console.WriteLine($"[Curriculum] Leçon « {lesson.Title} » ({lesson.LessonType}) du module « {old.Title} » absente du découpage : laissée en place");
                    continue;
                }
                received[target.Module] = received.GetValueOrDefault(target.Module) + 1;
                plans.Add((lesson, target, targets[target.Module.Key]));
            }

            if (received.Count > 0)
            {
                var main = received
                    .OrderByDescending(r => r.Value)
                    .ThenBy(r => map.SortOrderOf(r.Key))
                    .First().Key;
                mainTargets[old.Id] = targets[main.Key];
            }
        }

        // Une leçon déjà dans sa cible n'est ni déplacée ni renumérotée. Son renommage (titre conservé,
        // ex. « Questions et pronoms ») ne vaut que tant que le nouveau titre n'existe pas dans le module :
        // au passage suivant, la leçon arrivée sous l'ancien titre ne doit pas être renommée à son tour.
        // Ces renommages passent avant les arrivées, pour que celles-ci ne les prennent pas pour des doublons.
        foreach (var (lesson, target, _) in plans.Where(p => p.Destination.Id == p.Lesson.ModuleId))
        {
            if (lesson.Title == target.LessonTitle
                || lessons.Any(l => l.ModuleId == lesson.ModuleId && l.Title == target.LessonTitle))
                continue;
            lesson.Title = target.LessonTitle;
            _tally.LessonsRenamed++;
        }

        foreach (var (lesson, target, destination) in plans.Where(p => p.Destination.Id != p.Lesson.ModuleId).ToList())
        {
            if (lesson.Title != target.LessonTitle)
            {
                lesson.Title = target.LessonTitle;
                _tally.LessonsRenamed++;
            }
            lesson.ModuleId = destination.Id;
            lesson.SortOrder = target.SortKey(lesson.SortOrder);
            _tally.LessonsMoved++;

            // Les lignes qui partagent un titre portent souvent les mêmes leçons : la copie qui arrive
            // devient un doublon de celle déjà là (Id le plus bas), et sa progression y est reportée.
            if (!lesson.IsPublished) continue;
            var existing = lessons.FirstOrDefault(l => l != lesson && l.ModuleId == destination.Id
                && l.IsPublished && l.Title == lesson.Title && LessonKind.Same(l.LessonType, lesson.LessonType));
            if (existing is null) continue;
            lesson.IsPublished = false;
            _tally.LessonsUnpublished++;
            merges.Add((lesson, existing));
        }

        return mainTargets;
    }

    private void UnpublishDuplicates(
        Dictionary<string, Module> targets, List<Lesson> lessons, List<(Lesson Duplicate, Lesson Kept)> merges)
    {
        foreach (var entry in map.Duplicates)
        {
            var moduleId = targets[entry.Module].Id;
            bool Matches(Lesson l, string title) =>
                l.ModuleId == moduleId && l.IsPublished && l.Title == title && LessonKind.Same(l.LessonType, entry.Type);

            var kept = lessons.FirstOrDefault(l => Matches(l, entry.Keep));
            // Base neuve : les seeds n'ont pas encore créé ces leçons.
            if (kept is null) continue;

            foreach (var duplicate in lessons.Where(l => l != kept && Matches(l, entry.Lesson)).ToList())
            {
                duplicate.IsPublished = false;
                _tally.LessonsUnpublished++;
                merges.Add((duplicate, kept));
            }
        }
    }

    // La progression est lue une fois puis suivie en mémoire : un report peut en suivre un autre
    // (copie de même titre -> leçon -> leçon gardée), et la base ne voit pas les changements en attente.
    private async Task MergeProgressAsync(List<(Lesson Duplicate, Lesson Kept)> merges)
    {
        if (merges.Count == 0) return;

        var ids = merges.SelectMany(m => new[] { m.Duplicate.Id, m.Kept.Id }).Distinct().ToList();
        var completions = await db.UserLessonCompletions.Where(c => ids.Contains(c.LessonId)).ToListAsync();
        var scores = await db.GameScores.Where(s => ids.Contains(s.LessonId)).ToListAsync();
        var quizzes = await db.Quizzes.Where(q => q.LessonId != null && ids.Contains(q.LessonId.Value)).ToListAsync();
        var redirects = new Dictionary<Guid, Guid>();

        foreach (var (duplicate, kept) in merges)
        {
            var keptId = kept.Id;
            while (redirects.TryGetValue(keptId, out var next)) keptId = next;
            if (keptId == duplicate.Id) continue;
            redirects[duplicate.Id] = keptId;

            foreach (var score in scores.Where(s => s.LessonId == duplicate.Id))
            {
                score.LessonId = keptId;
                _tally.ProgressRowsMoved++;
            }
            foreach (var quiz in quizzes.Where(q => q.LessonId == duplicate.Id))
            {
                quiz.LessonId = keptId;
                _tally.ProgressRowsMoved++;
            }

            foreach (var completion in completions.Where(c => c.LessonId == duplicate.Id).OrderBy(c => c.UserId).ToList())
            {
                // LessonId fait partie de la clé : on ne peut pas le modifier, on supprime puis on ajoute.
                completions.Remove(completion);
                db.UserLessonCompletions.Remove(completion);
                var existing = completions.FirstOrDefault(c => c.UserId == completion.UserId && c.LessonId == keptId);
                if (existing is not null)
                {
                    if (completion.XpEarned > existing.XpEarned
                        || (completion.XpEarned == existing.XpEarned && completion.CompletedAt < existing.CompletedAt))
                    {
                        existing.XpEarned = completion.XpEarned;
                        existing.CompletedAt = completion.CompletedAt;
                    }
                    _tally.CompletionsMerged++;
                }
                else
                {
                    var moved = new UserLessonCompletion
                    {
                        UserId = completion.UserId,
                        LessonId = keptId,
                        XpEarned = completion.XpEarned,
                        CompletedAt = completion.CompletedAt,
                    };
                    completions.Add(moved);
                    db.UserLessonCompletions.Add(moved);
                    _tally.ProgressRowsMoved++;
                }
            }
        }
    }

    private void Reorder(Dictionary<string, Module> targets, List<Lesson> lessons)
    {
        foreach (var module in targets.Values)
        {
            var ordered = lessons
                .Where(l => l.ModuleId == module.Id && l.IsPublished)
                .OrderBy(l => LessonKind.IsPhrases(l.LessonType) ? 1 : 0)
                .ThenBy(l => l.SortOrder)
                .ThenBy(l => l.Title, StringComparer.Ordinal)
                .ThenBy(l => l.Id);
            var number = 0;
            foreach (var lesson in ordered)
            {
                number++;
                if (lesson.SortOrder == number) continue;
                lesson.SortOrder = number;
                _tally.LessonsReordered++;
            }
        }
    }

    private async Task MoveBossVictoriesAsync(Dictionary<int, Module> mainTargets)
    {
        var moves = mainTargets
            .Where(p => p.Key != p.Value.Id)
            .ToDictionary(p => p.Key, p => p.Value.Id);
        if (moves.Count == 0) return;

        var moduleIds = moves.Keys.Concat(moves.Values).Distinct().ToList();
        var victories = await db.UserBossVictories.Where(v => moduleIds.Contains(v.ModuleId)).ToListAsync();
        var kept = victories
            .Where(v => !moves.ContainsKey(v.ModuleId))
            .ToDictionary(v => (v.UserId, v.ModuleId));

        foreach (var victory in victories.Where(v => moves.ContainsKey(v.ModuleId)).OrderBy(v => v.WonAt))
        {
            // ModuleId fait partie de la clé : supprimer puis ajouter.
            db.UserBossVictories.Remove(victory);
            var key = (victory.UserId, ModuleId: moves[victory.ModuleId]);
            if (kept.TryGetValue(key, out var existing))
            {
                if (victory.WonAt < existing.WonAt) existing.WonAt = victory.WonAt;
            }
            else
            {
                var moved = new UserBossVictory { UserId = key.UserId, ModuleId = key.ModuleId, WonAt = victory.WonAt };
                db.UserBossVictories.Add(moved);
                kept[key] = moved;
            }
            _tally.BossVictoriesMoved++;
        }
    }

    private async Task DeleteEmptiedModulesAsync(
        List<Module> modules, Dictionary<string, Module> targets, List<Lesson> lessons, Dictionary<int, Module> mainTargets)
    {
        // Les nouveaux ModuleId doivent être connus du suivi avant la suppression,
        // pour que la cascade n'emporte aucune leçon déplacée.
        db.ChangeTracker.DetectChanges();

        var targetIds = targets.Values.Select(m => m.Id).ToHashSet();
        var occupied = lessons.Select(l => l.ModuleId).ToHashSet();
        var emptied = modules.Where(m =>
            IsCurriculumTitle(m.Title) && !targetIds.Contains(m.Id) && !occupied.Contains(m.Id));

        foreach (var module in emptied)
        {
            // Un module vide dès le départ n'a pas de cible : le supprimer emporterait ses victoires.
            // On le masque seulement.
            if (!mainTargets.ContainsKey(module.Id) && await db.UserBossVictories.AnyAsync(v => v.ModuleId == module.Id))
            {
                if (!module.IsPublished) continue;
                module.IsPublished = false;
                _tally.ModulesUpdated++;
                Console.WriteLine($"[Curriculum] Module « {module.Title} » vide mais avec des victoires de boss : dépublié, pas supprimé");
                continue;
            }
            db.Modules.Remove(module);
            _tally.ModulesDeleted++;
        }
    }

    private sealed class Tally
    {
        public int ModulesCreated, ModulesUpdated, LessonsMoved, LessonsRenamed, LessonsReordered, LessonsUnpublished,
            ProgressRowsMoved, CompletionsMerged, BossVictoriesMoved, ModulesDeleted;

        public CurriculumReport ToReport() => new(
            ModulesCreated, ModulesUpdated, LessonsMoved, LessonsRenamed, LessonsReordered, LessonsUnpublished,
            ProgressRowsMoved, CompletionsMerged, BossVictoriesMoved, ModulesDeleted);
    }
}
