using LsfApi.Data;
using LsfApi.Domain;

namespace LsfApi.Tests.Helpers;

// Module 1 : leçons publiées A, B, C et une leçon D non publiée glissée entre A et B.
// Module 2 : publié, sans leçon.
public class ProgressionSeed
{
    public AppDbContext Db { get; } = DbHelper.CreateDb();
    public Guid UserId { get; } = Guid.NewGuid();
    public Guid OtherUserId { get; } = Guid.NewGuid();
    public Guid A { get; } = Guid.NewGuid();
    public Guid B { get; } = Guid.NewGuid();
    public Guid C { get; } = Guid.NewGuid();
    public Guid D { get; } = Guid.NewGuid();

    public ProgressionSeed()
    {
        Db.Users.Add(new User { Id = UserId, Email = "u@test.com", Username = "user" });
        Db.Users.Add(new User { Id = OtherUserId, Email = "o@test.com", Username = "other" });
        Db.Modules.Add(new Module { Id = 1, Title = "Alphabet", SortOrder = 1, IsPublished = true });
        Db.Modules.Add(new Module { Id = 2, Title = "Vide", SortOrder = 2, IsPublished = true });
        Db.Lessons.Add(new Lesson { Id = A, ModuleId = 1, Title = "A", SortOrder = 1, IsPublished = true });
        Db.Lessons.Add(new Lesson { Id = D, ModuleId = 1, Title = "D", SortOrder = 2, IsPublished = false });
        Db.Lessons.Add(new Lesson { Id = B, ModuleId = 1, Title = "B", SortOrder = 2, IsPublished = true });
        Db.Lessons.Add(new Lesson { Id = C, ModuleId = 1, Title = "C", SortOrder = 3, IsPublished = true });
        Db.SaveChanges();
    }

    public ProgressionSeed Score(Guid lessonId, string game, int score, int? correct = null, int? wrong = null, Guid? userId = null)
    {
        Db.GameScores.Add(new GameScore
        {
            Id = Guid.NewGuid(),
            UserId = userId ?? UserId,
            LessonId = lessonId,
            GameType = game,
            Score = score,
            CorrectCount = correct,
            WrongCount = wrong,
        });
        Db.SaveChanges();
        return this;
    }

    public ProgressionSeed Completed(Guid lessonId)
    {
        Db.UserLessonCompletions.Add(new UserLessonCompletion { UserId = UserId, LessonId = lessonId });
        Db.SaveChanges();
        return this;
    }
}
