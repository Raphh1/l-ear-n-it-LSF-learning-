namespace LsfApi.Domain;

// Une ligne par module dont l'utilisateur a battu le boss (la première victoire seulement)
public class UserBossVictory
{
    public Guid UserId { get; set; }
    public int ModuleId { get; set; }
    public DateTime WonAt { get; set; } = DateTime.UtcNow;

    public User? User { get; set; }
    public Module? Module { get; set; }
}
