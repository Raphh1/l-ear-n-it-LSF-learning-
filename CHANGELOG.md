# Journal des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versions selon [SemVer](https://semver.org/lang/fr/).

## [Non publié]

### Ajouté
- Nouveau socle visuel « angles coupés » : polices Barlow, en-tête et barre de joueur, transition entre les pages (#6).
- Étoiles par leçon, déblocage des leçons et disponibilité du boss dans l'API ; les jeux envoient leurs bonnes et mauvaises réponses (#7).
- Accueil en menu principal : Continuer, Jouer, Défi du jour, Classement, avec aperçu ; version téléphone et visiteur (#8).
- Modules et leçons au style angles coupés : étoiles, cadenas et boss (#9).
- Page Jouer en cartes de modes avec record et difficulté ; choix du jeu depuis la page d'une leçon (#10).
- Jeux : nouvelle coquille, réponses animées, combos ×2 et ×3, écran de fin animé avec étoiles et barre d'XP ; la fin de partie n'annonce plus d'XP quand la leçon les a déjà rapportés (#11).
- Boss de module jouable : tous les signes du module, 3 vies, badge Tombeur de boss et 50 XP à la première victoire (#12).
- Toutes les autres pages au style angles coupés : dictionnaire, favoris, profil, classement, paramètres, connexion, hors ligne ; messages d'erreur lisibles (#13).
- Nettoyage : ancien style supprimé, /quiz redirigé vers /jeux/quiz, contour de focus visible sur les blocs découpés, vérification d'accessibilité (docs/accessibilite-refonte.md) (#14).
- Pages plus denses : fond rayé, grands mots en filigrane, bandeau d'actualités défilant (avec pause), tuiles défi du jour, classement, série, révision et quêtes, résumé de progression des modules, cartes du dictionnaire en couleur ; transition entre les pages ralentie.
- Lancement local en une commande : `./start-local.sh` (base, API et front sur http://localhost:8000).

### Modifié
- Modules regroupés par thème : de 303 à 97 modules, phrases rangées dans leur module, boss limité à 20 signes, profil limité aux modules commencés.

## [0.1.0] - 2026-11-12

État de référence avant le premier sprint.

### Ajouté
- Dictionnaire LSF : catalogue de signes avec vidéos, sens multiples et variantes.
- Modules et leçons, constructeur de phrases.
- 9 modes de jeu : quiz, vitesse, inverse, mémoire, survie, révision, constructeur, révision SRS (SM-2), défi du jour.
- Progression : XP, niveaux, séries, badges, quêtes journalières, historique des parties, classements.
- Comptes : inscription, connexion par cookie httpOnly, mot de passe oublié, suppression de compte, révocation des sessions.
- PWA : installation, page hors ligne.
- Déploiement Docker derrière Caddy (HTTPS automatique).
- Tests unitaires : 73 côté API (xUnit), 39 côté front (Vitest).

### Problèmes connus
- 2 tests front en échec, `progressStore.test.ts` ne compile plus.
- Vidéos lues depuis Elix sans autorisation de réutilisation (voir la feuille de route de certification).
