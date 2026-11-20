# Accessibilité de la refonte « menu de jeu vidéo »

Vérification faite le 20 novembre 2026, à la fin de la refonte (lots 1 à 9, tickets #6 à #14), sur le site local (`./start-local.sh`).

## Critères vérifiés

| Exigence (conception, section 6) | Méthode | Résultat |
|---|---|---|
| Contraste AA du texte sur chaque aplat (≥ 4,5:1) | Test automatique `src/test/lib/contrast.test.ts` : chaque couleur avec sa couleur de texte, plus le jaune sur noir | Conforme. Le blanc ne passe pas sur orange, bleu et vert : ces aplats portent du texte noir |
| Contraste des éléments graphiques porteurs d'information (≥ 3:1) | Même test : jauge verte sur noir, cœurs magenta et segments noirs sur blanc et sur gris clair | Conforme. Les étoiles jaunes ont un contour noir, faute de contraste suffisant sur fond blanc |
| Navigation au clavier dans le menu et les cartes | Chrome sans interface, touche Tab simulée sur l'accueil et sur la page Jouer, capture du focus | Conforme après correctif : le contour de focus était coupé par la découpe en biais des blocs ; il est désormais tracé à l'intérieur (noir, ou jaune sur fond noir). Test `focus.test.tsx` |
| Flèches haut et bas dans le menu principal | Test `MainMenu.test.tsx` | Conforme |
| Animations réduites (`prefers-reduced-motion`) | Préférence émulée dans Chrome : navigation entre deux pages, mauvaise réponse à un quiz ; tests de l'écran de fin | Conforme : pas de volet entre les pages, pas de tremblement, score et étoiles affichés tout de suite |
| Aucune information portée uniquement par la couleur | Tests des composants | Conforme : étoiles (« 2 étoiles sur 3 »), cadenas (« Verrouillée »), vies (« 2 vies sur 3 »), réponses juste ou fausse (icône et texte lu), combo (« Combo ×2 ») |
| Contenu en mouvement (bandeau d'actualités, ajouté avec la densification) | Test `NewsTicker.test.tsx` | Bouton pause, arrêt au survol, aucun défilement si l'utilisateur réduit les animations ; chaque message n'est lu qu'une fois ; bandeau absent pendant les parties |
| Décors ajoutés (fond rayé, mots en filigrane) | Test `Watermark.test.tsx` | Masqués aux lecteurs d'écran, posés derrière le contenu, sans effet sur le contraste du texte |
| Formulaires | Test `ArcadeField.test.tsx` et captures avec erreur | Libellé relié à chaque champ ; erreur annoncée (`role="alert"`) et reliée au champ |

## Défauts trouvés et corrigés pendant la refonte

- Contour de focus invisible sur les blocs découpés (lot 9).
- Bouton favori imbriqué dans le lien de la carte de signe : HTML invalide, confus pour un lecteur d'écran (lot 8).
- Messages d'erreur de l'API affichés en JSON brut, qui débordaient de l'écran sur téléphone (lot 8).
- Cartes du jeu de mémoire sans nom accessible (lot 6).
- Jauge d'expérience noire sur fond noir dans le profil (lot 8).

## Limites

- Aucun test avec un lecteur d'écran réel (NVDA, VoiceOver) ni avec des utilisateurs sourds ou malentendants : à prévoir avant une mise en production.
- Les vidéos de signes viennent d'Elix et n'ont pas de description textuelle ; le mot affiché à côté du signe en tient lieu dans le dictionnaire et les leçons.
- La page Profil affiche la progression des 303 modules d'un bloc : utilisable, mais longue au clavier.
