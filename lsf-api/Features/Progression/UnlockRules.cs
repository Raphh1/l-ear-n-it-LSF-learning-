namespace LsfApi.Features.Progression;

public static class UnlockRules
{
    // Une leçon déjà jouée reste ouverte : avant le lot 2 tout était ouvert,
    // personne ne doit perdre l'accès à ce qu'il a déjà fait
    public static IReadOnlyList<bool> Unlocked(IReadOnlyList<int> starsInOrder) =>
        starsInOrder.Select((stars, i) => i == 0 || starsInOrder[i - 1] >= 1 || stars >= 1).ToList();

    public static bool BossUnlocked(IReadOnlyList<int> starsInOrder) =>
        starsInOrder.Count > 0 && starsInOrder.All(s => s >= 1);
}
