# Lot 8 : autres pages — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** passer au style angles coupés toutes les pages restantes, sans changer leurs fonctions (ticket #13).

**Architecture :** restylage page par page avec les briques `arcade` et `game` des lots précédents. Deux briques de formulaire s'ajoutent (`ArcadeField`, `FormMessage`) pour les pages de compte. Aucune logique ni aucun appel API ne change, sauf mention contraire.

**Tech Stack :** Next.js, Tailwind v4, composants `arcade`, Vitest.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 3, 4.6, 6, 7).

## Global Constraints

- Pages concernées (section 4.6) : dictionnaire, fiche signe, favoris, profil, classement, paramètres (et changement de mot de passe, suppression du compte), connexion, inscription, mot de passe oublié, réinitialisation, hors ligne. Défi du jour et révision SRS sont déjà faits (lot 6).
- **Pas de changement de fonctionnalité.**
- Style : fond blanc, blocs à plat aux coins coupés, coins carrés ailleurs, ni ombres, ni arrondis, ni dégradés ; titres Barlow Condensed majuscules italiques ; boutons d'action `SkewButton`.
- Contraste AA, information jamais portée par la seule couleur, `prefers-reduced-motion` respecté.
- Formulaires : chaque champ a un libellé visible relié (`htmlFor`), l'erreur est reliée par `aria-describedby` et annoncée (`role="alert"`).
- Après le lot, plus aucune classe de l'ancien style dans `app/` ni `components/` (hors `app/quiz/page.tsx`, supprimée au lot 9) ; les composants `components/brand/*` ne sont plus importés.
- Les 2 tests déjà en échec (#1 : `ProfileXpBar`, `DailyQuestsWidget`) restent hors périmètre ; aucun autre test ne doit casser.
- Commandes front : `timeout 300 wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && …"`.
- Branche `feat/13-autres-pages`, créée depuis `feat/12-boss`.

## Review Focus

1. **Erreur de formulaire** (mauvais mot de passe) : message visible, annoncé, relié au champ → test tâche 1 (`ArcadeField`).
2. **Pseudo ou mot très long** (fiche signe, classement, profil) : passe à la ligne ou est tronqué, pas de débordement à 375 px → vérification visuelle de chaque tâche.
3. **Profil sans aucune partie** : listes vides avec un message, pas de section cassée → vérification visuelle tâche 3.
4. **Dictionnaire sans résultat** : message « Aucun signe trouvé » → vérification visuelle tâche 2.
5. **Suppression du compte** : la confirmation reste explicite (mot de passe demandé, bouton orange « Supprimer définitivement ») → vérification tâche 4.

---

### Task 1 : connexion et mots de passe

**Files :**
- Create : `lsf-web/src/components/arcade/ArcadeField.tsx`, `lsf-web/src/components/arcade/FormMessage.tsx`
- Modify : `components/auth/AuthCard.tsx`, `AuthFormField.tsx`, `AuthSubmitButton.tsx`, `app/(auth)/layout.tsx`, `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx`, `app/forgot-password/page.tsx`, `app/reset-password/page.tsx`
- Test : `lsf-web/src/test/components/arcade/ArcadeField.test.tsx`

**Interfaces :**
- Produces :
  - `ArcadeField({ id, label, error, hint, ...input })` : libellé `font-title` relié, `ArcadeInput`, message d'erreur `role="alert"` relié par `aria-describedby`, `aria-invalid` quand il y a une erreur.
  - `FormMessage({ tone, children })` avec `tone: 'error' | 'success' | 'info'` : bandeau orange, vert ou `chalk`, `role="alert"` pour une erreur, `role="status"` sinon, icône.

- [ ] **Step 1 : tests** — `ArcadeField` : le libellé cible l'input ; avec `error`, l'input a `aria-invalid="true"` et `aria-describedby` pointe vers le message `role="alert"` ; sans erreur, ni l'un ni l'autre. `FormMessage` : rôle selon le ton.
- [ ] **Step 2 : lancer, voir échouer.**
- [ ] **Step 3 : écrire les deux briques, puis restyler les composants et pages d'authentification** (`AuthFormField` s'appuie sur `ArcadeField` ; `AuthSubmitButton` sur `SkewButton` ; le layout présente un bloc coupé blanc sur fond blanc, avec le logo).
- [ ] **Step 4 : vérifications** — vitest (aucun nouvel échec), tsc, `eslint src --quiet`, `grep` de l'ancien style sur les fichiers touchés ; captures `/login` (avec une erreur), `/register`, `/forgot-password` à 1280 et 375 px.
- [ ] **Step 5 : commit** — `feat(front): connexion et mots de passe au style angles coupés` + `Refs #13`.

