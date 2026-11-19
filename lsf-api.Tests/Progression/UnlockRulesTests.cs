using LsfApi.Features.Progression;

namespace LsfApi.Tests.Progression;

public class UnlockRulesTests
{
    [Fact]
    public void Unlocked_NoLessons_IsEmpty()
    {
        Assert.Empty(UnlockRules.Unlocked([]));
    }

    [Fact]
    public void Unlocked_NewUser_OnlyFirstLesson()
    {
        Assert.Equal([true, false, false], UnlockRules.Unlocked([0, 0, 0]));
    }

    [Fact]
    public void Unlocked_OneStarOpensNextLesson()
    {
        Assert.Equal([true, true, false], UnlockRules.Unlocked([1, 0, 0]));
    }

    [Fact]
    public void Unlocked_AllPlayed_AllOpen()
    {
        Assert.Equal([true, true, true], UnlockRules.Unlocked([3, 2, 1]));
    }

    [Fact]
    public void Unlocked_LessonAlreadyDone_StaysOpenEvenIfPreviousHasNoStar()
    {
        Assert.Equal([true, false, true], UnlockRules.Unlocked([0, 0, 1]));
    }

    [Fact]
    public void BossUnlocked_NoLessons_IsFalse()
    {
        Assert.False(UnlockRules.BossUnlocked([]));
    }

    [Fact]
    public void BossUnlocked_OneLessonWithoutStar_IsFalse()
    {
        Assert.False(UnlockRules.BossUnlocked([1, 0]));
    }

    [Fact]
    public void BossUnlocked_AllLessonsHaveStars_IsTrue()
    {
        Assert.True(UnlockRules.BossUnlocked([1, 3, 2]));
    }
}
