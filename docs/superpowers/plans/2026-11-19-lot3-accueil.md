# Lot 3 : accueil en menu principal — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** remplacer la page d'accueil par le menu principal de l'écran G : options inclinées à gauche, panneau d'aperçu à droite, version téléphone et version visiteur (ticket #8).

**Architecture :** un composant générique `MainMenu` (liste d'options + aperçu) dans `components/arcade/menu/`, alimenté par une liste d'options que construit un hook `useHomeMenu` à partir des API existantes. Le choix de la leçon à continuer est une fonction pure testée. La page `app/page.tsx` ne fait plus qu'assembler.

**Tech Stack :** Next.js (App Router), Tailwind v4, composants `arcade` du lot 1, Vitest + Testing Library.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 4.2 et 6). Maquette : `.superpowers/brainstorm/2026-11-02-refonte-jeu/game-menu.html`, écran G.

## Global Constraints

- Options dans cet ordre : **Continuer / Jouer / Défi du jour / Classement**, chacune avec un sous-titre clair. Visiteur : **Commencer** (inscription) à la place de Continuer, sans barre de joueur.
- Couleurs des options (contraste AA, comme au lot 1 ; texte noir sur orange et bleu, contrairement à la maquette) : Continuer et Commencer `orange`, Jouer `blue`, Défi du jour `magenta`, Classement `night` (texte jaune).
- L'option survolée, ayant le focus ou sélectionnée s'allonge (78 % → 96 % de la colonne) et prend sa couleur ; les autres sont en `chalk`. Coupe en biais à droite : `clip-path: polygon(0 0, 100% 0, calc(100% - 18px) 100%, 0 100%)`.
- Panneau d'aperçu de la couleur de l'option : grande lettre en filigrane, sur-titre, titre en `ArcadeTitle`, 2 ou 3 chiffres, un `SkewButton` (« Jouer », ou « S'inscrire » pour le visiteur).
- Téléphone (< `md`) : le panneau de la première option en haut sur toute la largeur, puis les autres options empilées en bandes pleine largeur.
- Navigation clavier : chaque option est un lien ; le focus sélectionne ; flèches haut et bas pour passer d'une option à l'autre.
- `prefers-reduced-motion` : pas de transition de largeur (`motion-reduce:transition-none`).
- Mentions des vidéos Elix conservées en pied de page (« Vidéos de signes : Elix, dictionnaire vivant en LSF. »).
- Les anciens composants d'accueil non utilisés ailleurs sont supprimés (`HeroSection`, `HowItWorksSection`, `home/DailyChallenge`, `ExploreSection`). `DailyModules` reste, la page Modules l'utilise.
- Pas de nouvel endpoint : `modulesApi`, `dailyApi`, `scoresApi`, `signsApi`, `categoriesApi` suffisent.
- Commandes front : `wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && <commande>"`.
- Branche `feat/8-accueil`, créée depuis `feat/7-api-progression`.

## Review Focus

1. **Tous les modules terminés** (boss ouverts partout) : Continuer propose quand même quelque chose (premier module, première leçon), pas un menu vide → test tâche 1.
2. **Aucun module publié ou API en erreur** : l'accueil s'affiche avec Jouer, Défi et Classement ; Continuer pointe vers `/modules` → test tâche 1 et tâche 3.
3. **Connecté mais progression absente** (`progress` null, API d'avant le lot 2) : on prend le premier module et sa première leçon ouverte → test tâche 1.
4. **Utilisateur absent du classement** : sous-titre neutre « Les meilleurs joueurs », pas « Tu es undefinede » → test tâche 3.
5. **Clavier** : flèche bas sur la dernière option ne sort pas de la liste (on reste sur la dernière) → test tâche 2.

---

### Task 1 : choisir la leçon à continuer

**Files :**
- Create : `lsf-web/src/lib/continueLesson.ts`
- Test : `lsf-web/src/test/lib/continueLesson.test.ts`

**Interfaces :**
- Consumes : types `Module`, `ModuleDetail`, `LessonSummary` (lot 2, avec `progress`).
- Produces :
  - `pickModuleToContinue(modules: Module[]): Module | null` : le premier module (ordre reçu) avec au moins une leçon et `progress?.bossUnlocked !== true` ; à défaut le premier module avec au moins une leçon ; `null` s'il n'y en a aucun.
  - `pickLessonToContinue(module: ModuleDetail): { lesson: LessonSummary; number: number } | null` : la première leçon ouverte sans étoile (`progress` absent compte comme ouverte et sans étoile) ; à défaut la première leçon ; `number` commence à 1.

- [ ] **Step 1 : tests**

`pickModuleToContinue` : `[]` → null ; `[m1 (lessonCount 0), m2]` → m2 ; `[m1 (bossUnlocked), m2 (starsEarned 2)]` → m2 ; `[m1 (bossUnlocked), m2 (bossUnlocked)]` → m1 ; `[m1 (progress null), m2]` → m1.

`pickLessonToContinue` : leçons `[(2, ouverte), (0, ouverte), (0, verrouillée)]` → la 2e, `number` 2 ; toutes à 3 étoiles → la 1re, `number` 1 ; `progress` null partout → la 1re ; aucune leçon → null.

- [ ] **Step 2 : lancer, voir échouer** — `npx vitest run src/test/lib/continueLesson.test.ts` → échec d'import.
- [ ] **Step 3 : écrire `continueLesson.ts`.**
- [ ] **Step 4 : relancer** → vert.
- [ ] **Step 5 : commit** — `feat(front): choix de la leçon à continuer` + `Refs #8`.

### Task 2 : composant `MainMenu`

**Files :**
- Create : `lsf-web/src/components/arcade/menu/types.ts`, `MenuOption.tsx`, `MenuPreview.tsx`, `MainMenu.tsx`
- Test : `lsf-web/src/test/components/arcade/MainMenu.test.tsx`

**Interfaces :**
- Consumes : `ArcadeTitle`, `SkewButton`, `ArcadeColor`, `surfaceClass` (lot 1).
- Produces :
  - `interface MenuItem { id: string; label: string; subtitle: string; href: string; color: ArcadeColor; preview: MenuPreviewData }`
  - `interface MenuPreviewData { kicker: string; title: string; letter: string; stats: { label: string; value: string }[]; action: string }`
  - `MainMenu({ items }: { items: MenuItem[] })`.

- [ ] **Step 1 : tests**

Avec trois options (`Continuer`, `Jouer`, `Défi du jour`) :
- chaque option est un lien vers son `href` et montre son sous-titre ;
- au départ, l'aperçu (`role="region"`, `aria-label="Aperçu"`) montre le titre de la première option ;
- `mouseEnter` sur Jouer → l'aperçu montre le titre de Jouer ; `focus` sur Défi → celui de Défi ;
- l'option sélectionnée porte `aria-current="true"` ;
- flèche bas depuis la dernière option → la dernière reste sélectionnée (Review Focus 5) ; flèche haut depuis la deuxième → la première ;
- le bouton d'action de l'aperçu est un lien vers le `href` de l'option sélectionnée.

- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire les composants**

`MenuOption` : lien `font-title` majuscules italiques `text-2xl md:text-3xl`, sous-titre en `font-text` gras `text-xs` ; largeur `w-[78%]` → `w-[96%]` quand sélectionnée, `transition-[width] duration-200 motion-reduce:transition-none`. `MenuPreview` : bloc `CutBlock`-like avec `cut="lg"`, lettre `font-title text-[12rem] opacity-15` en bas à droite, `aria-hidden`. `MainMenu` : deux colonnes à partir de `md` ; en dessous, l'aperçu de la première option en lien plein largeur, puis les autres options en bandes (`w-full`).

- [ ] **Step 4 : relancer** → vert.
- [ ] **Step 5 : commit** — `feat(front): menu principal à options inclinées et panneau d'aperçu` + `Refs #8`.

### Task 3 : données du menu et nouvelle page d'accueil

**Files :**
- Create : `lsf-web/src/components/home/useHomeMenu.ts`, `lsf-web/src/components/home/homeMenuItems.ts`
- Modify : `lsf-web/src/app/page.tsx`
- Delete : `components/home/HeroSection.tsx`, `HowItWorksSection.tsx`, `DailyChallenge.tsx`, `ExploreSection.tsx`
- Modify : `CHANGELOG.md`
- Test : `lsf-web/src/test/components/home/homeMenuItems.test.ts`

**Interfaces :**
- Consumes : `pickModuleToContinue`, `pickLessonToContinue` (tâche 1), `MenuItem` (tâche 2).
- Produces :
  - `buildHomeMenuItems(data: HomeMenuData): MenuItem[]` (pure), avec `HomeMenuData = { username: string | null; continueTo: { moduleTitle: string; lessonTitle: string; lessonId: string; number: number; moduleStars: string } | null; signCount: number | null; moduleCount: number | null; daily: { alreadyPlayed: boolean; wasCorrect: boolean | null } | null; leaderboard: { username: string; totalScore: number; rank: number }[] }`.
  - `useHomeMenu(): MenuItem[]` (appels API, erreurs ignorées comme aujourd'hui).

Contenu des options :

| Option | Sous-titre | Aperçu (sur-titre / titre / chiffres) | Lien |
|---|---|---|---|
| Continuer | « {module} · leçon {n} » | « Continuer » / titre de la leçon / Étoiles du module, Leçon n | `/lessons/{id}` |
| Continuer sans données | « Choisis ton premier module » | « Continuer » / « Modules » / nombre de modules | `/modules` |
| Commencer (visiteur) | « Crée ton compte, c'est gratuit » | « Bienvenue » / « Apprends la LSF en jouant » / Signes, Modules | `/register`, action « S'inscrire » |
| Jouer | « 9 modes de jeu » | « Jouer » / « Choisis ton mode » / Modes 9 | `/jeux` |
| Défi du jour | « 1 signe, tout le monde joue le même » | « Défi du jour » / « À jouer », « Réussi » ou « Raté » | `/jeux/defi` |
| Classement | « Tu es en tête » au rang 1, sinon « Tu es {rang}e » si présent, sinon « Les meilleurs joueurs » | « Classement » / « Top 3 » / 3 premiers (pseudo, points) | `/jeux/classement` |

La lettre en filigrane est la première lettre du titre de l'aperçu.

- [ ] **Step 1 : tests de `buildHomeMenuItems`**

- visiteur (`username` null) → ids `['commencer', 'jouer', 'defi', 'classement']`, Commencer pointe vers `/register` ;
- connecté avec `continueTo` → première option `continuer`, sous-titre « Alphabet · leçon 3 », lien `/lessons/{id}` ;
- connecté sans `continueTo` → lien `/modules` (Review Focus 2) ;
- classement : `rank` 1 → « Tu es en tête », `rank` 14 → « Tu es 14e », utilisateur absent → « Les meilleurs joueurs » (Review Focus 4) ;
- défi `alreadyPlayed` + `wasCorrect` → titre « Réussi ».

- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire `homeMenuItems.ts`, `useHomeMenu.ts` et la page**

`useHomeMenu` charge en parallèle : modules → `pickModuleToContinue` → détail du module → `pickLessonToContinue` (seulement si connecté) ; `signsApi.getAll({ page: 1, pageSize: 1 })` pour le nombre de signes ; `dailyApi.getToday()` ; `scoresApi.getGlobalLeaderboard()`. La page : `<main>` avec `MainMenu` dans `max-w-6xl`, puis un pied de page sobre (fond `night`, logo, mention Elix). Supprimer les composants d'accueil inutilisés.

- [ ] **Step 4 : vérifications** — `npx vitest run && npx tsc --noEmit && npx eslint <fichiers touchés> && npm run build` : seulement les 2 échecs connus.
- [ ] **Step 5 : vérification visuelle** (`./start-local.sh`, `shot.mjs`) : visiteur et connecté, 1280 px et 375 px ; survol d'une option (capture après `dispatchEvent('mouseover')`) ; aucun débordement horizontal à 375 px.
- [ ] **Step 6 : CHANGELOG et commit** — « Accueil en menu principal : Continuer, Jouer, Défi du jour, Classement, avec aperçu (#8). » ; commit `feat(front): accueil en menu principal` + `Closes #8`.
