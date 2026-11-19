# Lot 6 : coquille de jeu — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** donner aux 9 jeux une coquille commune au style angles coupés : en-tête de partie, boutons de réponse animés, combos, écran de fin animé (ticket #11).

**Architecture :** les règles (combo, étoiles) sont des fonctions pures dans `lib/`. Les briques de partie vivent dans `components/game/` et remplacent `components/brand/Game.tsx`, `brand/Loader.tsx` et les classes globales `choice*`. Chaque page de jeu garde sa logique ; seuls sa présentation et ses appels à la coquille changent.

**Tech Stack :** Next.js, Tailwind v4, framer-motion (déjà installé), Vitest + Testing Library.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 4.5, 5 points 4 et 5, 6).

## Global Constraints

- **Combos :** ×2 après 3 bonnes réponses d'affilée, ×3 après 6. Retour à ×1 à la première erreur.
- Décision du plan : le combo **multiplie les points** dans Vitesse seulement (seul jeu de réponses dont le score est en points). Dans Quiz, Mode inversé, Survie, Révision et Révision SRS, il s'affiche pendant la partie et le meilleur combo est rappelé sur l'écran de fin ; les scores en pourcentage ne changent pas. Mémoire, Constructeur et Défi du jour n'ont pas de combo (pas de suite de réponses).
- **Micro-animations :** la bonne réponse se remplit en biais, la mauvaise tremble.
- **Écran de fin :** le score défile, les étoiles tombent une à une, la barre d'XP se remplit, un bandeau « NIVEAU SUPÉRIEUR » apparaît en cas de passage de niveau. Deux actions : rejouer, continuer.
- **Étoiles :** 1 à partir de 50 %, 2 à partir de 80 %, 3 à 100 % (mêmes seuils que l'API). Défi du jour et Révision SRS : pas d'étoiles.
- Toutes les animations respectent `prefers-reduced-motion` : valeur finale affichée tout de suite, pas de tremblement.
- Aucune information portée uniquement par la couleur : une réponse juste ou fausse a une icône et un texte lu (« Bonne réponse », « Mauvaise réponse »).
- Vocabulaire : « Combo », « Record », « Niveau supérieur », « Rejouer », « Continuer ».
- Contraste AA : texte noir sur green, orange, yellow, blue ; blanc sur magenta et night.
- Les scores envoyés à l'API (lot 2) ne changent pas, sauf Vitesse (points multipliés par le combo).
- Plus aucune classe de l'ancien style dans les fichiers touchés ; `components/brand/Game.tsx` et `brand/Loader.tsx` sont supprimés quand plus rien ne les importe.
- Commandes front : `timeout 300 wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && <commande>"`.
- Branche `feat/11-coquille-de-jeu`, créée depuis `feat/10-page-jouer`.

## Review Focus

1. **Double clic sur une réponse** : une seule réponse comptée, le combo n'avance qu'une fois → test tâche 2 (`ChoiceButton` désactivé après réponse) et vérification des pages.
2. **Partie à 0 bonne réponse** : écran de fin sans étoile, « 0 étoile sur 3 », pas de bandeau de niveau, pas de division par zéro → test tâche 3.
3. **XP total inconnu** (complétion pas encore revenue, ou jeu sans complétion) : l'écran de fin affiche « +N XP » sans barre, pas de « NaN » → test tâche 3.
4. **Passage de niveau pile sur un palier** (99 → 100 XP) : bandeau affiché ; 80 → 95 XP : pas de bandeau → test tâche 3.
5. **Animations réduites** : le score final est visible immédiatement → test tâche 3.

---

### Task 1 : règles de combo et d'étoiles

**Files :**
- Create : `lsf-web/src/lib/combo.ts`, `lsf-web/src/lib/stars.ts`, `lsf-web/src/components/game/useCombo.ts`
- Test : `lsf-web/src/test/lib/combo.test.ts`, `lsf-web/src/test/lib/stars.test.ts`

**Interfaces :**
- Produces :
  - `comboMultiplier(streak: number): 1 | 2 | 3` ; `nextStreak(streak: number, isCorrect: boolean): number`.
  - `starsForPercent(percent: number): 0 | 1 | 2 | 3` ; `accuracyPercent(correct: number, total: number): number` (entier arrondi vers le bas, 0 si `total` vaut 0).
  - `useCombo(): { streak: number; multiplier: 1 | 2 | 3; best: 1 | 2 | 3; register: (isCorrect: boolean) => 1 | 2 | 3; reset: () => void }` : `register` renvoie le multiplicateur qui s'applique à la réponse qu'on vient de donner.

- [ ] **Step 1 : tests** — `comboMultiplier` : 0, 2 → 1 ; 3, 5 → 2 ; 6, 20 → 3. `nextStreak` : `(2, true)` → 3, `(5, false)` → 0. `starsForPercent` : 0/49 → 0, 50/79 → 1, 80/99 → 2, 100 → 3. `accuracyPercent(4, 5)` → 80, `(2, 3)` → 66, `(0, 0)` → 0. `useCombo` (`renderHook`) : trois bonnes réponses → `multiplier` 2 et la troisième `register` renvoie 2 ; une erreur → `multiplier` 1, `best` reste 2 ; `reset` → tout à 1 et 0.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire les trois fichiers.**
- [ ] **Step 4 : relancer** → vert.
- [ ] **Step 5 : commit** — `feat(front): règles de combo et d'étoiles` + `Refs #11`.

### Task 2 : briques de partie

**Files :**
- Create : `lsf-web/src/components/game/GameHeader.tsx`, `GameProgress.tsx`, `ComboBadge.tsx`, `ChoiceButton.tsx`, `AnswerFeedback.tsx`, `GameLoader.tsx`
- Modify : `lsf-web/src/app/globals.css` (animations `answer-fill` et `answer-shake`)
- Test : `lsf-web/src/test/components/game/gameParts.test.tsx`

**Interfaces :**
- Produces :
  - `GameHeader({ backHref, backLabel = 'Quitter', title, color = 'orange', right, combo })` : lien retour, titre dans un `CutBlock`, zone droite (score, compteur), `ComboBadge` si `combo` > 1.
  - `GameProgress({ value, label = 'Progression de la partie' })` : `role="progressbar"`, `aria-valuenow` borné entre 0 et 100.
  - `ComboBadge({ multiplier })` : rien à ×1 ; sinon « Combo ×2 » dans un `CutBlock` magenta, `role="status"`.
  - `ChoiceButton({ state, children, ...button })` avec `state: 'idle' | 'correct' | 'wrong' | 'dim'` : bouton `chalk` ; `correct` → fond vert qui se remplit en biais, icône coche, texte lu « Bonne réponse » ; `wrong` → fond orange, tremblement, icône croix, texte lu « Mauvaise réponse » ; `dim` → opacité 40 %. Désactivé dès que `state` n'est plus `idle`.
  - `AnswerFeedback({ isCorrect, correctAnswer, isLast, onNext })` : bandeau vert « Bonne réponse ! » ou orange « La bonne réponse était : {correctAnswer} », `SkewButton` « Suivante » ou « Voir les résultats ».
  - `GameLoader({ label = 'Chargement...' })` : `role="status"`, trois blocs coupés qui pulsent (`motion-reduce:animate-none`).

- [ ] **Step 1 : tests** — `ChoiceButton` : `idle` cliquable ; `correct` désactivé avec « Bonne réponse » ; `wrong` avec « Mauvaise réponse » ; un clic sur un bouton non `idle` n'appelle pas `onClick` (Review Focus 1). `ComboBadge` : rien à 1, « Combo ×3 » à 3. `GameProgress` : `value` 150 → `aria-valuenow` 100. `AnswerFeedback` : les deux textes, libellé du bouton selon `isLast`, `onNext` appelé. `GameHeader` : lien retour, titre, badge de combo.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire les composants et les deux animations** (désactivées sous `prefers-reduced-motion: reduce`).
- [ ] **Step 4 : relancer** → vert.
- [ ] **Step 5 : commit** — `feat(front): briques de partie au style angles coupés` + `Refs #11`.

### Task 3 : écran de fin animé

**Files :**
- Create : `lsf-web/src/components/game/GameEnd.tsx`, `lsf-web/src/components/game/useCountUp.ts`
- Test : `lsf-web/src/test/components/game/GameEnd.test.tsx`

**Interfaces :**
- Consumes : `Stars`, `ArcadeTitle`, `CutBlock`, `SkewButton`, `getLevelFromXp`, `comboMultiplier`.
- Produces :
  - `useCountUp(target: number, durationMs = 900): number` : monte de 0 à `target` ; renvoie `target` tout de suite si les animations sont réduites.
  - `GameEnd({ title, score, scoreSuffix, scoreLabel, stars, xpEarned, xpTotalAfter, bestCombo, onReplay, continueHref, continueLabel = 'Continuer', extra })` : `score: number`, `scoreSuffix?: string` (« / 10 », « % », « points »), `scoreLabel?: string`, `stars?: 0 | 1 | 2 | 3` (absent = pas d'étoiles), `xpEarned?: number`, `xpTotalAfter?: number | null`, `bestCombo?: 1 | 2 | 3`.
  - Bandeau « Niveau supérieur » (`role="status"`) quand `getLevelFromXp(xpTotalAfter).level` dépasse celui de `xpTotalAfter - xpEarned`.

- [ ] **Step 1 : tests** (animations réduites simulées par un mock de `useReducedMotion` de framer-motion renvoyant `true`) :
  - score final « 8 » et suffixe « / 10 » visibles tout de suite (Review Focus 5) ;
  - `stars={2}` → image « 2 étoiles sur 3 » ; `stars` absent → aucune image d'étoiles ; `stars={0}` → « 0 étoile sur 3 » (Review Focus 2) ;
  - `xpEarned={15}`, `xpTotalAfter={95}` → « +15 XP », barre présente, pas de bandeau ; `xpTotalAfter={100}` → bandeau « Niveau supérieur » avec « Niveau 2 » (Review Focus 4) ;
  - `xpEarned={15}` sans `xpTotalAfter` → « +15 XP », pas de barre, pas de « NaN » (Review Focus 3) ;
  - `bestCombo={3}` → « Meilleur combo ×3 » ; `bestCombo={1}` → rien ;
  - « Rejouer » appelle `onReplay` ; « Continuer » est un lien vers `continueHref`.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire `useCountUp` et `GameEnd`** — étoiles en `motion.span` qui tombent une à une (décalage 0,25 s), barre d'XP en 10 segments comme la barre de joueur.
- [ ] **Step 4 : relancer** → vert.
- [ ] **Step 5 : commit** — `feat(front): écran de fin de partie animé` + `Refs #11`.

### Task 4 : Quiz, Mode inversé, Révision

**Files :**
- Modify : `lsf-web/src/components/quiz/QuizQuestion.tsx`, `QuizResult.tsx`, `lsf-web/src/app/quiz/[lessonId]/page.tsx`, `lsf-web/src/app/jeux/inverse/[lessonId]/page.tsx`, `lsf-web/src/app/jeux/revision/[lessonId]/page.tsx`, `lsf-web/src/components/leaderboard/Leaderboard.tsx`

- [ ] **Step 1 :** remplacer en-tête, progression, boutons de réponse, bandeau de retour et écran de fin par la coquille ; brancher `useCombo` (affichage + `bestCombo`) ; étoiles de fin = `starsForPercent(accuracyPercent(bonnes, total))` ; `xpTotalAfter` = `completion?.newXpTotal`. La logique de partie et les appels API ne changent pas.
- [ ] **Step 2 :** `Leaderboard` au nouveau style (il apparaît dans les écrans de fin).
- [ ] **Step 3 :** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src --quiet` (aucune nouvelle erreur ; celles d'`inverse` et de `revision` disparaissent si la ligne en cause est réécrite), `grep` de l'ancien style sur les fichiers touchés → aucune ligne.
- [ ] **Step 4 : commit** — `feat(front): quiz, mode inversé et révision sur la nouvelle coquille` + `Refs #11`.

### Task 5 : Vitesse et Survie

**Files :** `lsf-web/src/app/jeux/vitesse/[lessonId]/page.tsx`, `lsf-web/src/app/jeux/survie/[lessonId]/page.tsx`

- [ ] **Step 1 :** même migration. Vitesse : les points d'une réponse sont multipliés par la valeur renvoyée par `register`. Survie : combo affiché.
- [ ] **Step 2 :** vérifications comme à la tâche 4.
- [ ] **Step 3 : commit** — `feat(front): vitesse et survie sur la nouvelle coquille, combos` + `Refs #11`.

### Task 6 : Mémoire et Constructeur

**Files :** `lsf-web/src/app/jeux/memoire/[lessonId]/page.tsx`, `lsf-web/src/app/jeux/constructeur/[lessonId]/page.tsx`

- [ ] **Step 1 :** même migration, sans combo. Étoiles de fin : Mémoire = `accuracyPercent(paires, coups)` ; Constructeur = `accuracyPercent(phrases réussies, phrases)`.
- [ ] **Step 2 :** vérifications.
- [ ] **Step 3 : commit** — `feat(front): mémoire et constructeur sur la nouvelle coquille` + `Refs #11`.

### Task 7 : Défi du jour, Révision SRS, leçon de phrases, nettoyage

**Files :**
- Modify : `lsf-web/src/app/jeux/defi/page.tsx`, `lsf-web/src/app/jeux/srs/page.tsx`, `lsf-web/src/app/lecon-phrases/[id]/page.tsx`, `CHANGELOG.md`
- Delete : `lsf-web/src/components/brand/Game.tsx`, `lsf-web/src/components/brand/Loader.tsx` (si plus importés)

- [ ] **Step 1 :** même migration (pas d'étoiles ; combo dans SRS). Leçon de phrases : en-tête `arcade`, progression `GameProgress`, cartes de mode pour le Constructeur.
- [ ] **Step 2 :** supprimer `brand/Game.tsx` et `brand/Loader.tsx` s'ils ne sont plus importés.
- [ ] **Step 3 :** vérifications complètes + `npm run build`.
- [ ] **Step 4 : vérification visuelle** — une partie de quiz jouée jusqu'à l'écran de fin (captures : question, bonne réponse, écran de fin), 1280 et 375 px.
- [ ] **Step 5 : CHANGELOG et commit** — « Jeux : nouvelle coquille, réponses animées, combos ×2 et ×3, écran de fin animé avec étoiles et barre d'XP (#11). » ; `feat(front): défi, révision SRS et leçon de phrases sur la nouvelle coquille` + `Closes #11`.
