using LsfApi.Data.Curriculum;

namespace LsfApi.Tests.Curriculum;

public static class TestCurriculum
{
    public static CurriculumFile File { get; } = new(
        Themes:
        [
            new("t1", "Theme One"),
            new("t2", "Theme Two"),
        ],
        Modules:
        [
            new("alpha", "Alpha", "First module", "t1", 1),
            new("beta", "Beta", "Second module", "t1", 2),
            new("gamma", "Gamma", "Third module", "t2", 1),
            new("delta", "Delta", "Untouched target", "t2", 3),
        ],
        Sources:
        [
            // 0 : source entière vers alpha
            new("Old One", "alpha", null),
            // 1 : source éclatée vers beta et gamma
            new("Old Split", null,
            [
                new("Split A", "signs", "beta"),
                new("Split B", "signs", "gamma"),
                new("Split P", "phrases", "gamma"),
                // même titre qu'une leçon de Beta, comme « Les mots interrogatifs » dans bases-questions
                new("Same", "signs", "beta"),
            ]),
            // 2 : ancien titre conservé comme titre cible
            new("Beta", "beta", null),
        ],
        Renames:
        [
            new("Old One", "Hello old", "signs", "Hello"),
            new("Beta", "Same", "signs", "Beta · Same"),
        ],
        // Comme dans curriculum.json : clé du module cible et titres après renommage.
        Duplicates:
        [
            new("alpha", "Hello dup", "signs", "Hello"),
            // on garde la leçon arrivée, pas celle du titre conservé
            new("beta", "Beta · Same", "signs", "Same"),
        ]);

    public static CurriculumMap Map => new(File);
}
