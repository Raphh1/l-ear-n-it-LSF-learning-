using System.ComponentModel.DataAnnotations;

namespace LsfApi.Features.Scores;

public record SubmitScoreRequest(
    string GameType,
    Guid LessonId,
    int Score,
    [Range(0, 10000)] int? CorrectCount = null,
    [Range(0, 10000)] int? WrongCount = null,
    int? DurationSeconds = null
);

public record LeaderboardEntry(string Username, int Score, DateTime PlayedAt);

public record GlobalLeaderboardEntry(string Username, int TotalScore, int Rank);

public record GameRecordDto(string GameType, int Best);

public record GameSessionDto(
    string GameType,
    string LessonTitle,
    int Score,
    int? CorrectCount,
    int? WrongCount,
    int? DurationSeconds,
    DateTime PlayedAt
);
