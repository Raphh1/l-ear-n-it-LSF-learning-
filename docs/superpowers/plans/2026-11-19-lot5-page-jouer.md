# Lot 5 : page Jouer en cartes de modes — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** présenter les 9 jeux en grandes cartes colorées (numéro, nom, record personnel, difficulté), et réutiliser ces cartes sur la page d'une leçon pour choisir son jeu (ticket #10).

**Architecture :** la liste des modes devient une donnée partagée (`lib/games.ts`) au lieu d'être recopiée dans deux pages. Un endpoint `GET /api/scores/me/records` renvoie le meilleur score par jeu (filtrable par leçon). Deux composants `ModeCard` et `ModeCardRow` servent à la page Jouer et à la page leçon. Le choix de la leçon pour un jeu (`/jeux/[game]`) passe au nouveau style avec un composant `LessonPicker`.

**Tech Stack :** ASP.NET Core 8 + xUnit ; Next.js, Tailwind v4, composants `arcade`, Vitest.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 4.4, 6 « Page leçon », 9). Maquette : `game-menu.html`, écran I.

## Global Constraints

- Les 9 jeux en grandes cartes colorées : numéro, nom, record personnel, difficulté (3 segments). La carte survolée grandit. Défilement horizontal sur téléphone.
- Vocabulaire : « Record », « Difficulté ». Pas d'abréviation.
- Ordre, couleur et difficulté des modes (décision du plan) :

| N° | slug | Nom | Couleur | Difficulté | Leçon | Unité du record |
|---|---|---|---|---|---|---|
| 01 | `defi` | Défi du jour | yellow | 2 | non | aucune (« 1 signe par jour ») |
| 02 | `srs` | Révision SRS | green | 2 | non | aucune (« Tes signes à revoir ») |
| 03 | `quiz` | Quiz | orange | 1 | signes | `%` |
| 04 | `vitesse` | Vitesse | blue | 2 | signes | `points` |
| 05 | `inverse` | Mode inversé | magenta | 2 | signes | `%` |
| 06 | `memoire` | Mémoire | night | 1 | signes | `paires` |
| 07 | `survie` | Survie | orange | 3 | signes | `signes` |
| 08 | `revision` | Révision | green | 1 | signes | aucune (« Tes erreurs passées ») |
| 09 | `constructeur` | Constructeur | blue | 3 | phrases | `%` |

- Contraste AA : texte noir sur yellow, green, orange, blue ; blanc sur magenta ; jaune sur night.
- La carte qui a le survol ou le focus grandit (largeur et hauteur) ; `motion-reduce:transition-none`. Chaque carte est un lien.
- Visiteur : pas de record (« Pas encore joué » n'apparaît que pour un utilisateur connecté sans partie) ; la carte affiche seulement la difficulté.
- Le verrouillage reste indicatif : la page leçon ne bloque rien.
- Plus aucune classe de l'ancien style dans les fichiers touchés (même liste qu'au lot 4).
- La page `/lecon-phrases/[id]` dépend de `brand/Game` : elle change au lot 6.
- Commandes : API `MSYS_NO_PATHCONV=1 wsl bash -lc "cd ~/l-ear-n-it-LSF-learning- && dotnet test lsf-api.Tests …"` ; front `wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && …"`.
- Branche `feat/10-page-jouer`, créée depuis `feat/9-modules-lecons`.

## Review Focus

1. **Joueur sans aucune partie** : chaque carte à record affiche « Pas encore joué », pas « 0 % » ni « null » → test tâche 3.
2. **Record d'un autre joueur ou d'une autre leçon** : jamais compté → tests tâche 1.
3. **Leçon de moins de 2 signes** : les jeux ne sont pas proposés, un message l'explique → vérification tâche 4.
4. **Slug de jeu inconnu dans l'URL** (`/jeux/nimporte`) : retour à `/jeux`, pas de page cassée → tâche 4.
5. **9 cartes sur 375 px** : défilement horizontal dans la rangée, la page elle-même ne défile pas en largeur → vérification visuelle tâche 4.

---

### Task 1 : records par jeu dans l'API

**Files :**
- Modify : `lsf-api/Features/Scores/ScoreDtos.cs`, `ScoreService.cs`, `ScoreController.cs`
- Test : `lsf-api.Tests/Scores/ScoreServiceTests.cs`

