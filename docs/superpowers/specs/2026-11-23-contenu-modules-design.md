# Réorganisation du contenu : moins de modules, rangés par thème

Date : 2026-11-23 · Statut : validée le 2026-11-23 (choix délégués par le porteur) · Branche : `feat/contenu-modules` (empilée sur `feat/15-densite`)
Suite : un second chantier refera l'affichage de la page Modules sur ce nouveau découpage (hors de ce document).

## 1. Intention

La page Modules fait 24 000 px et le profil 33 000 px parce que le catalogue compte **303 modules**, souvent minuscules et en doublon : « Les couleurs » / « Les couleurs en LSF » / « Vocabulaire : Couleurs » / « Phrases : Couleurs » / « Nuances de couleurs ». Ils viennent de vagues d'import successives (fichiers `seed-data*.json`, `generate_modules.py`, `seed-phrases*.json`) qui ont chacune créé leurs propres modules. Résultat : un mur de cartes identiques, des chiffres décourageants (« 1 / 303 modules », « 6 / 2808 étoiles ») et un site qui a l'air pas fini.

On veut un catalogue qu'un débutant peut parcourir : **trois fois moins de modules, plus riches**, chacun rangé dans **un thème**, qui mélangent le vocabulaire et sa mise en pratique en phrases.

Le porteur m'a confié les choix (« je te fais confiance ») et rappelé que c'est son projet de certification : chaque étape doit laisser une trace propre (ticket, commits, journal des versions).

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Passer de 303 à **80 à 100 modules**, aucun en doublon de sujet au même niveau. (Il y a 936 leçons, 435 de signes et 501 de phrases : avec 12 leçons au plus par module, il en faut au moins 78. Cible validée par le porteur le 2026-11-23, plutôt que des modules plus longs.)
- Donner à chaque module **un thème** parmi une liste fixe d'environ 16 (§4).
- Ranger les leçons de phrases **dans le module de leur thème**, après les leçons de signes, au lieu de modules « Phrases : X » à part.
- **Ne rien faire perdre** à un utilisateur : leçons terminées, étoiles, scores, révisions, victoires de boss.
- Garder un boss **jouable** quelle que soit la taille du module.

**Non-objectifs**
- Pas de nouvelle page ni de refonte visuelle de la page Modules (second chantier). Ici, le front est seulement adapté pour rester correct.
- Pas de nouveaux signes, phrases ou vidéos ; on ne réécrit pas le contenu des leçons.
- Pas de traduction ni de correction des définitions.

**Anti-objectifs (échec même si « ça marche »)**
- Un redémarrage de l'API qui recrée les anciens modules (le seeder actuel insère par titre ce qui manque).
- Une leçon déjà jouée qui disparaît de la progression d'un utilisateur.
- Un boss à 300 signes qu'il faut tous réussir.
- Un module fourre-tout de 40 leçons : mieux vaut deux modules du même thème à deux niveaux.

## 3. État actuel (relevé le 2026-11-23 sur la base locale)

- 303 modules : 161 de signes (92 niveau 1, 57 niveau 2, 12 niveau 3) et 142 avec des leçons de phrases ; 16 mélangent déjà les deux.
- 4 400 signes dans 120 catégories ; 3 432 phrases.
- Taille d'un module de signes : de 4 à 365 signes, médiane 18 ; beaucoup n'ont qu'une leçon.
- Champs d'un module : `Title`, `Description`, `Level` (1-3), `SortOrder`, `IsPublished`. **Pas de thème.**
- Ce qui pointe vers un module : `Lessons.ModuleId` et `UserBossVictories.ModuleId`. Tout le reste de la progression (`UserLessonCompletions`, `GameScores`, `Quizzes`, `UserSignStats`…) pointe vers une leçon ou un signe. **Déplacer une leçon d'un module à l'autre garde donc sa progression.**
- Sources du contenu : `seed-catalog.json` (export de la base par `scripts/export_catalog.py` : catégories, signes, modules et leçons de signes), `seed-data.json`, `seed-data-extra.json`, `seed-data-elix.json` (anciens imports), `seed-phrases.json` et `seed-phrases-generated.json` (modules et leçons de phrases). Le seeder (`Data/DatabaseSeeder.cs`) ne fait qu'**ajouter** : il retrouve un module par son titre et une leçon par (module, titre), et crée ce qui manque.
- Pas encore de base de production : seules des bases locales existent (2 comptes en local). La migration doit tout de même être sûre et rejouable, pour la future mise en ligne.

## 4. Thèmes (décidés)

Liste fixe, dans cet ordre d'affichage. Chaque thème a un identifiant stable (slug) et un libellé.

