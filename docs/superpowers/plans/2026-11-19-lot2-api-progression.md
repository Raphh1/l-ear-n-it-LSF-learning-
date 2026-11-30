# Lot 2 : API de progression (étoiles, déblocage, boss) — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** calculer les étoiles de chaque leçon, l'état ouvert ou verrouillé et la disponibilité du boss, et les exposer dans les endpoints modules et leçons (ticket #7).

**Architecture :** deux classes de règles pures et testables (`StarRules`, `UnlockRules`) dans `Features/Progression/`, un `ProgressionService` qui lit les `GameScore` et les `UserLessonCompletion` et applique ces règles, puis `ModuleService` et `LessonService` qui ajoutent un champ `Progress` (null pour un visiteur) à leurs DTO. Côté front, les jeux envoient enfin le nombre de bonnes et de mauvaises réponses : aujourd'hui aucune partie ne les transmet.

**Tech Stack :** ASP.NET Core 8, EF Core 8 (InMemory pour les tests), xUnit ; Next.js + Vitest côté front.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 2, 5 et 6).

## Global Constraints

- Étoiles : 1 étoile à partir de 50 % de bonnes réponses, 2 à partir de 80 %, 3 à 100 %. On garde le meilleur résultat, tous modes de jeu confondus.
- Précision = `CorrectCount / (CorrectCount + WrongCount)`, calculée côté API à partir des `GameScore` existants. Pas de nouvelle table, pas de migration.
- Une leçon marquée terminée (`UserLessonCompletion`) vaut au moins 1 étoile.
- Déblocage : la première leçon de chaque module est ouverte ; la leçon N+1 s'ouvre quand la leçon N a au moins 1 étoile ; tous les modules restent ouverts.
- Boss : ouvert quand toutes les leçons du module ont au moins 1 étoile.
- Anti-objectif : ne jamais bloquer un utilisateur existant hors d'une leçon qu'il avait déjà faite.
- Le verrouillage est indicatif : l'API ne refuse aucun score sur une leçon verrouillée.
- Visiteur non connecté : accès inchangé, `Progress` vaut `null` et le front n'affiche ni étoile ni cadenas.
- Leçons de phrases : mêmes règles (scores du Constructeur). Défi du jour et révision SRS : pas d'étoiles.
- Seules les leçons publiées (`IsPublished`) comptent, triées par `SortOrder`.
- Architecture existante : un dossier par feature, contrôleur fin, service, DTO en `record`. Fichiers courts.
- Commandes API depuis Git Bash : `MSYS_NO_PATHCONV=1 wsl bash -lc "cd ~/l-ear-n-it-LSF-learning- && <commande>"`. Commandes front : `wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && <commande>"`.
- Branche `feat/7-api-progression`, créée depuis `feat/6-socle-visuel`.

## Review Focus

1. **Utilisateur existant qui a fait la leçon 3 sans la leçon 2** (tout était ouvert avant) : la leçon 3 reste ouverte parce qu'elle a elle-même au moins 1 étoile → test dans la tâche 2.
2. **Parties anciennes sans compteurs** : `quiz`, `inverse` et `constructeur` envoyaient un pourcentage comme score, qui sert de précision ; `vitesse`, `survie` et `memoire` envoyaient des points, qui ne donnent pas d'étoile. Pas de plantage → tests dans la tâche 1.
3. **Partie à 0 bonne et 0 mauvaise réponse** : pas de division par zéro, pas d'étoile → test dans la tâche 1.
4. **Visiteur** : `GET /api/modules`, `/api/modules/{id}` et `/api/lessons/{id}` répondent comme avant, avec `Progress = null` → tests dans la tâche 4.
5. **Scores d'un autre utilisateur ou leçon non publiée** : ils ne comptent pas, et une leçon non publiée ne casse pas la chaîne de déblocage → tests dans la tâche 3.

---

### Task 1 : règles des étoiles

**Files :**
- Create : `lsf-api/Features/Progression/StarRules.cs`
- Test : `lsf-api.Tests/Progression/StarRulesTests.cs`

