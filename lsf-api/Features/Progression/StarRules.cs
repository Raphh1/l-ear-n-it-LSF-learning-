namespace LsfApi.Features.Progression;

public static class StarRules
{
    // Avant le lot 2, ces jeux envoyaient déjà un pourcentage comme score, sans compteurs
    private static readonly HashSet<string> PercentScoreGames = ["quiz", "inverse", "constructeur"];

    public static int? AccuracyPercent(string gameType, int score, int? correctCount, int? wrongCount)
    {
        if (correctCount is int correct && wrongCount is int wrong)
        {
            var total = correct + wrong;
            return total > 0 ? correct * 100 / total : null;
        }

        if (correctCount is null && wrongCount is null && PercentScoreGames.Contains(gameType))
            return Math.Clamp(score, 0, 100);

        return null;
    }

    public static int StarsForPercent(int percent) => percent switch
    {
        >= 100 => 3,
        >= 80 => 2,
        >= 50 => 1,
        _ => 0,
    };

    public static int BestStars(IEnumerable<int?> percents, bool completed)
    {
        var best = percents.Where(p => p.HasValue).Select(p => StarsForPercent(p!.Value)).DefaultIfEmpty(0).Max();
        return completed ? Math.Max(best, 1) : best;
    }
}