### Task 2 : dictionnaire, fiche signe et favoris

**Files :** `app/dictionnaire/page.tsx`, `app/dictionnaire/[slug]/page.tsx`, `app/favorites/page.tsx`, `components/signs/SignCard.tsx`, `SignMedia.tsx`, `VariantPicker.tsx`, `OtherMeanings.tsx`

- [ ] **Step 1 : restyler** — liste : `ArcadeHeader`, recherche `ArcadeInput`, filtres de catégorie en pastilles carrées (sélection noire), grille de `SignCard` (bloc `chalk` coupé, mot en `font-title`, bouton favori avec `aria-pressed`) ; fiche : `ArcadeBackLink`, vidéo dans un cadre, sens et variantes en blocs, statistiques personnelles en blocs (`green` réussites, `orange` erreurs, `yellow` taux) ; favoris : même grille, état vide avec lien vers le dictionnaire.
- [ ] **Step 2 : vérifications** comme à la tâche 1 ; captures dictionnaire (avec et sans résultat), une fiche signe, favoris, à 1280 et 375 px.
- [ ] **Step 3 : commit** — `feat(front): dictionnaire, fiche signe et favoris au style angles coupés` + `Refs #13`.

### Task 3 : profil

**Files :** `app/profile/page.tsx`, `components/profile/*` (`ProfileHeader`, `ProfileXpBar`, `ProfileStats`, `ProfileGlobalStats`, `ModuleProgressList`, `GameHistoryList`, `BadgesGrid`, `DailyQuestsWidget`)

- [ ] **Step 1 : restyler** — en-tête noir comme la barre de joueur (niveau en bloc jaune, pseudo), XP en segments, statistiques en blocs coupés colorés, progression des modules avec étoiles (`Stars`) quand elles existent, historique des parties en lignes `chalk`, badges en grille (gagné : bloc jaune et icône ; non gagné : `chalk`, opacité réduite, texte « Pas encore gagné »), quêtes du jour avec `SegmentMeter`. Garder les mêmes textes et attributs que testent les tests existants.
- [ ] **Step 2 : vérifications** — les tests de `components/profile` qui passaient passent toujours ; captures profil avec et sans parties, 1280 et 375 px.
- [ ] **Step 3 : commit** — `feat(front): profil au style angles coupés` + `Refs #13`.

### Task 4 : classement, paramètres, hors ligne

**Files :** `app/jeux/classement/page.tsx`, `app/settings/page.tsx`, `app/settings/change-password/page.tsx`, `app/settings/delete-account/page.tsx`, `app/offline/page.tsx`, `CHANGELOG.md` ; supprimer `components/brand/BackLink.tsx`, `PageHeader.tsx`, `LevelMeter.tsx`, `Loader.tsx` s'ils ne sont plus importés.

- [ ] **Step 1 : restyler** — classement : podium en trois blocs coupés (jaune, bleu, orange) de hauteurs différentes, puis lignes `chalk` avec rang ; paramètres : liste de liens en bandes ; changement de mot de passe et suppression du compte avec `ArcadeField` et `FormMessage` (suppression : bouton orange « Supprimer définitivement », texte d'avertissement inchangé) ; hors ligne : `ArcadeHeader` et bouton « Réessayer ».
- [ ] **Step 2 : vérifications complètes** — vitest, tsc, `eslint src --quiet`, build ; `grep` de l'ancien style sur `app/` et `components/` → seulement `app/quiz/page.tsx` ; captures des quatre pages.
- [ ] **Step 3 : CHANGELOG et commit** — « Toutes les autres pages au style angles coupés : dictionnaire, favoris, profil, classement, paramètres, connexion, hors ligne (#13). » ; `feat(front): classement, paramètres et hors ligne au style angles coupés` + `Closes #13`.
