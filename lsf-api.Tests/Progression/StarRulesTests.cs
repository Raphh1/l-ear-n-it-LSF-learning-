using LsfApi.Features.Progression;

namespace LsfApi.Tests.Progression;

public class StarRulesTests
{
    [Theory]
    [InlineData(0, 0)]
    [InlineData(49, 0)]
    [InlineData(50, 1)]
    [InlineData(79, 1)]
    [InlineData(80, 2)]
    [InlineData(99, 2)]
    [InlineData(100, 3)]
    public void StarsForPercent_Thresholds(int percent, int expected)
    {
        Assert.Equal(expected, StarRules.StarsForPercent(percent));
    }

    [Theory]
    [InlineData("vitesse", 22, 4, 1, 80)]
    [InlineData("quiz", 91, 1, 1, 50)]
    [InlineData("quiz", 0, 2, 1, 66)]
    public void AccuracyPercent_UsesCountsFirst(string game, int score, int correct, int wrong, int expected)
    {
        Assert.Equal(expected, StarRules.AccuracyPercent(game, score, correct, wrong));
    }

    [Fact]
    public void AccuracyPercent_NoAnswers_IsNull()
    {
        Assert.Null(StarRules.AccuracyPercent("quiz", 0, 0, 0));
    }

    [Theory]
    [InlineData("quiz", 91, 91)]
    [InlineData("inverse", 100, 100)]
    [InlineData("constructeur", 120, 100)]
    [InlineData("quiz", -5, 0)]
    public void AccuracyPercent_PercentGamesWithoutCounts_UseScore(string game, int score, int expected)
    {
        Assert.Equal(expected, StarRules.AccuracyPercent(game, score, null, null));
    }

    [Theory]
    [InlineData("vitesse", 22)]
    [InlineData("survie", 7)]
    [InlineData("memoire", 8)]
    public void AccuracyPercent_PointGamesWithoutCounts_IsNull(string game, int score)
    {
        Assert.Null(StarRules.AccuracyPercent(game, score, null, null));
    }

    [Fact]
    public void AccuracyPercent_OneCountMissing_IsNull()
    {
        Assert.Null(StarRules.AccuracyPercent("vitesse", 22, 3, null));
    }

    [Fact]
    public void BestStars_KeepsBest()
    {
        Assert.Equal(3, StarRules.BestStars([50, 100, null], completed: false));
    }

    [Fact]
    public void BestStars_NothingUsable_IsZero()
    {
        Assert.Equal(0, StarRules.BestStars([null], completed: false));
    }

    [Theory]
    [InlineData(new int[0], 1)]
    [InlineData(new[] { 30 }, 1)]
    [InlineData(new[] { 85 }, 2)]
    public void BestStars_CompletedLessonHasAtLeastOneStar(int[] percents, int expected)
    {
        Assert.Equal(expected, StarRules.BestStars(percents.Select(p => (int?)p), completed: true));
    }
}
