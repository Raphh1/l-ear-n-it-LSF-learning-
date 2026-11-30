# Contenu : modules rangés par thème — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** passer de 303 modules en doublon à 80-100 modules rangés dans 16 thèmes, leçons de signes puis de phrases, sans perte de progression, avec un boss jouable.

**Architecture :** un fichier versionné `lsf-api/Data/curriculum.json` décrit le catalogue cible et la correspondance ancien → nouveau ; un script Python l'outille (inventaire, doublons, contrôle). Côté API, `CurriculumMap` traduit un (ancien module, leçon) en cible, et `CurriculumMigrator.ApplyAsync` applique le fichier à la base ; il est lancé **avant** les seeds (bases existantes) et **après** (base neuve), et ne fait rien la deuxième fois. Les seeders traduisent les anciens titres via la même `CurriculumMap`, pour ne jamais recréer d'ancien module.

**Tech Stack :** ASP.NET Core 8, EF Core (PostgreSQL, InMemory pour les tests), xUnit ; Python 3 (stdlib) ; Next.js, Vitest + Testing Library.

**Spec :** `docs/superpowers/specs/2026-11-23-contenu-modules-design.md`

Exécuté du 2026-11-23 au 2026-11-30 ; relevé de migration : docs/superpowers/plans/2026-11-23-contenu-modules-releve.md.

## Global Constraints

- **80 à 100 modules**, chacun **2 à 12 leçons publiées**, sauf module marqué `"sizeException": true` avec une `"note"` dans `curriculum.json`.
- **16 thèmes**, slugs et libellés exactement ceux du §4 de la spec, dans cet ordre : `bases`, `gens`, `emotions`, `corps-sante`, `nourriture`, `maison`, `vetements-achats`, `ville-voyage`, `nature`, `temps`, `ecole-travail`, `loisirs`, `societe`, `sciences-tech`, `communication`, `grammaire`.
- Titres de modules sans préfixe « Vocabulaire : » ni « Phrases : » ; description d'une phrase, en français, au tutoiement.
- Dans un module : **leçons de signes d'abord, puis leçons de phrases**.
- Doublon = leçon de signes dont **≥ 80 %** des signes sont dans une autre leçon de signes du même nouveau module ; on garde celle qui a le plus de signes ; la doublure est dépubliée (`IsPublished = false`), jamais supprimée.
- Titres de leçons **uniques dans un module, tous types confondus** (le seeder `SeedEntryAsync` cherche une leçon par module + titre sans regarder le type).
- Boss : **au plus 20 signes** (`BossService.MaxSigns = 20`).
- Aucune suppression de ligne de progression hors fusion de `UserLessonCompletions` (spec §7 étape 3).
- Le code de migration n'utilise ni `ExecuteUpdate` ni `ExecuteDelete` (non gérés par le fournisseur InMemory des tests) et n'appelle `SaveChangesAsync` qu'après la création des modules puis une fois à la fin.
- Les fichiers de seed historiques (`seed-data*.json`, `seed-phrases*.json`, `seed-catalog.json`) **ne sont pas modifiés**.
- **Avant toute migration sur la base locale, sauvegarde** : `pg_dump` dans `/tmp/lsf-avant-contenu.sql` (hors dépôt, jamais committé).
- Commandes :
  - API : `timeout 600 wsl bash -lc "cd ~/l-ear-n-it-LSF-learning- && dotnet test lsf-api.Tests"`
  - Front : `timeout 300 wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && <commande>"` (`npx vitest run`, `npx tsc --noEmit`, `npx eslint src --quiet`)
  - Script : `timeout 120 wsl bash -lc "cd ~/l-ear-n-it-LSF-learning- && python3 scripts/curriculum.py <commande>"`
- Commits conventionnels en français, suffixés `Refs #<ticket du chantier>` ; branche `feat/contenu-modules`. Registre : `.superpowers/sdd/2026-11-23-contenu-modules/progress.md`.