| Slug | Libellé | Exemples de contenu actuel |
|---|---|---|
| `bases` | Les bases | alphabet, chiffres, salutations, questions, pronoms |
| `gens` | Les gens et la famille | famille, les gens, décrire les gens, relations sociales et amoureuses, caractère |
| `emotions` | Émotions et opinions | émotions, sentiments avancés, opinions et débat, idées et concepts |
| `corps-sante` | Corps et santé | corps humain, santé et médecine, santé mentale, beauté et hygiène, éducation sexuelle, urgences |
| `nourriture` | Nourriture et cuisine | nourriture, boissons, fruits et légumes, cuisine et ustensiles, goûts, gastronomie |
| `maison` | Maison et objets | maison et meubles, objets du quotidien, outils et bricolage, matières et textures |
| `vetements-achats` | Vêtements et achats | vêtements, mode, shopping, argent et finances |
| `ville-voyage` | Ville, transports et voyages | ville et lieux, architecture, transports, voyages, géographie, pays |
| `nature` | Nature et animaux | animaux (marins, insectes, ferme), jardin, fleurs, nature et environnement, espace |
| `temps` | Temps et météo | calendrier, mois, saisons, durée, météo |
| `ecole-travail` | École et travail | école, matières, vie scolaire, maths, métiers, professions, monde du travail |
| `loisirs` | Loisirs, sports et arts | sports, jeux, musique, danse, cinéma, dessin, littérature, fêtes |
| `societe` | Société et institutions | politique, droits et justice, crime et police, armée, religion, histoire, philosophie, mort et deuil, médias |
| `sciences-tech` | Sciences et technologie | sciences, technologie, internet, informatique et jeux vidéo, mesures et quantités |
| `communication` | Communication et culture sourde | communauté sourde, langues, communication, courrier et documents |
| `grammaire` | Mots pour faire des phrases | adjectifs, verbes, adverbes et prépositions, positions et espace, situations, argot |

Un sujet qui pourrait aller dans deux thèmes va dans un seul : le plus évident pour un débutant (mon choix au cas par cas, noté dans le fichier de correspondance).

## 5. Règles du nouveau découpage

1. **Un module = un thème + un niveau + un sujet.** Titres courts et parlants, sans préfixe « Vocabulaire : » ni « Phrases : » (« Les animaux », « Animaux de la ferme et de la mer »…).
2. **Taille visée : 4 à 12 leçons par module.** Au-delà, on coupe en deux modules (par sous-sujet ou par niveau). En dessous de 2 leçons, on rattache au module voisin du même thème.
3. **Ordre des leçons dans un module : leçons de signes d'abord, puis leçons de phrases.** Les phrases servent de mise en pratique, et le déblocage existant (une leçon s'ouvre quand la précédente a au moins 1 étoile) les place naturellement à la fin.
4. **Niveau du module** : celui de la majorité de ses leçons d'origine ; le porteur pourra le corriger dans le fichier de correspondance.
5. **Leçons en doublon** : dans un même nouveau module, une leçon de signes dont au moins 80 % des signes sont déjà dans une autre leçon du module est **dépubliée** (`IsPublished = false`), pas supprimée. On garde celle qui a le plus de signes. Le choix ne dépend que du contenu (une base neuve et une base migrée doivent aboutir au même catalogue). **La progression d'une leçon dépubliée est reportée sur la leçon gardée** (mon choix, cf. §7 étape 3) : personne ne perd d'étoiles.
6. **Titres de leçons uniques dans un module** : si deux leçons fusionnées portent le même titre (« Leçon 1 »), on les renomme d'après leur sujet d'origine (« Couleurs · leçon 1 »).
7. Chaque nouveau module reçoit une **description d'une phrase**, en français, tutoiement, comme l'existant.

## 6. Source de vérité : un fichier de correspondance