**Interfaces :**
- Produces :
  - `static int? StarRules.AccuracyPercent(string gameType, int score, int? correctCount, int? wrongCount)` : précision en pourcentage entier, arrondi vers le bas ; `null` si la partie ne permet pas de la calculer.
  - `static int StarRules.StarsForPercent(int percent)` : de 0 à 3.
  - `static int StarRules.BestStars(IEnumerable<int?> percents, bool completed)` : de 0 à 3.

- [ ] **Step 1 : écrire les tests**

`[Theory]` sur `StarsForPercent` : 0 → 0, 49 → 0, 50 → 1, 79 → 1, 80 → 2, 99 → 2, 100 → 3.

`AccuracyPercent` :
- `("vitesse", 22, 4, 1)` → 80 ; `("quiz", 91, 1, 1)` → 50 (les compteurs passent avant le score) ; `("quiz", 0, 2, 1)` → 66 (arrondi vers le bas).
- `("quiz", 0, 0, 0)` → `null` (Review Focus 3).
- Sans compteurs : `("quiz", 91, null, null)` → 91 ; `("inverse", 100, null, null)` → 100 ; `("constructeur", 120, null, null)` → 100 (borné) ; `("quiz", -5, null, null)` → 0 (borné).
- Sans compteurs, jeux à points : `("vitesse", 22, null, null)`, `("survie", 7, null, null)` et `("memoire", 8, null, null)` → `null` (Review Focus 2).
- Un seul compteur renseigné (`("vitesse", 22, 3, null)`) → `null`.

`BestStars` : `([50, 100, null], false)` → 3 ; `([null], false)` → 0 ; `([], true)` → 1 ; `([30], true)` → 1 ; `([85], true)` → 2.

- [ ] **Step 2 : lancer les tests et les voir échouer**

Run : `dotnet test lsf-api.Tests --filter "FullyQualifiedName~StarRules"`
Attendu : échec de compilation, `StarRules` n'existe pas.

- [ ] **Step 3 : écrire `StarRules`**

Les jeux dont le score est un pourcentage sont `quiz`, `inverse` et `constructeur` (constante privée). Comparaisons en entiers (`correct * 100 / total`) pour que 4 sur 5 donne bien 80.

- [ ] **Step 4 : relancer les tests**

Run : même commande. Attendu : tous verts.

- [ ] **Step 5 : commit**

```bash
git add lsf-api/Features/Progression/StarRules.cs lsf-api.Tests/Progression/StarRulesTests.cs
git commit -m "feat(api): règles de calcul des étoiles par leçon" -m "Refs #7"
```

### Task 2 : règles de déblocage et du boss

**Files :**
- Create : `lsf-api/Features/Progression/UnlockRules.cs`
- Test : `lsf-api.Tests/Progression/UnlockRulesTests.cs`

**Interfaces :**
- Produces :
  - `static IReadOnlyList<bool> UnlockRules.Unlocked(IReadOnlyList<int> starsInOrder)` : une valeur par leçon, dans le même ordre.
  - `static bool UnlockRules.BossUnlocked(IReadOnlyList<int> starsInOrder)`.

- [ ] **Step 1 : écrire les tests**

`Unlocked` :
- `[]` → `[]`.
- `[0, 0, 0]` → `[true, false, false]`.
- `[1, 0, 0]` → `[true, true, false]`.
- `[3, 2, 1]` → `[true, true, true]`.
- `[0, 0, 1]` → `[true, false, true]` : la leçon 3 a été faite sans la leçon 2, elle reste ouverte (Review Focus 1).

`BossUnlocked` : `[]` → false ; `[1, 0]` → false ; `[1, 3, 2]` → true.

- [ ] **Step 2 : lancer les tests et les voir échouer**

Run : `dotnet test lsf-api.Tests --filter "FullyQualifiedName~UnlockRules"`
Attendu : échec de compilation.

- [ ] **Step 3 : écrire `UnlockRules`**

Une leçon est ouverte si c'est la première, si la précédente a au moins 1 étoile, ou si elle a elle-même au moins 1 étoile.

- [ ] **Step 4 : relancer les tests**

Attendu : tous verts.

- [ ] **Step 5 : commit**