**Interfaces :**
- Produces :
  - `record GameRecordDto(string GameType, int Best)`
  - `Task<List<GameRecordDto>> ScoreService.GetUserRecordsAsync(Guid userId, Guid? lessonId = null)` : le meilleur `Score` par `GameType`, trié par `GameType`.
  - `GET /api/scores/me/records?lessonId={guid}` (`[Authorize]`, `lessonId` optionnel) → `[{ "gameType": "quiz", "best": 91 }]`.

- [ ] **Step 1 : tests** — `GetUserRecords_BestPerGame` (quiz 60 puis 91, vitesse 22 → quiz 91, vitesse 22) ; `GetUserRecords_FilterByLesson` (quiz 91 sur une autre leçon ignoré) ; `GetUserRecords_IgnoresOtherUsers` ; `GetUserRecords_NoScores_Empty`.
- [ ] **Step 2 : lancer, voir échouer** — `dotnet test lsf-api.Tests --filter "FullyQualifiedName~ScoreService"` → erreur de compilation.
- [ ] **Step 3 : DTO, méthode du service, action du contrôleur.**
- [ ] **Step 4 : relancer toute la suite API** → vert.
- [ ] **Step 5 : commit** — `feat(api): records personnels par jeu` + `Refs #10`.

### Task 2 : liste partagée des modes de jeu

**Files :**
- Create : `lsf-web/src/lib/games.ts`
- Modify : `lsf-web/src/lib/api/scores.ts`, `lsf-web/src/components/home/homeMenuItems.ts` (« {n} modes de jeu » calculé)
- Test : `lsf-web/src/test/lib/games.test.ts`