Un fichier versionné, `lsf-api/Data/curriculum.json`, décrit le catalogue cible :
- la liste des thèmes (slug, libellé, ordre) ;
- la liste des nouveaux modules : clé stable, titre, description, thème, niveau, ordre ;
- pour chaque ancien module (par titre exact) : le nouveau module qui le reçoit, ou, pour un ancien module trop gros à couper (37, 32 ou 19 leçons aujourd'hui), la répartition leçon par leçon ;
- les renommages de leçons rendus nécessaires par la règle 6.

Il est produit une fois par un script (`scripts/build_curriculum.py`) qui propose un rangement à partir des titres et des catégories de signes, puis **relu et corrigé à la main**. Ensuite, c'est lui qui fait foi : on ne régénère pas par-dessus les corrections.

Le porteur peut relire ce fichier avant la migration : c'est le seul endroit où le découpage se lit d'un coup.

## 7. Ce qui change côté API

- **Schéma** : colonne `Theme` (slug, texte court, obligatoire après migration) sur `Modules`. Migration EF Core.
- **Migration des données**, appliquée au démarrage **avant** les seeds existants (sinon ceux-ci, ne trouvant plus les anciennes leçons, en créeraient des copies), et **rejouable sans effet** une fois faite :
  1. créer les nouveaux modules absents (par clé ou titre) ;
  2. déplacer chaque leçon d'un ancien module vers son nouveau module (changement de `ModuleId`, nouveau `SortOrder` selon la règle 3, renommage selon la règle 6) ;
  3. dépublier les leçons en doublon (règle 5) et reporter leur progression sur la leçon gardée : les `GameScores`, `Quizzes` et autres lignes rattachées changent de `LessonId` ; pour `UserLessonCompletions` (une ligne par utilisateur et par leçon), si l'utilisateur a déjà une ligne sur la leçon gardée, on garde la meilleure des deux et on supprime l'autre, sinon on déplace la ligne ;
  4. reporter les victoires de boss : une victoire sur un ancien module va au nouveau module qui a reçu **le plus de leçons** de cet ancien module (mon choix : ne pas offrir de victoire sur un module dont on n'a pas vu l'essentiel). Une seule ligne par utilisateur et par module ;
  5. supprimer les anciens modules devenus vides.
- **Le seeder ne doit plus recréer d'anciens modules** : à la lecture des fichiers de seed existants, le titre d'un ancien module est traduit en nouveau module via `curriculum.json` avant toute recherche ou création, et les titres de leçons via les renommages. Les fichiers de seed historiques restent tels quels (traçabilité de la provenance).
- **`scripts/export_catalog.py`** exporte désormais le thème et le nouveau découpage, pour qu'une base neuve arrive directement au bon résultat.
- **Endpoints modules** : `theme` ajouté au résumé et au détail d'un module. `hasPhraseLessons` reste ; ajouter `hasSignLessons`, puisqu'un module peut désormais avoir les deux.
- **Boss** : il tire au plus **20 signes** du module (tirage stable pour une même tentative, pour que `CompleteAsync` compte sur la même liste que `GetSignsAsync`). La règle de victoire ne change pas : tout juste, moins de `MaxErrors` erreurs. Le déblocage du boss ne change pas.

## 8. Ce qui change côté front (minimum pour rester correct)

- Type `Module` : champs `theme` et `hasSignLessons`.
- **Choix de leçon dans un jeu** (`app/jeux/[game]/page.tsx`) : filtrer les modules sur `hasSignLessons` ou `hasPhraseLessons` selon le jeu, puis n'afficher que les leçons du bon type dans le module ouvert.
- **Page Modules** : la section « Phrases » à part disparaît (ses leçons sont maintenant dans les modules thématiques) ; les modules restent groupés par niveau. Le regroupement par thème et la nouvelle présentation viennent avec le second chantier.
- **Modules du jour** : le tirage n'exclut plus les modules qui ont des phrases.
- **Profil, « Progression par module »** : ne lister que les modules commencés (au moins une leçon jouée). C'est le correctif le plus simple contre la page de 33 000 px, et il reste valable après le second chantier.
- Tests front et API mis à jour en conséquence.

## 9. Vérification attendue

- Sur une **copie de la base locale** : avant/après, mêmes nombres de lignes dans `GameScores` et `UserSignStats` ; `UserLessonCompletions` ne baisse que des fusions de l'étape 3 ; chaque ligne de progression pointe vers une leçon publiée d'un module existant ; pour chaque utilisateur, une leçon gardée a au moins autant d'étoiles que la meilleure des leçons fusionnées en elle (le total peut baisser d'autant que de leçons fusionnées : deux leçons à 3 étoiles n'en font plus qu'une).
- **Base neuve** (volume Postgres vide) : le seeder arrive au même catalogue (mêmes modules, thèmes, nombre de leçons publiées) que la base migrée.
- **Deuxième démarrage** : aucune ligne créée ni modifiée.
- Nombre de modules entre 80 et 100, aucun module de plus de 12 leçons publiées ni de moins de 2 (sauf exception notée dans `curriculum.json`).
- Un boss d'un gros module se joue en 20 signes au plus.
- 135 tests API et 196 tests front au vert (plus les nouveaux), ESLint sans erreur.

## 10. Laissé au builder

- Le découpage exact module par module, dans le respect des §4 et §5 (le script propose, une relecture humaine tranche).
- La manière d'intégrer l'étape de migration au seeder (classe dédiée appelée après les seeds existants, par exemple), tant que §7 et §9 sont respectés.
- Le tirage des 20 signes du boss (graine par module et par utilisateur, par exemple).

## 11. Traçabilité (certification)

- Un ticket GitHub pour ce chantier, un autre pour l'affichage de la page Modules.
- Petits commits conventionnels en français, une entrée dans `CHANGELOG.md`.
- Le relevé avant/après du §9 est gardé dans le registre du plan : c'est une preuve de migration de données maîtrisée, utile au dossier.
