# Lot 9 : nettoyage — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** supprimer l'ancien style, rediriger `/quiz` vers `/jeux/quiz` et vérifier l'accessibilité de la refonte (ticket #14).

**Architecture :** le Quiz vit désormais sous `/jeux/quiz/[lessonId]` ; `next.config.ts` redirige les anciennes adresses. `globals.css` ne garde que les jetons « angles coupés » et les variables shadcn utilisées par les formulaires. La vérification d'accessibilité combine des tests automatiques (contraste) et des contrôles dans Chrome sans interface (clavier, animations réduites), consignés dans un court rapport.

**Tech Stack :** Next.js (redirections de `next.config.ts`), Tailwind v4, Vitest, Chrome sans interface via CDP.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 6 « Doublon de routes », « Nettoyage », « Accessibilité »).

## Global Constraints

- On garde `/jeux/*` et on redirige `/quiz/*` (redirection permanente).
- Supprimer les jetons et polices de l'ancien style : Bricolage Grotesque, Atkinson Hyperlegible, couleurs `paper`, `ink`, `sun`, `tomato`, `ocean`, `mint`, ombres `shadow-hard*`, classes `.panel`, `.btn`, `.field`, `.sticker`, `.tile`, `.skeleton`, `.bar`, `.choice*`, `.video-frame`, `.notice*`, `.link`, `.page-title`, animation `hop`. Supprimer les composants devenus inutiles (`components/brand/*`, `components/ui/button|card|input`).
- Accessibilité (exigence) : animations et transition respectent `prefers-reduced-motion` ; contraste AA du texte sur les aplats ; navigation clavier dans le menu et les cartes ; aucune information portée uniquement par la couleur.
- Aucun test ne casse ; le build passe ; aucune page n'utilise une classe supprimée.
- Branche `feat/14-nettoyage`, créée depuis `feat/13-autres-pages`.

## Review Focus

1. **Lien direct vers `/quiz/{id}`** (favori, historique de navigateur) : arrive sur `/jeux/quiz/{id}` → test tâche 1.
2. **Classe supprimée encore utilisée** quelque part : rien ne s'afficherait sans style → `grep` tâche 2.
3. **Sélection de texte** : reste lisible (jaune et noir) après la suppression de `sun` et `ink` → tâche 2.
4. **Clavier** : chaque lien et bouton du menu principal et des cartes de modes a un contour de focus visible → contrôle tâche 3.
5. **Animations réduites** : pas de volet entre les pages, pas de tremblement → contrôle tâche 3.

---

### Task 1 : `/quiz` redirigé vers `/jeux/quiz`

**Files :**
- Move : `app/quiz/[lessonId]/page.tsx` → `app/jeux/quiz/[lessonId]/page.tsx` (remplace le fichier de réexport)
- Delete : `app/quiz/page.tsx`
- Modify : `lsf-web/next.config.ts` (`redirects()`), `lsf-web/src/proxy.ts` (préfixe `/quiz` inutile)
- Test : `lsf-web/src/test/config/redirects.test.ts`

- [ ] **Step 1 : test** — `nextConfig.redirects()` contient `{ source: '/quiz', destination: '/jeux/quiz', permanent: true }` et `{ source: '/quiz/:lessonId', destination: '/jeux/quiz/:lessonId', permanent: true }`.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : déplacer la page, supprimer l'ancienne liste, ajouter les redirections.**
- [ ] **Step 4 : relancer** → vert ; `curl -I http://localhost:8000/quiz/x` → `308` vers `/jeux/quiz/x` après reconstruction.
- [ ] **Step 5 : commit** — `refactor(front): /quiz redirigé vers /jeux/quiz` + `Refs #14`.

### Task 2 : suppression de l'ancien style

**Files :** `lsf-web/src/app/globals.css`, `lsf-web/src/app/layout.tsx` ; supprimer `components/brand/*`, `components/ui/button.tsx`, `card.tsx`, `input.tsx`.

- [ ] **Step 1 :** vérifier qu'aucun fichier n'importe ces composants ni n'emploie ces classes (`grep`).
- [ ] **Step 2 :** retirer de `globals.css` le bloc des jetons de l'ancien style, la règle `h1…h4 { font-display }`, la couche `components` et `hop` ; `::selection` passe en jaune et noir ; retirer Bricolage et Atkinson de `layout.tsx`.
- [ ] **Step 3 : vérifications** — vitest, tsc, `eslint src --quiet`, build ; `grep` des jetons et classes supprimés dans `src/` → aucune ligne ; captures de contrôle (accueil, module, partie, profil) identiques à celles des lots précédents.
- [ ] **Step 4 : commit** — `chore(front): suppression de l'ancien style néo-brutaliste` + `Refs #14`.

### Task 3 : vérification de l'accessibilité

**Files :**
- Test : `lsf-web/src/test/lib/contrast.test.ts` (paires texte / aplat)
- Create : `docs/accessibilite-refonte.md`
- Modify : `CHANGELOG.md`

- [ ] **Step 1 : test de contraste** — pour chaque couleur de `surfaceClass`, le rapport entre `TEXT_ON[couleur]` et la couleur est ≥ 4,5 ; jaune sur noir ≥ 4,5 (options et cartes « night »).
- [ ] **Step 2 : contrôles dans Chrome sans interface** — (a) clavier : Tab sur l'accueil et la page Jouer, capture du focus sur une option du menu et une carte ; (b) `prefers-reduced-motion: reduce` émulé : navigation entre deux pages sans volet, et une mauvaise réponse sans tremblement (animation `none`).
- [ ] **Step 3 : rapport** — `docs/accessibilite-refonte.md` : critères vérifiés, méthode, résultat, limites (pas d'audit avec lecteur d'écran réel).
- [ ] **Step 4 : CHANGELOG et commit** — « Nettoyage : ancien style supprimé, /quiz redirigé vers /jeux/quiz, vérification d'accessibilité (#14). » ; `docs(refonte): vérification de l'accessibilité` + `Closes #14`.
