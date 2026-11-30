# Relevé de migration : modules regroupés par thème

Base locale (`lsfdb`, 2 comptes), branche `feat/contenu-modules`. Comptes anonymisés (« compte A », « compte B ») ; aucun identifiant ni donnée personnelle ici.

Deux passages :
- **Passage 1 (2026-11-23, commit `ad41c5e`)** : migration incomplète. Les 264 plus anciennes leçons de signes avaient un `LessonType` vide, ce qui a laissé 130 leçons dans 18 anciens modules, créé 130 doublons et mal ordonné 33 modules. Base restaurée depuis la sauvegarde avec l'accord du porteur.
- **Passage 2 (2026-11-30, commit `d23605c`)** : avec la migration EF `NormalizeLessonType` (type vide → `signs`). C'est ce passage qui est relevé ci-dessous.

## Avant (base restaurée)

Mêmes valeurs qu'au passage 1 : la restauration a remis la base exactement dans son état d'origine.

| Mesure | Valeur |
|---|---|
| `UserLessonCompletions` | 2 |
| `GameScores` | 8 (7 quiz, 1 vitesse) |
| `UserSignStats` | 32 |
| `UserBossVictories` | 1 |
| `Quizzes` | 0 |
| Modules (publiés) | 303 (303) |
| Leçons (publiées) | 936 (936) |
| Leçons par `LessonType` | `signs` 171, `phrases` 501, vide 264 |
| Dernière migration EF | `20261120105739_AddUserBossVictory` |

Étoiles par leçon jouée (règle de `StarRules` : meilleur score, au moins 1 étoile si la leçon est terminée) :

| Compte | Module | Leçon | Étoiles |
|---|---|---|---|
| A | Les chiffres en LSF | 0 à 10 | 3 |
| A | Les chiffres en LSF | 11 à 20 | 3 |
| B | Salutations & Politesse | Bonjour, merci et compagnie | 2 |

Victoire de boss : compte A, module « Les chiffres en LSF ».

## Migration (`./start-local.sh`)

Migrations EF appliquées : `AddModuleTheme`, `NormalizeLessonType`.

Avant les seeds :

```
ModulesCreated = 63, ModulesUpdated = 34, LessonsMoved = 872, LessonsRenamed = 112, LessonsReordered = 861,
LessonsUnpublished = 49, ProgressRowsMoved = 6, CompletionsMerged = 0, BossVictoriesMoved = 1, ModulesDeleted = 269
```

Seeds : `Catalogue : +0 signes, +0 leçons`. Aucune leçon « absente du découpage », aucun signe introuvable.

Après les seeds :

```
ModulesCreated = 0, ModulesUpdated = 0, LessonsMoved = 0, LessonsRenamed = 0, LessonsReordered = 5,
LessonsUnpublished = 0, ProgressRowsMoved = 0, CompletionsMerged = 0, BossVictoriesMoved = 0, ModulesDeleted = 0
```

Les 5 renumérotations viennent d'une seule leçon ajoutée par `seed-data-elix.json` : la leçon de signes « Les sports » (10 signes), dans le module « Les sports ». L'ancienne base n'avait sous ce titre que des leçons de type `phrases` ; le seed la crée donc, et la numérotation du module se décale (936 → 937 leçons).

## Après

| Mesure | Avant | Après |
|---|---|---|
| `UserLessonCompletions` | 2 | 2 (= 2 − 0 fusion) |
| `GameScores` | 8 | 8 |
| `UserSignStats` | 32 | 32 |
| `UserBossVictories` | 1 | 1 |
| `Quizzes` | 0 | 0 |
| Modules publiés | 303 | **97**, tous avec un thème |
| Leçons (publiées) | 936 (936) | 937 (**888**) |
| Leçons publiées par module | — | de 3 à 12 |
| Leçons par `LessonType` | vide 264 | `signs` 436, `phrases` 501, vide 0 |

Étoiles après :

| Compte | Module | Leçon | Étoiles |
|---|---|---|---|
| A | Les chiffres et les nombres | De 0 à 20 (a reçu « 0 à 10 », dépubliée) | 3 |
| A | Les chiffres et les nombres | 11 à 20 | 3 |
| B | Salutations et politesse | Bonjour, merci et compagnie | 2 |

Victoire de boss du compte A : reportée sur « Les chiffres et les nombres » (publié, 10 leçons).

## Deuxième démarrage de la base migrée

Aucun rapport `[Curriculum]`, `Catalogue : +0 signes, +0 leçons`, aucune leçon ni aucun module créé. Les empreintes (md5) de 10 tables sont identiques avant et après deux redémarrages : `Modules`, `Lessons`, `LessonSigns`, `LessonPhrases`, `Signs`, `Phrases`, `UserLessonCompletions`, `GameScores`, `UserBossVictories`, `UserSignStats`.

