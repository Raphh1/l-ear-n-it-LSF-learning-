# Lot 4 : modules et leçons — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** passer la liste des modules et la page d'un module au style angles coupés, avec les étoiles, les cadenas et le boss du lot 2 (ticket #9).

**Architecture :** de petites briques réutilisables dans `components/arcade/` (en-tête de page, lien retour, champ, étoiles, jauge à segments, squelette), puis `ModuleCard`, `LessonRow` et `BossRow` dans `components/modules/`. Les pages gardent leurs fonctions actuelles (recherche, niveaux, modules du jour, section phrases) ; seule la présentation change, plus les étoiles et les cadenas.

**Tech Stack :** Next.js, Tailwind v4, composants `arcade` des lots 1 et 3, Vitest.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 3, 4.3, 5, 6).

## Global Constraints

- Une leçon affiche ses **étoiles** (0 à 3) ou un **cadenas**. Le **boss** est la dernière entrée de la liste, verrouillé tant que toutes les leçons n'ont pas au moins 1 étoile.
- Le verrouillage est indicatif : une leçon verrouillée n'est pas un lien (`aria-disabled`), rien de plus.
- Aucune information portée uniquement par la couleur : étoiles et cadenas ont un texte accessible (« 2 étoiles sur 3 », « Verrouillée »).
- Visiteur (`progress` null) : ni étoile ni cadenas, toutes les leçons sont des liens ; le boss affiche « Connecte-toi pour le débloquer ».
- Le mode boss se joue au lot 7 (#12) : ici, un boss ouvert affiche « Bientôt disponible », sans lien. `BossRow` reçoit un `href` optionnel que le lot 7 renseignera.
- Couleurs : vocabulaire `yellow`, phrases `blue`, boss `magenta`. Texte noir sur jaune et bleu, blanc sur magenta et noir.
- Style : fond blanc, coins coupés, coins carrés ailleurs ; ni ombres, ni arrondis, ni dégradés. Plus aucune classe de l'ancien style (`btn*`, `panel`, `sticker`, `tile`, `press`, `field`, `skeleton`, `bar`, `page-title`, `shadow-hard*`, `bg-sun|tomato|ocean|mint|paper|ink`, `text-ink`, `border-ink`, `font-display`) dans les fichiers touchés.
- `prefers-reduced-motion` : le squelette ne pulse pas.
- Commandes front : `wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && <commande>"`.
- Branche `feat/9-modules-lecons`, créée depuis `feat/8-accueil`.

## Review Focus

1. **Visiteur** : aucune leçon verrouillée, pas d'étoiles, le boss invite à se connecter → tests tâches 2 et 3.
2. **Module sans leçon** : pas de boss affiché, message « Aucune leçon pour l'instant » → test tâche 3.
3. **Leçon verrouillée au clavier** : elle n'est pas focalisable comme un lien et son état est lu (« Verrouillée ») → test tâche 3.
4. **Leçon de phrases** : lien vers `/lecon-phrases/{id}`, pas `/lessons/{id}` → test tâche 3.
5. **Titres longs sur 375 px** : ils passent à la ligne sans pousser les étoiles hors de l'écran → vérification visuelle tâche 3.

---

### Task 1 : briques réutilisables

**Files :**
- Create : `lsf-web/src/components/arcade/Stars.tsx`, `SegmentMeter.tsx`, `ArcadeHeader.tsx`, `ArcadeBackLink.tsx`, `ArcadeInput.tsx`, `Skeleton.tsx`
- Test : `lsf-web/src/test/components/arcade/Stars.test.tsx`, `SegmentMeter.test.tsx`

**Interfaces :**
- Produces :
  - `Stars({ count, size? }: { count: number; size?: 'sm' | 'md' })` : 3 étoiles inclinées, `count` pleines ; `role="img"`, `aria-label` « {n} étoile(s) sur 3 » (« 0 étoile sur 3 », « 1 étoile sur 3 », « 2 étoiles sur 3 »).
  - `SegmentMeter({ value, max = 3, label }: { value: number; max?: number; label: string })` : segments inclinés, `role="meter"`, `aria-valuenow`, `aria-valuemax`, `aria-label={label}`.
  - `ArcadeHeader({ kicker?, kickerColor = 'yellow', title, children?, actions? })` : sur-titre en `CutBlock cut="sm"`, `ArcadeTitle as="h1" size="xl"`, texte d'intro.
  - `ArcadeBackLink({ href, children })` : lien avec flèche, `font-title` majuscules italiques, soulignement au survol.
  - `ArcadeInput` : `forwardRef<HTMLInputElement, InputHTMLAttributes>`, fond `chalk`, filet bas 3 px `night`, contour orange au focus.
  - `Skeleton({ className })` : bloc `bg-chalk animate-pulse motion-reduce:animate-none`, `aria-hidden`.

- [ ] **Step 1 : tests** — `Stars` : libellés pour 0, 1, 2 et 3 ; nombre de segments pleins (`data-filled`). `SegmentMeter` : `aria-valuenow` 2, `aria-valuemax` 3, 2 segments pleins sur 3.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire les six composants.**
- [ ] **Step 4 : relancer** → vert.
- [ ] **Step 5 : commit** — `feat(front): étoiles, jauge, en-tête, lien retour, champ et squelette au style angles coupés` + `Refs #9`.

### Task 2 : liste des modules

**Files :**
- Modify : `lsf-web/src/components/modules/ModuleCard.tsx`, `lsf-web/src/app/modules/page.tsx`
- Move : `components/home/DailyModules.tsx` → `components/modules/DailyModules.tsx` (seule la page Modules l'utilise)
- Test : `lsf-web/src/test/components/modules/ModuleCard.test.tsx`

**Interfaces :**
- Consumes : `Stars`, `SegmentMeter`, `ArcadeHeader`, `ArcadeInput`, `Skeleton`, `CutBlock`, `ArcadeTitle` ; `Module.progress` (lot 2).
- Produces : `ModuleCard({ module }: { module: Module })` inchangé côté appelants.

`ModuleCard` : `CutBlock` blanc bordé (`border-2 border-night`), bandeau du haut à la couleur du type (`yellow` vocabulaire, `blue` phrases) avec le type et le nombre de leçons, titre `ArcadeTitle size="md"`, description sur 2 lignes, `SegmentMeter` du niveau (« Niveau du module »). Connecté : « {starsEarned} / {starsMax} étoiles » et, si `bossUnlocked`, un badge `CutBlock color="magenta"` « Boss prêt ». Au survol, la carte se décale de 4 px vers le haut (`motion-reduce:transform-none`).

Page : `ArcadeHeader` (sur-titre « Apprendre », titre « Modules »), recherche `ArcadeInput`, liens d'ancre vers les niveaux en `font-title` majuscules, modules du jour, sections par niveau, section phrases ; le bouton flottant « Phrases » devient un `SkewButton`. L'encart « Tu débutes en LSF ? » devient un `CutBlock color="green"`.

- [ ] **Step 1 : tests de `ModuleCard`** — visiteur : pas de texte « étoiles » ; connecté `{ starsEarned: 4, starsMax: 15, bossUnlocked: false }` : « 4 / 15 étoiles », pas de « Boss prêt » ; `bossUnlocked: true` : « Boss prêt » ; lien vers `/modules/{id}`.
- [ ] **Step 2 : lancer, voir échouer** (pas de texte « étoiles »).
- [ ] **Step 3 : écrire `ModuleCard`, déplacer et restyler `DailyModules`, restyler la page.**
- [ ] **Step 4 : relancer** → vert ; `grep` des classes de l'ancien style sur les fichiers touchés → aucune ligne.
- [ ] **Step 5 : commit** — `feat(front): liste des modules au style angles coupés, avec étoiles` + `Refs #9`.

### Task 3 : page d'un module (leçons, cadenas, boss)

**Files :**
- Create : `lsf-web/src/components/modules/LessonRow.tsx`, `lsf-web/src/components/modules/BossRow.tsx`
- Modify : `lsf-web/src/app/modules/[id]/page.tsx`, `CHANGELOG.md`
- Test : `lsf-web/src/test/components/modules/LessonRow.test.tsx`, `BossRow.test.tsx`

**Interfaces :**
- Consumes : `Stars`, `SegmentMeter`, `ArcadeHeader`, `ArcadeBackLink`, `Skeleton`, `CutBlock` ; `LessonSummary.progress`, `ModuleDetail.progress`.
- Produces :
  - `LessonRow({ lesson, number }: { lesson: LessonSummary; number: number })`.
  - `BossRow({ progress, isVisitor, href }: { progress: ModuleProgress | null | undefined; isVisitor: boolean; href?: string })`.

`LessonRow` : bande `chalk` coupée en biais à droite (même `clip-path` que les options du menu), numéro dans un `CutBlock` jaune (bleu pour une leçon de phrases), titre, nombre de signes ou de phrases, `Stars` à droite. Verrouillée : `div` `aria-disabled="true"`, opacité 60 %, icône cadenas et texte « Verrouillée » à la place des étoiles. Sinon : lien vers `/lessons/{id}` ou `/lecon-phrases/{id}`.

`BossRow` : bande `magenta` pleine, texte blanc, « BOSS » en `ArcadeTitle`, sous-titre « Tous les signes du module, 3 vies ». État : visiteur → « Connecte-toi pour le débloquer » ; verrouillé → cadenas + « Toutes les leçons à 1 étoile pour l'ouvrir » ; ouvert sans `href` → « Bientôt disponible » ; ouvert avec `href` → lien.

Page : `ArcadeBackLink` « Modules », `ArcadeHeader` (sur-titre « Vocabulaire » ou « Phrases », titre du module, description), ligne d'infos (nombre de leçons, `SegmentMeter` du niveau), progression connecté en `SegmentMeter` « Étoiles du module » (`starsEarned` / `starsMax`) avec le texte « {n} / {max} étoiles ». Liste `ol` des `LessonRow`, puis `BossRow` si le module a au moins une leçon ; sinon « Aucune leçon pour l'instant ». L'appel à `progressApi.getMe()` disparaît : `progress` vient du module.

- [ ] **Step 1 : tests** — `LessonRow` : ouverte avec 2 étoiles → lien `/lessons/l1` et image « 2 étoiles sur 3 » ; verrouillée → pas de lien, texte « Verrouillée », `aria-disabled` ; phrases → lien `/lecon-phrases/l1` ; visiteur (`progress` null) → lien, pas d'étoiles. `BossRow` : les quatre états ci-dessus, et le lien quand `href` est fourni.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire `LessonRow`, `BossRow` et la page.**
- [ ] **Step 4 : vérifications** — `npx vitest run && npx tsc --noEmit && npx eslint <fichiers touchés> && npm run build` (seulement les 2 échecs connus) ; `grep` des classes de l'ancien style → aucune ligne.
- [ ] **Step 5 : vérification visuelle** (`./start-local.sh`, `shot.mjs`) : `/modules` et `/modules/{id}` en visiteur et connecté, 1280 et 375 px, pas de débordement.
- [ ] **Step 6 : CHANGELOG et commit** — « Modules et leçons au style angles coupés : étoiles, cadenas et boss (#9). » ; `feat(front): page module avec étoiles, cadenas et boss` + `Closes #9`.
