using LsfApi.Data.Curriculum;

namespace LsfApi.Tests.Curriculum;

public class CurriculumMapTests
{
    private readonly CurriculumMap _map = TestCurriculum.Map;

    [Fact]
    public void Resolve_WholeSource_ReturnsTargetAndSameTitle()
    {
        var t = _map.Resolve("Old One", "Some lesson", "signs");

        Assert.NotNull(t);
        Assert.Equal("alpha", t.Module.Key);
        Assert.Equal("Some lesson", t.LessonTitle);
        Assert.Equal(0, t.SourceIndex);
    }

    [Fact]
    public void Resolve_SplitSource_ReturnsTargetOfThatLesson()
    {
        Assert.Equal("beta", _map.Resolve("Old Split", "Split A", "signs")!.Module.Key);
        Assert.Equal("gamma", _map.Resolve("Old Split", "Split B", "signs")!.Module.Key);
        Assert.Equal("gamma", _map.Resolve("Old Split", "Split P", "phrases")!.Module.Key);
    }

    [Fact]
    public void Resolve_AppliesRename()
    {
        var t = _map.Resolve("Old One", "Hello old", "signs");

        Assert.Equal("Hello", t!.LessonTitle);
    }

    [Fact]
    public void Resolve_UnknownModule_ReturnsNull()
    {
        Assert.Null(_map.Resolve("Nope", "Any", "signs"));
    }

    [Fact]
    public void Resolve_TargetTitle_ReturnsItself()
    {
        var t = _map.Resolve("Delta", "Any", "signs");

        Assert.Equal("delta", t!.Module.Key);
        Assert.Equal("Any", t.LessonTitle);
        Assert.Equal(3, t.SourceIndex);
    }

    [Fact]
    public void Resolve_SortKey_IsSourceIndexThenSeedOrder()
    {
        var t = _map.Resolve("Beta", "Any", "signs");

        Assert.Equal(2, t!.SourceIndex);
        Assert.Equal(2003, t.SortKey(3));
    }

    [Fact]
    public void SortOrderOf_FollowsArrayOrder()
    {
        Assert.Equal(20, _map.SortOrderOf(_map.ModuleByKey("beta")));
    }

    [Fact]
    public void IsRetiredTitle_FalseForKeptTitle()
    {
        Assert.False(_map.IsRetiredTitle("Beta"));
        Assert.True(_map.IsRetiredTitle("Old One"));
        Assert.True(_map.IsTargetTitle("Beta"));
    }
}