```bash
git add lsf-api/Features/Progression/UnlockRules.cs lsf-api.Tests/Progression/UnlockRulesTests.cs
git commit -m "feat(api): règles de déblocage des leçons et du boss" -m "Refs #7"
```

### Task 3 : service de progression

**Files :**
- Create : `lsf-api/Features/Progression/ProgressionDtos.cs`, `lsf-api/Features/Progression/ProgressionService.cs`
- Modify : `lsf-api/Program.cs` (enregistrement `AddScoped<ProgressionService>()`, à côté des autres services)
- Test : `lsf-api.Tests/Progression/ProgressionServiceTests.cs`

**Interfaces :**
- Consumes : `StarRules.AccuracyPercent`, `StarRules.BestStars`, `UnlockRules.Unlocked`, `UnlockRules.BossUnlocked`.
- Produces (namespace `LsfApi.Features.Progression`) :
  - `record LessonProgressDto(int Stars, bool IsUnlocked)`
  - `record ModuleProgressDto(int StarsEarned, int StarsMax, bool BossUnlocked)`
  - `record ModuleProgression(ModuleProgressDto Module, IReadOnlyDictionary<Guid, LessonProgressDto> Lessons)`
  - `ProgressionService(AppDbContext db)`, méthode `Task<IReadOnlyDictionary<int, ModuleProgression>> ComputeAsync(Guid userId, int? moduleId = null)` : une entrée par module publié (ou seulement `moduleId`), avec les leçons publiées. `StarsMax` = 3 × nombre de leçons publiées.

- [ ] **Step 1 : écrire les tests**

Jeu de données : un module 1 publié avec trois leçons publiées A (SortOrder 1), B (2), C (3) et une leçon D non publiée (SortOrder 2) ; un module 2 publié sans leçon ; deux utilisateurs.

- `Compute_NewUser_FirstLessonOpenOnly` : aucune partie → A `(0, true)`, B `(0, false)`, C `(0, false)`, module 1 `(0, 9, false)`.
- `Compute_UsesBestScoreAcrossGames` : parties sur A `quiz` 6/4 et `vitesse` 10/0 → A a 3 étoiles, B ouverte.
- `Compute_CompletionGivesOneStar` : `UserLessonCompletion` sur A, aucune partie → A 1 étoile, B ouverte.
- `Compute_OldScoresWithoutCounts` : `quiz` score 91 sans compteurs sur A → 2 étoiles ; `vitesse` score 22 sans compteurs sur B → 0 étoile.
- `Compute_IgnoresOtherUsersScores` : l'autre utilisateur a 10/0 sur A → A garde 0 étoile pour le premier (Review Focus 5).
- `Compute_UnpublishedLessonIgnored` : D n'apparaît pas dans `Lessons` ; avec 1 étoile sur A, B est ouverte (D ne s'intercale pas) (Review Focus 5).
- `Compute_BossUnlockedWhenAllLessonsHaveStars` : 1 étoile sur A, B et C → `BossUnlocked` vrai, `StarsEarned` 3.
- `Compute_EmptyModule` : module 2 → `(0, 0, false)`, `Lessons` vide.
- `Compute_FilterByModule` : `ComputeAsync(user, 2)` ne renvoie que la clé 2.

- [ ] **Step 2 : lancer les tests et les voir échouer**

Run : `dotnet test lsf-api.Tests --filter "FullyQualifiedName~ProgressionService"`
Attendu : échec de compilation.

- [ ] **Step 3 : écrire les DTO et le service**

Trois requêtes : les leçons publiées des modules publiés (`Id`, `ModuleId`, `SortOrder`), les parties de l'utilisateur sur ces leçons (`LessonId`, `GameType`, `Score`, `CorrectCount`, `WrongCount`), les leçons terminées de l'utilisateur. Le calcul se fait ensuite en mémoire avec `StarRules` et `UnlockRules`.

- [ ] **Step 4 : relancer les tests**

Attendu : tous verts.

- [ ] **Step 5 : commit**

```bash
git add lsf-api/Features/Progression lsf-api/Program.cs lsf-api.Tests/Progression/ProgressionServiceTests.cs
git commit -m "feat(api): service de progression (étoiles, déblocage, boss)" -m "Refs #7"
```

