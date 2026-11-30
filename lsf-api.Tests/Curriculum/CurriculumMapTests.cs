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

    [Theory]
    [InlineData("")]
    [InlineData(null)]
    public void Resolve_SplitSource_TreatsEmptyTypeAsSigns(string? type)
    {
        Assert.Equal("beta", _map.Resolve("Old Split", "Split A", type)!.Module.Key);
        Assert.Equal("gamma", _map.Resolve("Old Split", "Split B", type)!.Module.Key);
        Assert.Null(_map.Resolve("Old Split", "Split P", type));
    }

    [Fact]
    public void Resolve_EmptyType_AppliesSignsRename()
    {
        Assert.Equal("Hello", _map.Resolve("Old One", "Hello old", "")!.LessonTitle);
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
        Assert.Equal(-1, t.SourceIndex);
        Assert.Equal(3, t.SortKey(3));
    }

    [Fact]
    public void Resolve_SortKey_PutsModuleOwnLessonsFirstThenSourceOrder()
    {
        var own = _map.Resolve("Beta", "Any", "signs");
        var fromOldOne = _map.Resolve("Old One", "Any", "signs");
        var fromOldSplit = _map.Resolve("Old Split", "Split A", "signs");

        Assert.Equal(-1, own!.SourceIndex);
        Assert.Equal(3, own.SortKey(3));
        Assert.Equal(1003, fromOldOne!.SortKey(3));
        Assert.Equal(2003, fromOldSplit!.SortKey(3));
    }

    [Fact]
    public void SortOrderOf_FollowsArrayOrder()
    {
        Assert.Equal(20, _map.SortOrderOf(_map.ModuleByKey("beta")));
    }

    [Fact]
    public void Load_RealFile_Has16ThemesAnd97ModulesResolvingToThemselves()
    {
        var map = CurriculumMap.Load(Path.Combine(AppContext.BaseDirectory, "Data", "curriculum.json"));

        Assert.Equal(16, map.Themes.Count);
        Assert.Equal(97, map.Modules.Count);
        var themes = map.Themes.Select(t => t.Slug).ToHashSet();
        Assert.All(map.Modules, m =>
        {
            Assert.Contains(m.Theme, themes);
            Assert.Equal(m.Key, map.Resolve(m.Title, "Any", "signs")?.Module.Key);
        });
    }

    [Fact]
    public void IsRetiredTitle_FalseForKeptTitle()
    {
        Assert.False(_map.IsRetiredTitle("Beta"));
        Assert.True(_map.IsRetiredTitle("Old One"));
        Assert.True(_map.IsTargetTitle("Beta"));
    }
}