## Review Focus

1. **Ancien module dont le titre est repris tel quel comme nouveau module** (« La famille ») : la ligne est réutilisée, jamais supprimée, ses victoires de boss restent → test tâche 4 `Apply_ReusesModuleWhoseTitleIsKept`.
2. **Deuxième démarrage** : `ApplyAsync` renvoie un rapport tout à zéro et la base ne change pas → test tâche 4 `Apply_Twice_SecondRunChangesNothing`.
3. **Utilisateur qui a terminé la doublure et la leçon gardée** : une seule complétion, celle au plus grand `XpEarned` ; ses `GameScores` passent sur la leçon gardée → test tâche 4 `Apply_Duplicate_MergesProgressOnKeptLesson`.
4. **Base neuve et base migrée dans le même ordre** : une leçon créée par le seeder reçoit le même `SortOrder` brut que si elle avait été déplacée → test tâche 3 `Resolve_SortKey_IsSourceIndexThenSeedOrder` + vérification tâche 8.
5. **Boss d'un module de moins de 20 signes / de plus de 20** : tous les signes / exactement 20, la même liste à chaque appel, et `CompleteAsync` compte sur cette liste → tests tâche 6.

---

### Task 1 : outil `curriculum.py` (inventaire, doublons, contrôle)

**Files :**
- Create : `scripts/curriculum.py`

**Interfaces :**
- Produces : le format de `lsf-api/Data/curriculum.json`, que les tâches 2 à 5 consomment :

```json
{
  "themes":   [{ "slug": "bases", "label": "Les bases" }],
  "modules":  [{ "key": "bases-alphabet", "title": "L'alphabet", "description": "…", "theme": "bases", "level": 1,
                 "sizeException": false, "note": null }],
  "sources":  [{ "module": "Les couleurs en LSF", "to": "bases-couleurs" },
               { "module": "Vocabulaire : Adjectifs",
                 "lessons": [{ "title": "Adjectifs 1", "type": "signs", "to": "grammaire-adjectifs-1" }] }],
  "renames":  [{ "module": "Les couleurs", "lesson": "Leçon 1", "type": "signs", "title": "Couleurs · leçon 1" }],
  "duplicates": [{ "module": "bases-couleurs", "lesson": "Couleurs · leçon 1", "type": "signs", "keep": "Les couleurs en LSF" }]
}
```

  - `themes` et `modules` : l'ordre du tableau est l'ordre d'affichage (`SortOrder` d'un module = (index + 1) × 10). Les modules sont rangés par thème puis par niveau.
  - `sources` : un ancien module (titre exact) va entier vers `to`, ou est réparti leçon par leçon (`lessons`). L'**index** d'une source dans le tableau sert à l'ordre des leçons (tâche 3).
  - `renames` : clé = ancien module + ancien titre de leçon + type (`signs` | `phrases`).
  - `duplicates` : clé = clé du nouveau module + titre de leçon **après** renommage + type ; `keep` = titre (après renommage) de la leçon gardée, dans le même module. Toujours `type: "signs"`.
- Leçons d'origine lues dans : `seed-catalog.json` (`modules[].lessons[]`, type `lessonType` ou `signs`, signes `signSlugs`), `seed-data.json`, `seed-data-extra.json`, `seed-data-elix.json` (`module.title`, `lessons[].title`, signes `lessons[].signs[].slug`, type `signs`), `seed-phrases*.json` (`module.title`, `lessons[].title`, type `phrases`). Une leçon d'origine = (module, titre, type), dédoublonnée entre fichiers ; ses signes = union des slugs trouvés.