### Task 4 : exposer la progression dans les endpoints modules et leçons

**Files :**
- Create : `lsf-api/Common/ClaimsPrincipalExtensions.cs`
- Modify : `lsf-api/Features/Modules/ModuleDtos.cs`, `ModuleService.cs`, `ModuleController.cs` ; `lsf-api/Features/Lessons/LessonDtos.cs`, `LessonService.cs`, `LessonController.cs`
- Test : `lsf-api.Tests/Modules/ModuleServiceTests.cs`, `lsf-api.Tests/Lessons/LessonServiceTests.cs`

**Interfaces :**
- Consumes : `ProgressionService.ComputeAsync`, `LessonProgressDto`, `ModuleProgressDto`.
- Produces :
  - `static Guid? ClaimsPrincipalExtensions.GetUserIdOrNull(this ClaimsPrincipal user)` (claim `NameIdentifier`, `Guid.TryParse`).
  - Dernier paramètre ajouté aux records : `ModuleDto(…, ModuleProgressDto? Progress)`, `ModuleDetailDto(…, ModuleProgressDto? Progress)`, `LessonSummaryDto(…, LessonProgressDto? Progress)`, `LessonDetailDto(…, LessonProgressDto? Progress)`.
  - `ModuleService(AppDbContext db, ProgressionService progression)` : `GetAllAsync(Guid? userId)`, `GetByIdAsync(int id, Guid? userId)`.
  - `LessonService(AppDbContext db, ProgressionService progression)` : `GetByIdAsync(Guid id, Guid? userId)`.
  - JSON : champ `progress` (camelCase), `null` pour un visiteur.

- [ ] **Step 1 : écrire les tests**