Seule écriture : 30 lignes de `PhraseSigns` supprimées puis réinsérées à l'identique à chaque démarrage (même empreinte avant et après). Cela vient de la synchronisation des phrases, antérieure à ce chantier (commit `5b61622`, octobre) ; on observe la même chose sur une base neuve.

## Base neuve (base vide sur le même serveur, supprimée ensuite)

- 1er démarrage : `ModulesCreated = 97` ; seeds `+4 400 signes, +431 leçons`, 469 leçons de phrases ; puis `LessonsReordered = 862, LessonsUnpublished = 13`. Résultat : 97 modules, 888 leçons publiées.
- 2e démarrage : aucun rapport `[Curriculum]`, `+0 signes, +0 leçons`, empreintes de la base identiques (même réécriture neutre de 30 `PhraseSigns`).
- Comparaison avec la base migrée (titre, thème, niveau, leçons publiées dans l'ordre) :
  - les 97 modules ont les mêmes titres, thèmes et niveaux, ainsi que les mêmes leçons publiées ;
  - l'ordre est identique dans **96 modules sur 97** ;
  - seule différence, dans « Les sports » : la leçon de signes « Les sports » est 2e en base neuve et 5e en base migrée, après les trois « Sports & Loisirs — partie 1 à 3 ». Les leçons de signes restent avant les phrases dans les deux bases.
- Cause : en base neuve, chaque leçon reçoit à sa création un rang tiré de son ordre d'origine. En base migrée, les leçons existantes sont déjà numérotées de 1 à n par la migration ; la seule leçon créée ensuite par un seed prend un rang élevé et se range après les leçons de signes existantes.
- **Écart accepté** : le §9 compare les modules, les thèmes et le nombre de leçons publiées, qui sont identiques. La future mise en ligne partira d'une base neuve.

## Vérifications à la main (captures 1280 et 375 px)

- Page Modules : 97 modules en trois niveaux, chacun avec son thème, sans section « Phrases » à part ; compteurs « 6 / 2 664 étoiles », « 1 / 97 modules commencés ».
- « Les chiffres et les nombres » : bandeau « Les bases » ; 6 leçons de signes puis 4 de phrases ; carte du boss « 20 signes du module au plus, 3 vies ».
- Choix de leçon : le Quiz ne propose que des leçons de signes (L'alphabet : « Les 26 lettres »), le Constructeur que des leçons de phrases (« Alphabet — phrases » 1 et 2).
- Boss d'un gros module (« Verbes courants · 2 », 92 signes) : l'API renvoie 20 signes. Même chose pour « Adjectifs et adverbes », « Les aliments » et « Les chiffres et les nombres ». La page du boss est verrouillée pour le compte de test (aucune étoile dans ce module).
- Profil : « Progression par module » ne liste que « Les chiffres et les nombres » (« 1 / 97 commencé »).

## Vérifications du §9

| Vérification | Résultat |
|---|---|
| `GameScores` et `UserSignStats` inchangés | ✅ 8 / 8 et 32 / 32 |
| `UserLessonCompletions` = avant − fusions | ✅ 2 = 2 − 0 |
| Toute ligne de progression (terminaisons, scores, quiz, victoire) pointe vers une leçon publiée d'un module publié | ✅ 0 écart |
| Étoiles : chaque leçon gardée ≥ meilleure leçon fusionnée | ✅ compte A 6 → 6 étoiles, compte B 2 → 2 |
| Aucune leçon « absente du découpage », seeds sans doublon | ✅ (une seule leçon créée, sans doublon : voir « Migration ») |
| Entre 80 et 100 modules, tous avec un thème | ✅ 97, 0 sans thème |
| Aucun module de plus de 12 leçons publiées ni de moins de 2 | ✅ de 3 à 12 |
| Deuxième démarrage de la base migrée sans effet | ✅ (réécriture neutre de 30 `PhraseSigns`, antérieure au chantier) |
| Base neuve : 97 modules, 888 leçons, deuxième démarrage sans effet | ✅ |
| Base neuve = base migrée (modules, thèmes, nombre de leçons publiées, §9) | ✅ |
| Base neuve = base migrée, ordre des leçons compris | écart accepté : 96 modules sur 97 ; dans « Les sports », une leçon de signes à un autre rang |
| Boss d'un gros module limité à 20 signes | ✅ API ; annoncé sur la carte du boss |
| Choix de leçon par type dans les jeux, profil limité aux modules commencés | ✅ |