- [x] **Step 1 : `inventory`** — écrit sur la sortie standard un tableau Markdown, un ancien module par ligne : titre, niveau, nombre de leçons de signes / de phrases, nombre de signes, 3 catégories de signes les plus fréquentes (catégorie d'un slug lue dans `seed-catalog.json` `signs[].categorySlug`), titres des leçons. Lancer : `python3 scripts/curriculum.py inventory > /tmp/inventaire.md` → 303 lignes (moins les éventuels modules vides).
- [x] **Step 2 : `dedupe`** — lit `curriculum.json`, calcule pour chaque nouveau module les doublons selon la règle des 80 % (comparaison deux à deux des leçons de signes, la plus petite est la doublure ; à égalité de taille, garder la première dans l'ordre des sources) et **réécrit** le seul champ `duplicates` (le reste du fichier intact, indentation 2, `ensure_ascii=False`).
- [x] **Step 3 : `check`** — échoue (code de sortie 1, une ligne par problème) si : un module d'origine n'apparaît dans aucune source ou dans deux ; une source `lessons` oublie une leçon d'origine ou en cite une inconnue ; un `to` / `module` de doublon ne désigne aucune clé ; clés ou titres de modules en double ; thème hors liste ou liste de thèmes différente de la Global Constraint ; niveau hors 1-3 ; titre commençant par « Vocabulaire » ou « Phrases » ; titre de leçon en double dans un nouveau module (après renommage, tous types) ; nombre de modules hors 80-100 ; module hors 2-12 leçons publiées sans `sizeException` ; `duplicates` différent de ce que calculerait `dedupe`. Sinon, affiche `OK` puis : nombre de modules, de leçons publiées, de doublures, répartition par thème et niveau.
- [x] **Step 4 : vérifier** — avec un `curriculum.json` minimal à la main dans `/tmp` (chemin en argument `--file`), `check` liste bien les modules d'origine manquants ; `inventory` tourne sans erreur.
- [x] **Step 5 : commit** — `feat(scripts): outil d'inventaire et de contrôle du découpage en modules`.

### Task 2 : rédiger `curriculum.json`

**Files :**
- Create : `lsf-api/Data/curriculum.json`
- Modify : `lsf-api/lsf-api.csproj` (copier `Data/curriculum.json` à la sortie, comme les autres seeds, si ce n'est pas déjà fait par un motif `Data\*.json`)

C'est une tâche de contenu : le découpage se décide à la main à partir de `/tmp/inventaire.md`, en suivant les règles 1, 2, 4, 6 et 7 de la spec (§5) et les exemples de la table des thèmes (§4).

- [x] **Step 1 : thèmes et modules** — les 16 thèmes, puis les nouveaux modules thème par thème ; clé = `<thème>-<sujet>[-<n>]` en minuscules sans accents ; niveau = majorité des leçons d'origine.
- [x] **Step 2 : sources** — chaque ancien module vers un nouveau ; les gros (« Vocabulaire : Adjectifs » 37 leçons, « Phrases : Verbes d'action » 32, « Sports et loisirs » 35, « Vocabulaire : Verbes courants » 19…) répartis leçon par leçon.
- [x] **Step 3 : renommages** — `check` signale les titres en double ; les renommer en « <sujet d'origine> · <titre> ».
- [x] **Step 4 : `python3 scripts/curriculum.py dedupe` puis `check`** → `OK`, 80 à 100 modules.
- [x] **Step 5 : point d'étape avec le porteur** — lui montrer la sortie de `check` et la liste des modules par thème (titre, niveau, nombre de leçons). Il peut corriger le fichier avant la suite ; relancer `dedupe` + `check` après correction.
- [x] **Step 6 : commit** — `feat(contenu): découpage cible en <N> modules et 16 thèmes`.

### Task 3 : thème en base et `CurriculumMap`

**Files :**
- Modify : `lsf-api/Domain/Module.cs` (`public string Theme { get; set; } = string.Empty;`), `lsf-api/Data/AppDbContext.cs` (`Theme` : `HasMaxLength(32)`, requis)
- Create : migration `AddModuleTheme` (`dotnet ef migrations add AddModuleTheme --project lsf-api --output-dir Data/Migrations`), `lsf-api/Data/Curriculum/CurriculumFile.cs`, `lsf-api/Data/Curriculum/CurriculumMap.cs`
- Test : `lsf-api.Tests/Curriculum/CurriculumMapTests.cs`, `lsf-api.Tests/Curriculum/TestCurriculum.cs` (petit `CurriculumFile` de test réutilisé en tâche 4)

**Interfaces :**
- Produces :
  - Records (désérialisés avec `PropertyNameCaseInsensitive`) : `CurriculumFile(List<CurriculumTheme> Themes, List<CurriculumModule> Modules, List<CurriculumSource> Sources, List<CurriculumRename> Renames, List<CurriculumDuplicate> Duplicates)` ; `CurriculumTheme(string Slug, string Label)` ; `CurriculumModule(string Key, string Title, string Description, string Theme, short Level, bool SizeException = false, string? Note = null)` ; `CurriculumSource(string Module, string? To, List<CurriculumLessonTarget>? Lessons)` ; `CurriculumLessonTarget(string Title, string Type, string To)` ; `CurriculumRename(string Module, string Lesson, string Type, string Title)` ; `CurriculumDuplicate(string Module, string Lesson, string Type, string Keep)`.
  - `sealed class CurriculumMap` : `static CurriculumMap Load(string path)` ; `CurriculumMap(CurriculumFile file)` ; `IReadOnlyList<CurriculumModule> Modules` ; `CurriculumModule ModuleByKey(string key)` ; `int SortOrderOf(CurriculumModule m)` = (index + 1) × 10 ; `bool IsTargetTitle(string moduleTitle)` ; `bool IsRetiredTitle(string moduleTitle)` (ancien titre qui n'est pas aussi un titre cible) ; `LessonTarget? Resolve(string moduleTitle, string lessonTitle, string lessonType)` ; `IReadOnlyList<CurriculumDuplicate> Duplicates`.
  - `record LessonTarget(CurriculumModule Module, string LessonTitle, int SourceIndex)` avec `int SortKey(int originalSortOrder) => SourceIndex * 1000 + originalSortOrder`.
  - `Resolve` : titre d'ancien module connu → cible (source entière ou ligne `lessons`), titre de leçon renommé si un `rename` correspond ; titre déjà cible → `(module, lessonTitle, SourceIndex = nombre de sources)` ; sinon `null`.

- [x] **Step 1 : tests** — `Resolve_WholeSource_ReturnsTargetAndSameTitle` ; `Resolve_SplitSource_ReturnsTargetOfThatLesson` ; `Resolve_AppliesRename` ; `Resolve_UnknownModule_ReturnsNull` ; `Resolve_TargetTitle_ReturnsItself` ; `Resolve_SortKey_IsSourceIndexThenSeedOrder` (source d'index 2, ordre 3 → 2003) ; `SortOrderOf_FollowsArrayOrder` (2e module → 20) ; `IsRetiredTitle_FalseForKeptTitle`.
- [x] **Step 2 : lancer** → échec de compilation.
- [x] **Step 3 : écrire `Module.Theme`, la config, les records, `CurriculumMap`, puis générer la migration.**
- [x] **Step 4 : `dotnet test lsf-api.Tests`** → vert.
- [x] **Step 5 : commit** — `feat(api): thème des modules et lecture du fichier de découpage`.

### Task 4 : `CurriculumMigrator`

**Files :**
- Create : `lsf-api/Data/Curriculum/CurriculumMigrator.cs`
- Test : `lsf-api.Tests/Curriculum/CurriculumMigratorTests.cs`

**Interfaces :**
- Consumes : `CurriculumMap`, `LessonTarget` (tâche 3).
- Produces : `sealed class CurriculumMigrator(AppDbContext db, CurriculumMap map)` ; `Task<CurriculumReport> ApplyAsync()` ; `record CurriculumReport(int ModulesCreated, int ModulesUpdated, int LessonsMoved, int LessonsReordered, int LessonsUnpublished, int ProgressRowsMoved, int CompletionsMerged, int BossVictoriesMoved, int ModulesDeleted)` avec `bool IsEmpty`.

Étapes de `ApplyAsync`, dans cet ordre (spec §7) :
1. Modules cibles : retrouvés par titre, créés sinon (`IsPublished = true`) ; `Theme`, `Level`, `Description`, `SortOrder` alignés sur le fichier (compte `ModulesUpdated` seulement si une valeur change). `SaveChangesAsync`.
2. Leçons des modules dont `IsRetiredTitle` est vrai : `Resolve` ; noter pour chaque ancien module le module cible qui reçoit le plus de ses leçons ; déplacer (`ModuleId`, titre, `SortOrder = target.SortKey(ancien SortOrder)`). Leçon non résolue : laissée en place, message console.
3. Ordre : pour chaque module cible, leçons publiées triées par (type : `signs` avant `phrases`, `SortOrder`, `Title`) puis numérotées 1..n ; compte `LessonsReordered` seulement si un numéro change.
4. Doublons : pour chaque entrée de `Duplicates`, si la doublure est encore publiée → dépubliée ; `GameScores` et `Quizzes` de la doublure passent sur la leçon gardée ; `UserLessonCompletions` : déplacée si l'utilisateur n'en a pas sur la gardée, sinon on garde la plus grande `XpEarned` (à égalité la plus ancienne `CompletedAt`) et on retire l'autre. Une complétion change de clé : supprimer puis ajouter.
5. Victoires de boss d'un ancien module → module cible noté à l'étape 2 ; une seule par (utilisateur, module), la plus ancienne `WonAt`. Clé composite : supprimer puis ajouter.
6. Supprimer les modules `IsRetiredTitle` qui n'ont plus aucune leçon (publiée ou non). `SaveChangesAsync`.

- [x] **Step 1 : tests** (base InMemory, `TestCurriculum` de la tâche 3) — `Apply_CreatesTargetModulesWithTheme` ; `Apply_MovesLessonsAndKeepsTheirIds` ; `Apply_OrdersSignLessonsBeforePhraseLessons` ; `Apply_SplitsLessonsOfOneOldModule` ; `Apply_DeletesEmptiedOldModules` ; `Apply_ReusesModuleWhoseTitleIsKept` ; `Apply_Duplicate_UnpublishesSmallerLesson` ; `Apply_Duplicate_MergesProgressOnKeptLesson` (complétions XP 10 sur la doublure et 30 sur la gardée → une ligne à 30 ; deux `GameScores` de la doublure → sur la gardée) ; `Apply_MovesBossVictoryToMainTarget` ; `Apply_BossVictoriesOnTwoMergedModules_KeepsOneRow` ; `Apply_Twice_SecondRunChangesNothing` (`report.IsEmpty`, mêmes `ModuleId` / `SortOrder` / `IsPublished`).
- [x] **Step 2 : lancer** → rouge.
- [x] **Step 3 : écrire `CurriculumMigrator`.**
- [x] **Step 4 : `dotnet test lsf-api.Tests`** → vert.
- [x] **Step 5 : commit** — `feat(api): migration des leçons vers les modules par thème, sans perte de progression`.

### Task 5 : seeders branchés sur le découpage, export du thème

**Files :**
- Modify : `lsf-api/Data/DatabaseSeeder.cs`, `scripts/export_catalog.py`

**Interfaces :**
- Consumes : `CurriculumMap.Load`, `Resolve`, `LessonTarget.SortKey`, `CurriculumMigrator.ApplyAsync`.

- [x] **Step 1 : `SeedAsync`** — si `FindDataFile("curriculum.json")` existe : charger la carte, `ApplyAsync` **avant** `SeedCatalogAsync` et **après** `SeedSignMeaningsAsync` ; afficher le rapport (`[Curriculum] …`) quand il n'est pas vide. Sans fichier : comportement actuel.
- [x] **Step 2 : traduction dans les trois seeders** (`SeedCatalogAsync`, `SeedEntryAsync`, `SeedPhrasesAsync`) — pour chaque leçon, `Resolve(titre du module d'origine, titre de la leçon, type)` : si non nul, la leçon est cherchée et créée dans le module cible (par titre), avec le titre cible et `SortOrder = target.SortKey(ordre d'origine)`. Le module d'origine n'est alors **jamais** créé. Si nul : code actuel inchangé.
- [x] **Step 3 : `SeedCatalogModule.Theme`** (`string?`) lu s'il existe ; `export_catalog.py` exporte `'theme', "Theme"` dans chaque module.
- [x] **Step 4 : `dotnet test lsf-api.Tests`** → vert (pas de test de seeder : il lit des fichiers sur disque ; la tâche 8 le vérifie de bout en bout).
- [x] **Step 5 : commit** — `feat(api): le seeder range les leçons dans les modules par thème`.

### Task 6 : API — thème dans les modules, boss limité à 20 signes

**Files :**
- Modify : `lsf-api/Features/Modules/ModuleDtos.cs`, `lsf-api/Features/Modules/ModuleService.cs`, `lsf-api/Features/Boss/BossService.cs`
- Test : `lsf-api.Tests/Modules/ModuleServiceTests.cs`, `lsf-api.Tests/Boss/BossServiceTests.cs`

**Interfaces :**
- Produces : `ModuleDto(..., int LessonCount, bool HasPhraseLessons, bool HasSignLessons, string Theme, ModuleProgressDto? Progress)` ; `ModuleDetailDto(..., short Level, int SortOrder, string Theme, IEnumerable<LessonSummaryDto> Lessons, ModuleProgressDto? Progress)` ; JSON : `theme`, `hasSignLessons`. `BossService.MaxSigns = 20`.

- [x] **Step 1 : tests** — `GetAll_ReturnsThemeAndLessonKinds` (module avec une leçon de chaque type → `HasSignLessons` et `HasPhraseLessons` vrais) ; `GetById_ReturnsTheme` ; `Get_ModuleWithFewSigns_ReturnsAll` ; `Get_ModuleWith30Signs_Returns20_SameOnEveryCall` ; `Complete_ModuleWith30Signs_WinsWith20Correct`.
- [x] **Step 2 : lancer** → rouge.
- [x] **Step 3 : implémenter** — DTO et projections ; dans `GetSignsAsync`, après dédoublonnage, trier par `Id` et prendre `MaxSigns` (liste stable d'un appel à l'autre, donc même compte dans `CompleteAsync`).
- [x] **Step 4 : `dotnet test lsf-api.Tests`** → vert.
- [x] **Step 5 : commit** — `feat(api): thème des modules exposé, boss limité à 20 signes`.

### Task 7 : front — thèmes, plus de section Phrases, profil allégé

**Files :**
- Create : `lsf-web/src/lib/themes.ts`
- Modify : `lsf-web/src/lib/types.ts`, `lsf-web/src/components/modules/ModuleCard.tsx`, `lsf-web/src/app/modules/page.tsx`, `lsf-web/src/components/modules/DailyModules.tsx`, `lsf-web/src/app/jeux/[game]/page.tsx`, `lsf-web/src/app/profile/page.tsx`, `lsf-web/src/components/profile/ModuleProgressList.tsx`
- Test : `lsf-web/src/test/lib/themes.test.ts`, `lsf-web/src/test/components/modules/ModuleCard.test.tsx`, fixtures `Module` de `test/lib/continueLesson.test.ts` et `test/lib/moduleSummary.test.ts`, nouveau `lsf-web/src/test/components/profile/ModuleProgressList.test.tsx`

**Interfaces :**
- Produces : `Module.theme: string`, `Module.hasSignLessons: boolean`, `ModuleDetail.theme` ; `themes: readonly { slug: string; label: string }[]` (16 entrées de la Global Constraint) ; `themeLabel(slug: string): string` (slug inconnu → `'Divers'`).

- [x] **Step 1 : tests** — `themeLabel('nature')` → `'Nature et animaux'`, `themeLabel('x')` → `'Divers'`, `themes.length` → 16 ; `ModuleCard` affiche le libellé du thème dans son bandeau (plus « Vocabulaire » / « Phrases ») ; `ModuleProgressList` n'affiche que les modules dont `completedLessons > 0` et, si aucun, le texte « Aucun module commencé pour l'instant. » avec un lien vers `/modules`.
- [x] **Step 2 : lancer** → rouge.
- [x] **Step 3 : implémenter** — types et fixtures ; `ModuleCard` : bandeau jaune + libellé du thème ; page Modules : supprimer la section « Construction de phrases », le lien d'ancre « Phrases » et le bouton flottant « Phrases », `byLevel` ne filtre plus sur `hasPhraseLessons` ; `getDailyModules` ne filtre plus sur `hasPhraseLessons` ; jeux : `lessonType === 'phrases' ? m.hasPhraseLessons : m.hasSignLessons` (`LessonPicker` filtre déjà les leçons par type) ; profil : `ModuleProgressList` filtre sur `completedLessons > 0`, l'en-tête garde « N / total commencés ».
- [x] **Step 4 : vitest, `tsc --noEmit`, `npx eslint src --quiet`** → vert.
- [x] **Step 5 : commit** — `feat(front): modules rangés par thème, phrases dans leurs modules, profil limité aux modules commencés`.

### Task 8 : migration réelle et vérification de bout en bout

**Files :**
- Modify : `CHANGELOG.md`, registre `.superpowers/sdd/2026-11-23-contenu-modules/progress.md`

- [x] **Step 1 : sauvegarde** — `pg_dump` de la base locale vers `/tmp/lsf-avant-contenu.sql` ; relevé « avant » dans le registre : nombre de lignes `UserLessonCompletions`, `GameScores`, `UserSignStats`, `UserBossVictories` ; par utilisateur et par leçon jouée : étoiles (API `GET /api/modules/{id}` connecté) — un script SQL ou Python jetable dans `/tmp` suffit.
- [x] **Step 2 : migrer** — `./start-local.sh` ; journaux de l'API : rapport `[Curriculum]` non vide, aucune « leçon non résolue ».
- [x] **Step 3 : relevé « après »** — `GameScores` et `UserSignStats` inchangés ; `UserLessonCompletions` = avant − `CompletionsMerged` ; aucune ligne de progression vers une leçon dépubliée ou un module supprimé ; chaque leçon gardée a au moins les étoiles de la meilleure leçon fusionnée en elle ; 80 à 100 modules publiés, tous avec un thème.
- [x] **Step 4 : redémarrage** — `docker compose -f docker-compose.local.yml restart api` → aucun rapport `[Curriculum]`, aucun « Leçon créée » / « Module créé ».
- [x] **Step 5 : base neuve** — projet compose séparé (`docker compose -p lsf-neuf -f docker-compose.local.yml up -d` avec `LSF_PORT=8001`, volume neuf) ; comparer avec la base migrée la liste (titre de module, thème, niveau, titres des leçons publiées dans l'ordre) → identique. Puis `down -v` du projet séparé.
- [x] **Step 6 : à la main** — page Modules, une page module (signes puis phrases), choix de leçon dans Quiz et Constructeur, boss d'un gros module (20 signes), profil ; captures 1280 et 375 px avec `shot.mjs`.
- [x] **Step 7 : `CHANGELOG.md`** (section non publiée : « Modules regroupés par thème : de 303 à N modules ») et registre complétés ; commit `docs(contenu): journal et relevé de migration`.