Même jeu de données que la tâche 3 (module 1 : A, B, C ; 1 étoile sur A pour l'utilisateur).

`ModuleServiceTests` :
- `GetAll_Visitor_ProgressIsNull` : `GetAllAsync(null)` → chaque `Progress` est `null`, les autres champs sont inchangés (`LessonCount` 3).
- `GetAll_User_HasModuleProgress` : module 1 → `Progress` `(1, 9, false)`.
- `GetById_User_LessonsHaveStarsAndLocks` : A `(1, true)`, B `(0, true)`, C `(0, false)`, module `(1, 9, false)`.
- `GetById_Visitor_LessonsProgressIsNull`.

`LessonServiceTests` :
- `GetById_User_HasLessonProgress` : C → `Progress` `(0, false)`.
- `GetById_Visitor_ProgressIsNull`.

- [ ] **Step 2 : lancer les tests et les voir échouer**

Run : `dotnet test lsf-api.Tests --filter "FullyQualifiedName~ModuleService|FullyQualifiedName~LessonService"`
Attendu : échec de compilation (signatures).

- [ ] **Step 3 : modifier DTO, services et contrôleurs**

Une projection EF ne peut pas omettre un paramètre optionnel : les `Select` passent `null` pour `Progress`, puis le service complète avec `with { Progress = … }` après le chargement, seulement si `userId` n'est pas null. Les contrôleurs passent `User.GetUserIdOrNull()`. Les endpoints restent publics.

- [ ] **Step 4 : relancer ces tests, puis toute la suite API**

Run : `dotnet test lsf-api.Tests`
Attendu : tout vert.

- [ ] **Step 5 : commit**

```bash
git add lsf-api/Common/ClaimsPrincipalExtensions.cs lsf-api/Features/Modules lsf-api/Features/Lessons lsf-api.Tests/Modules lsf-api.Tests/Lessons
git commit -m "feat(api): étoiles, cadenas et boss dans les endpoints modules et leçons" -m "Refs #7"
```

### Task 5 : les jeux envoient leurs bonnes et mauvaises réponses

**Files :**
- Modify : `lsf-api/Features/Scores/ScoreDtos.cs` (validation des compteurs)
- Modify : `lsf-web/src/lib/api/scores.ts`, `lsf-web/src/lib/types.ts`
- Modify : les pages de jeu qui appellent `scoresApi.submit` (`app/quiz/[lessonId]`, `app/jeux/quiz/[lessonId]` si elle existe, `app/jeux/inverse/[lessonId]`, `app/jeux/vitesse/[lessonId]`, `app/jeux/survie/[lessonId]`, `app/jeux/memoire/[lessonId]`, `app/jeux/constructeur/[lessonId]`)
- Modify : `CHANGELOG.md`
- Test : `lsf-web/src/test/lib/api/scores.test.ts`

**Interfaces :**
- Produces :
  - `scoresApi.submit(gameType: string, lessonId: string, score: number, counts?: { correctCount: number; wrongCount: number })` : le corps JSON contient `correctCount` et `wrongCount` quand `counts` est fourni.
  - Types front : `LessonProgress { stars: number; isUnlocked: boolean }`, `ModuleProgress { starsEarned: number; starsMax: number; bossUnlocked: boolean }`, et `progress?: … | null` sur les types de module, de résumé de leçon et de détail de leçon.

Compteurs envoyés par chaque jeu :

| Jeu | `correctCount` | `wrongCount` |
|---|---|---|
| quiz | bonnes réponses | questions − bonnes réponses |
| inverse | bonnes réponses | questions − bonnes réponses |
| constructeur | phrases réussies | phrases − phrases réussies |
| vitesse | réponses justes | réponses fausses (dans `attemptsRef`) |
| survie | `score` | vies perdues |
| memoire | paires trouvées | coups − paires trouvées |

- [ ] **Step 1 : test du client**

`scores.test.ts` : `api.post` est mocké. `submit('quiz', 'l1', 80, { correctCount: 4, wrongCount: 1 })` appelle `api.post('/api/scores', { gameType: 'quiz', lessonId: 'l1', score: 80, correctCount: 4, wrongCount: 1 })` ; sans `counts`, le corps est `{ gameType, lessonId, score }`.

- [ ] **Step 2 : le lancer et le voir échouer**

Run : `npx vitest run src/test/lib/api/scores.test.ts`
Attendu : le cas avec compteurs échoue (corps sans `correctCount`).

- [ ] **Step 3 : client, types et pages de jeu**

Modifier `scoresApi.submit`, ajouter les types, puis passer les compteurs du tableau dans chaque page de jeu. Ne rien changer d'autre dans les pages : elles changent d'apparence au lot 6.

- [ ] **Step 4 : validation côté API**

Dans `SubmitScoreRequest`, `[Range(0, 10000)]` sur `CorrectCount` et `WrongCount` : une valeur négative renvoie 400 (contrôle par `[ApiController]`).

- [ ] **Step 5 : vérifications**

Run : `npx vitest run && npx tsc --noEmit && npx eslint <fichiers modifiés> && npm run build`, puis `dotnet test lsf-api.Tests`
Attendu : front, seulement les 2 échecs déjà connus (`ProfileXpBar`, `DailyQuestsWidget`) ; aucune erreur de typage hors `progressStore.test.ts` ; lint propre sur les fichiers modifiés ; build OK ; API tout vert.

Vérification sur le site local (`./start-local.sh`) : jouer un quiz, puis `GET /api/modules/{id}` connecté montre les étoiles de la leçon, et un `POST /api/scores` avec `correctCount: -1` renvoie 400.

- [ ] **Step 6 : CHANGELOG et commit**

Dans `CHANGELOG.md`, `## [Non publié]` › `### Ajouté` : « Étoiles par leçon, déblocage des leçons et disponibilité du boss dans l'API ; les jeux envoient leurs bonnes et mauvaises réponses (#7). »

```bash
git add lsf-api/Features/Scores/ScoreDtos.cs lsf-web/src CHANGELOG.md
git commit -m "feat: les jeux envoient leurs bonnes et mauvaises réponses" -m "Closes #7"
```

## Hors périmètre

- Total de « points » dans la barre de joueur : ni la conception ni le ticket #7 ne le définissent (les scores n'ont pas d'unité commune). Question ouverte pour le porteur.
- Jouer le boss, son badge et son bonus d'XP : lot 7 (#12). Afficher étoiles et cadenas : lot 4 (#9).
