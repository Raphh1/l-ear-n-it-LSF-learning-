using LsfApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Data.Curriculum;

public record CurriculumReport(
    int ModulesCreated, int ModulesUpdated, int LessonsMoved, int LessonsReordered, int LessonsUnpublished,
    int ProgressRowsMoved, int CompletionsMerged, int BossVictoriesMoved, int ModulesDeleted)
{
    public bool IsEmpty =>
        ModulesCreated == 0 && ModulesUpdated == 0 && LessonsMoved == 0 && LessonsReordered == 0
        && LessonsUnpublished == 0 && ProgressRowsMoved == 0 && CompletionsMerged == 0
        && BossVictoriesMoved == 0 && ModulesDeleted == 0;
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

        var lessons = await db.Lessons.ToListAsync();
        var mainTargets = MoveLessons(modules, targets, lessons);
        // Doublons avant la numérotation : sinon la leçon dépubliée laisse un trou
        // que le passage suivant comblerait (migration non rejouable sans effet).
        await MergeDuplicatesAsync(targets, lessons);
        Reorder(targets, lessons);
        await MoveBossVictoriesAsync(mainTargets);
        await DeleteEmptiedModulesAsync(modules, targets, lessons, mainTargets);
        await db.SaveChangesAsync();

        return _tally.ToReport();
    }

    private bool IsCurriculumTitle(string title) => map.IsRetiredTitle(title) || map.IsTargetTitle(title);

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
    private Dictionary<int, Module> MoveLessons(List<Module> modules, Dictionary<string, Module> targets, List<Lesson> lessons)
    {
        var targetIds = targets.Values.Select(m => m.Id).ToHashSet();
        var lessonsByModule = lessons.ToLookup(l => l.ModuleId);
        var mainTargets = new Dictionary<int, Module>();
        var inPlace = new List<(Lesson Lesson, LessonTarget Target)>();
        var receiving = new HashSet<int>();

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
                lesson.Title = target.LessonTitle;
                var destination = targets[target.Module.Key];
                if (destination.Id == old.Id)
                {
                    inPlace.Add((lesson, target));
                    continue;
                }

                lesson.ModuleId = destination.Id;
                lesson.SortOrder = target.SortKey(lesson.SortOrder);
                receiving.Add(destination.Id);
                _tally.LessonsMoved++;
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

        // Les leçons déjà chez elles ne prennent leur clé de source que si le module en reçoit d'autres :
        // une fois tout en place, plus rien n'arrive et la numérotation 1..n n'est plus touchée.
        foreach (var (lesson, target) in inPlace.Where(p => receiving.Contains(p.Lesson.ModuleId)))
            lesson.SortOrder = target.SortKey(lesson.SortOrder);

        return mainTargets;
    }

    private async Task MergeDuplicatesAsync(Dictionary<string, Module> targets, List<Lesson> lessons)
    {
        foreach (var entry in map.Duplicates)
        {
            var moduleId = targets[entry.Module].Id;
            Lesson? Find(string title) => lessons.FirstOrDefault(l =>
                l.ModuleId == moduleId && l.Title == title && l.LessonType == entry.Type);
            var duplicate = Find(entry.Lesson);
            var kept = Find(entry.Keep);
            // Base neuve : les seeds n'ont pas encore créé ces leçons.
            if (duplicate is null || kept is null) continue;

            if (duplicate.IsPublished)
            {
                duplicate.IsPublished = false;
                _tally.LessonsUnpublished++;
            }

            foreach (var score in await db.GameScores.Where(s => s.LessonId == duplicate.Id).ToListAsync())
            {
                score.LessonId = kept.Id;
                _tally.ProgressRowsMoved++;
            }
            foreach (var quiz in await db.Quizzes.Where(q => q.LessonId == duplicate.Id).ToListAsync())
            {
                quiz.LessonId = kept.Id;
                _tally.ProgressRowsMoved++;
            }

            var keptCompletions = await db.UserLessonCompletions
                .Where(c => c.LessonId == kept.Id)
                .ToDictionaryAsync(c => c.UserId);
            var duplicateCompletions = await db.UserLessonCompletions
                .Where(c => c.LessonId == duplicate.Id)
                .ToListAsync();
            foreach (var completion in duplicateCompletions)
            {
                // LessonId fait partie de la clé : on ne peut pas le modifier, on supprime puis on ajoute.
                db.UserLessonCompletions.Remove(completion);
                if (keptCompletions.TryGetValue(completion.UserId, out var existing))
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
                    db.UserLessonCompletions.Add(new UserLessonCompletion
                    {
                        UserId = completion.UserId,
                        LessonId = kept.Id,
                        XpEarned = completion.XpEarned,
                        CompletedAt = completion.CompletedAt,
                    });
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
                .OrderBy(l => l.LessonType == "signs" ? 0 : 1)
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
            // Un module vide dès le départ n'a pas de cible : la suppression emporterait ses victoires.
            if (!mainTargets.ContainsKey(module.Id) && await db.UserBossVictories.AnyAsync(v => v.ModuleId == module.Id))
            {
                Console.WriteLine($"[Curriculum] Module « {module.Title} » vide mais avec des victoires de boss : conservé");
                continue;
            }
            db.Modules.Remove(module);
            _tally.ModulesDeleted++;
        }
    }

    private sealed class Tally
    {
        public int ModulesCreated, ModulesUpdated, LessonsMoved, LessonsReordered, LessonsUnpublished,
            ProgressRowsMoved, CompletionsMerged, BossVictoriesMoved, ModulesDeleted;

        public CurriculumReport ToReport() => new(
            ModulesCreated, ModulesUpdated, LessonsMoved, LessonsReordered, LessonsUnpublished,
            ProgressRowsMoved, CompletionsMerged, BossVictoriesMoved, ModulesDeleted);
    }
}
