using LsfApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace LsfApi.Data.Curriculum;

public record SeededLesson(Lesson Lesson, bool Created);

// Range les leçons lues dans les fichiers de seed historiques dans les modules du découpage.
public sealed class CurriculumSeeding(AppDbContext db, CurriculumMap map)
{
    private readonly Dictionary<string, Module> _modules = new();
    // Les leçons créées ici ne sont enregistrées que par le seeder appelant : on les suit en mémoire.
    private readonly Dictionary<int, List<Lesson>> _lessons = new();

    public bool Knows(string moduleTitle) => map.IsRetiredTitle(moduleTitle) || map.IsTargetTitle(moduleTitle);

    // null : la leçon n'est pas rangée par le découpage, le seeder garde son comportement d'avant.
    public async Task<SeededLesson?> FindOrCreateLessonAsync(
        string moduleTitle, string lessonTitle, string? lessonType, int originalSortOrder, string? description, int xpReward)
    {
        lessonType = LessonKind.Normalize(lessonType);
        var target = map.Resolve(moduleTitle, lessonTitle, lessonType);
        if (target is null) return null;

        var module = await ModuleAsync(target.Module);
        var lessons = await LessonsAsync(module.Id);

        // Après migration, une copie dépubliée peut porter le même titre : on complète la leçon publiée.
        // Une leçon dépubliée n'est jamais recréée, sinon la migration suivante la dépublierait à nouveau.
        var existing = lessons
            .Where(l => l.Title == target.LessonTitle && LessonKind.Same(l.LessonType, lessonType))
            .OrderByDescending(l => l.IsPublished)
            .ThenBy(l => l.Id)
            .FirstOrDefault();
        if (existing is not null) return new SeededLesson(existing, false);

        var lesson = new Lesson
        {
            Id = Guid.NewGuid(),
            ModuleId = module.Id,
            Title = target.LessonTitle,
            Description = description,
            SortOrder = target.SortKey(originalSortOrder),
            XpReward = xpReward,
            LessonType = lessonType,
            IsPublished = true,
        };
        db.Lessons.Add(lesson);
        lessons.Add(lesson);
        return new SeededLesson(lesson, true);
    }

    private async Task<Module> ModuleAsync(CurriculumModule target)
    {
        if (_modules.TryGetValue(target.Key, out var cached)) return cached;

        // Même choix que la migration quand plusieurs lignes portent le titre : la plus ancienne.
        var module = (await db.Modules.Where(m => m.Title == target.Title).ToListAsync()).MinBy(m => m.Id);
        if (module is null)
        {
            module = new Module
            {
                Title = target.Title,
                Description = target.Description,
                Theme = target.Theme,
                Level = target.Level,
                SortOrder = map.SortOrderOf(target),
                IsPublished = true,
            };
            db.Modules.Add(module);
            await db.SaveChangesAsync();
        }
        return _modules[target.Key] = module;
    }

    private async Task<List<Lesson>> LessonsAsync(int moduleId)
    {
        if (!_lessons.TryGetValue(moduleId, out var lessons))
        {
            // Tri en mémoire, comme la migration : l'ordre des Guid diffère entre Postgres et .NET.
            lessons = (await db.Lessons.Where(l => l.ModuleId == moduleId).ToListAsync()).OrderBy(l => l.Id).ToList();
            _lessons[moduleId] = lessons;
        }
        return lessons;
    }
}