**Interfaces :**
- Produces :
  - `interface GameMode { slug: string; title: string; tagline: string; color: ArcadeColor; difficulty: 1 | 2 | 3; lessonType: 'signs' | 'phrases' | null; recordUnit: string | null }` (`lessonType` null = jeu sans leçon).
  - `GAME_MODES: GameMode[]` (tableau ci-dessus, dans l'ordre), `findMode(slug: string): GameMode | undefined`.
  - `modeHref(mode: GameMode, lessonId?: string): string` : `/jeux/{slug}/{lessonId}` si le mode a une leçon et que `lessonId` est donné, sinon `/jeux/{slug}`.
  - `formatRecord(mode: GameMode, best: number | null | undefined): string | null` : `null` si le mode n'a pas de record ; « Pas encore joué » si `best` est absent ; sinon « 91 % », « 1 240 points »…
  - `modesForLesson(lessonType: 'signs' | 'phrases'): GameMode[]`.
  - `scoresApi.getMyRecords(lessonId?: string): Promise<GameRecord[]>`, `interface GameRecord { gameType: string; best: number }`.

- [ ] **Step 1 : tests** — 9 modes aux slugs uniques dans l'ordre du tableau ; `modeHref(quiz, 'l1')` → `/jeux/quiz/l1`, `modeHref(quiz)` → `/jeux/quiz`, `modeHref(defi, 'l1')` → `/jeux/defi` ; `formatRecord(quiz, 91)` → `91 %`, `formatRecord(vitesse, 1240)` → `1 240 points` (espace insécable fine acceptée : comparer après normalisation des espaces), `formatRecord(quiz, null)` → `Pas encore joué`, `formatRecord(defi, 5)` → null ; `modesForLesson('signs')` → 6 modes, `modesForLesson('phrases')` → `['constructeur']`.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire `games.ts`, ajouter `getMyRecords`, brancher le sous-titre de l'accueil.**
- [ ] **Step 4 : relancer** (dont `homeMenuItems.test.ts`) → vert.
- [ ] **Step 5 : commit** — `feat(front): liste partagée des modes de jeu et records` + `Refs #10`.

### Task 3 : cartes de modes

**Files :**
- Create : `lsf-web/src/components/games/ModeCard.tsx`, `ModeCardRow.tsx`
- Modify : `lsf-web/src/components/arcade/SegmentMeter.tsx` (prop `tone`)
- Test : `lsf-web/src/test/components/games/ModeCard.test.tsx`

**Interfaces :**
- Consumes : `GameMode`, `modeHref`, `formatRecord`, `GameRecord`.
- Produces :
  - `SegmentMeter({ value, max, label, tone = 'night' }: { …; tone?: 'night' | 'white' | 'yellow' })`.
  - `ModeCard({ mode, number, href, record }: { mode: GameMode; number: number; href: string; record: string | null })` : lien ; numéro sur 2 chiffres en filigrane (`aria-hidden`), titre, « Record » + valeur si `record` non nul, sinon `mode.tagline`, `SegmentMeter` « Difficulté ».
  - `ModeCardRow({ modes, records, lessonId, showRecords }: { modes: GameMode[]; records: GameRecord[]; lessonId?: string; showRecords: boolean })` : liste `ul` ; à partir de `lg`, cartes en `flex-1` qui grandissent au survol et au focus ; en dessous, cartes de largeur fixe et défilement horizontal.

- [ ] **Step 1 : tests** — `ModeCard` : lien vers `href`, titre, « Record » et « 91 % » quand `record="91 %"`, la phrase d'accroche quand `record` est null, jauge « Difficulté » à 3/3 pour Survie. `ModeCardRow` : 9 liens dans l'ordre ; `showRecords` vrai sans partie → « Pas encore joué » sur Quiz (Review Focus 1) et aucune mention de record sur Défi du jour ; `showRecords` faux → aucun « Record » ; avec `lessonId="l1"` → lien `/jeux/quiz/l1`.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire les composants.**
- [ ] **Step 4 : relancer** → vert.
- [ ] **Step 5 : commit** — `feat(front): cartes de modes de jeu` + `Refs #10`.

### Task 4 : pages Jouer, choix de leçon et leçon

**Files :**
- Create : `lsf-web/src/components/games/LessonPicker.tsx`
- Modify : `lsf-web/src/app/jeux/page.tsx`, `lsf-web/src/app/jeux/[game]/page.tsx`, `lsf-web/src/app/lessons/[id]/page.tsx`, `CHANGELOG.md`

**Interfaces :**
- Consumes : `ModeCardRow`, `GAME_MODES`, `findMode`, `modesForLesson`, `scoresApi.getMyRecords`, briques `arcade` du lot 4.
- Produces : `LessonPicker({ module, mode, isOpen, onToggle }: { module: Module; mode: GameMode; isOpen: boolean; onToggle: () => void })` : en-tête dépliable (`aria-expanded`), leçons chargées à l'ouverture, étoiles si connecté, bouton « Jouer » ou état désactivé (moins de 2 signes, ou aucune phrase).

- `/jeux` : `ArcadeHeader` (sur-titre « Jouer » orange, titre « Choisis ton mode », action `SkewButton` « Classement »), puis `ModeCardRow` avec les records (connecté).
- `/jeux/[game]` : slug inconnu ou jeu sans leçon → `router.replace('/jeux')` ou `/jeux/{slug}` ; sinon `ArcadeBackLink` « Jeux », `ArcadeHeader` (titre du mode, « Choisis une leçon pour commencer »), un `LessonPicker` par module du bon type.
- `/lessons/[id]` : `ArcadeBackLink` « Module », `ArcadeHeader` (sur-titre « Leçon », titre, description), ligne d'infos (signes, XP, étoiles si connecté), section « Choisis ton mode » avec `ModeCardRow` (`modesForLesson('signs')`, `lessonId`, records de cette leçon) ou, sous 2 signes, le message « Il faut au moins 2 signes pour jouer. » ; puis la grille des signes, inchangée.

- [ ] **Step 1 : écrire `LessonPicker` et les trois pages.**
- [ ] **Step 2 : vérifications** — `npx vitest run && npx tsc --noEmit && npx eslint <fichiers touchés> && npm run build` (2 échecs connus seulement) ; `dotnet test lsf-api.Tests` ; `grep` des classes de l'ancien style → aucune ligne.
- [ ] **Step 3 : vérification visuelle** — `/jeux` connecté 1280 px (survol d'une carte) et 375 px (pas de débordement de page), `/jeux/quiz`, `/lessons/{id}` connecté.
- [ ] **Step 4 : CHANGELOG et commit** — « Page Jouer en cartes de modes avec record et difficulté ; choix du jeu depuis la page d'une leçon (#10). » ; `feat(front): page Jouer en cartes de modes` + `Closes #10`.
