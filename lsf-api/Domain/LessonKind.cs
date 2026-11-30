namespace LsfApi.Domain;

public static class LessonKind
{
    public const string Signs = "signs";
    public const string Phrases = "phrases";

    // Les leçons antérieures à la migration AddPhrases ont reçu '' (défaut de la colonne) : ce sont des leçons de signes.
    public static string Normalize(string? type) => type == Phrases ? Phrases : Signs;

    public static bool IsPhrases(string? type) => type == Phrases;

    public static bool Same(string? a, string? b) => Normalize(a) == Normalize(b);
}
