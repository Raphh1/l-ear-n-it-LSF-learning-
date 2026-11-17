# Lot 1 : socle visuel « angles coupés » — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** poser les jetons, les polices, les composants de base, la barre de joueur et la transition en volet diagonal du nouveau style, sans casser les pages existantes (ticket #6).

**Architecture :** les nouveaux jetons cohabitent avec ceux de l'ancien style (supprimés au lot 9, #14). Les nouveaux composants vivent dans `src/components/arcade/`, à côté de `brand/` (ancien style). La transition passe par `app/template.tsx`, que Next remonte à chaque navigation. L'en-tête devient `sticky` et contient la barre de navigation et la barre de joueur.

**Tech Stack :** Next.js 16 (App Router), Tailwind v4 (`@theme`, `@utility`), framer-motion 12, zustand, Vitest + Testing Library.

**Spec :** `docs/superpowers/specs/2026-11-12-refonte-jeu-design.md` (sections 3, 4.1, 6, 7).

## Global Constraints

- Palette, valeurs exactes : orange `#FF4A1C`, bleu `#00A3E0`, magenta `#E6007E`, vert `#00A86B`, jaune `#FFCC00`, noir `#121212`, gris clair `#F1F1EE`.
- Titres : Barlow Condensed 800, majuscules italiques. Texte courant : Barlow.
- Fond blanc. Coins coupés en biais (`clip-path`), coins carrés partout ailleurs. Ni arrondis, ni ombres, ni dégradés.
- Contraste AA (≥ 4,5) du texte sur chaque aplat. Calcul fait : texte **noir** sur orange (5,57), bleu (6,53), vert (6,08), jaune (12,39) et gris clair (16,55) ; texte **blanc** sur magenta (4,50) et noir (18,73). Le blanc ne passe pas sur orange, bleu ni vert, contrairement aux maquettes.
- Toute animation respecte `prefers-reduced-motion` (rien ou un fondu).
- Vocabulaire sans abréviation : « Niveau », « Série », « points ».
- Aucune nouvelle dépendance npm : `framer-motion` et `next/font/google` suffisent.
- Ne pas toucher aux classes de l'ancien style (`btn`, `panel`, `tile`, `sticker`…) ni aux pages : elles migrent aux lots 3 à 8. Les nouveaux composants ne les utilisent pas.
- Fichiers courts, un composant par fichier, commentaires seulement pour un « pourquoi » non évident.
- Commandes front depuis Git Bash : `wsl bash -lc "source ~/.nvm/nvm.sh && cd ~/l-ear-n-it-LSF-learning-/lsf-web && <commande>"`. Les commandes ci-dessous sont écrites relativement à `lsf-web`.
- Base : 2 tests déjà rouges dans `ProfileXpBar.test.tsx` (ticket #1), hors périmètre. On ne lance que les fichiers de test du lot, puis la suite complète à la fin pour vérifier qu'il n'y a pas de nouvel échec.

## Review Focus

1. **Pseudo très long** dans la barre de joueur : il est tronqué et ne pousse pas la série hors de l'écran → test dans la tâche 3.
2. **XP pile sur un palier** (100, 200…) : on affiche le niveau suivant à « 0 / 100 XP » et 0 segment allumé, pas un niveau plein → test dans la tâche 3.
3. **Série à 0 ou 1 jour** : « 0 jour de série », « 1 jour de série », « 2 jours de série » → test dans la tâche 3.
4. **Connecté mais progression pas encore chargée** : la barre ne s'affiche pas (pas de flash « Niveau 1 · 0 XP ») → test dans la tâche 3.
5. **Premier chargement ou JS lent** : le volet ne couvre jamais la page rendue côté serveur. Il ne bloque jamais un clic (`pointer-events: none`) et il est invisible pour les lecteurs d'écran → tests dans la tâche 4.

---

### Task 1 : jetons, polices et contraste

**Files :**
- Create : `lsf-web/src/components/arcade/palette.ts`
- Create : `lsf-web/src/lib/contrast.ts`
- Modify : `lsf-web/src/app/globals.css` (ajouts ; bloc `@layer base` lignes 138-159)
- Modify : `lsf-web/src/app/layout.tsx` (polices, `<meta theme-color>`, classes du `<body>`)
- Test : `lsf-web/src/test/lib/contrast.test.ts`

**Interfaces :**
- Produces :
  - `type ArcadeColor = 'orange' | 'blue' | 'magenta' | 'green' | 'yellow' | 'night' | 'chalk'`
  - `const PALETTE: Record<ArcadeColor, string>` (hex de la palette)
  - `const TEXT_ON: Record<ArcadeColor, 'night' | 'white'>` (couleur de texte lisible sur l'aplat)
  - `const surfaceClass: Record<ArcadeColor, string>` : chaînes littérales Tailwind fond + texte, par ex. `'bg-orange text-night'`, `'bg-magenta text-white'`
  - `contrastRatio(a: string, b: string): number` (formule WCAG 2.x, hex `#RRGGBB`)
  - Utilitaires Tailwind : `bg-orange` … `bg-chalk` / `text-*` / `border-*`, `font-title`, `font-text`, `cut` (coin haut droit coupé, taille réglée par la variable CSS `--cut`, 14px par défaut)

- [ ] **Step 1 : écrire le test qui échoue** dans `src/test/lib/contrast.test.ts`

```ts
it('computes WCAG ratios', () => {
  expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
  expect(contrastRatio('#121212', '#FFFFFF')).toBeCloseTo(18.73, 1);
  expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
});

it.each(Object.keys(PALETTE) as ArcadeColor[])('text on %s meets AA', color => {
  const text = TEXT_ON[color] === 'white' ? '#FFFFFF' : PALETTE.night;
  expect(contrastRatio(PALETTE[color], text)).toBeGreaterThanOrEqual(4.5);
});

it('surface classes pair each background with its readable text', () => {
  for (const color of Object.keys(PALETTE) as ArcadeColor[]) {
    expect(surfaceClass[color]).toBe(`bg-${color} text-${TEXT_ON[color]}`);
  }
});
```

- [ ] **Step 2 : lancer le test pour le voir échouer**

Run : `npx vitest run src/test/lib/contrast.test.ts`
Attendu : FAIL, modules `@/lib/contrast` et `@/components/arcade/palette` introuvables.

- [ ] **Step 3 : implémenter `contrastRatio` et `palette.ts`**

`TEXT_ON` : `white` pour `magenta` et `night`, `night` pour tous les autres.

- [ ] **Step 4 : déclarer les jetons et les polices**

Dans `globals.css`, ajouter (sans retirer l'existant) :
- un bloc `@theme` avec `--color-orange`, `--color-blue`, `--color-magenta`, `--color-green`, `--color-yellow`, `--color-night`, `--color-chalk` (valeurs de `PALETTE`) ;
- dans un bloc `@theme inline` : `--font-title: var(--font-barlow-condensed), system-ui, sans-serif;` et `--font-text: var(--font-barlow), system-ui, sans-serif;` ;
- l'utilitaire `@utility cut { clip-path: polygon(0 0, calc(100% - var(--cut, 14px)) 0, 100% var(--cut, 14px), 100% 100%, 0 100%); }`.

Dans `@layer base`, `body` et `html` passent à `bg-white text-night font-text`. Les règles `h1…h4 { font-display }` et `::selection` restent pour les pages pas encore migrées. Le `:focus-visible` passe à `outline: 3px solid var(--color-night)`.

Dans `layout.tsx`, charger `Barlow` (poids 400, 600, 700 ; variable `--font-barlow`) et `Barlow_Condensed` (poids 700, 800 ; styles `normal` et `italic` ; variable `--font-barlow-condensed`) depuis `next/font/google`, en plus des deux polices actuelles (encore utilisées par les anciennes pages). `theme-color` passe à `#ffffff`. Le `<body>` passe de `bg-paper font-body text-ink` à `bg-white font-text text-night`.

- [ ] **Step 5 : lancer le test et vérifier qu'il passe**

Run : `npx vitest run src/test/lib/contrast.test.ts`
Attendu : PASS (3 tests, dont 7 cas pour `it.each`).

- [ ] **Step 6 : vérifier la compilation**

Run : `npx tsc --noEmit`
Attendu : aucune erreur.

- [ ] **Step 7 : commit**

```bash
git add lsf-web/src/components/arcade/palette.ts lsf-web/src/lib/contrast.ts lsf-web/src/test/lib/contrast.test.ts lsf-web/src/app/globals.css lsf-web/src/app/layout.tsx
git commit -m "feat(front): jetons, polices Barlow et contraste AA du style angles coupés" -m "Refs #6"
```

---

### Task 2 : composants de base

**Files :**
- Create : `lsf-web/src/components/arcade/CutBlock.tsx`
- Create : `lsf-web/src/components/arcade/SkewButton.tsx`
- Create : `lsf-web/src/components/arcade/ArcadeTitle.tsx`
- Test : `lsf-web/src/test/components/arcade/SkewButton.test.tsx`

**Interfaces :**
- Consumes : `ArcadeColor`, `surfaceClass` (tâche 1), utilitaires `cut`, `font-title`.
- Produces :
  - `CutBlock({ color = 'orange', cut = 'md', as = 'div', className, children, ...rest })` : `cut` vaut `'sm' | 'md' | 'lg'` pour 10, 14 ou 24 px (classes `[--cut:10px]`, `[--cut:14px]`, `[--cut:24px]`) ; applique `cut` et `surfaceClass[color]`. `as` accepte `'div' | 'section' | 'article' | 'li'`.
  - `SkewButton({ href, className, children, ...buttonProps })` : `<Link>` si `href` est fourni, `<button type="button">` sinon. Fond `night`, texte blanc, `font-title` majuscules, `skewX(-12deg)` sur le conteneur et `skewX(12deg)` sur le `<span>` intérieur pour garder le texte droit. `:active` → `translateY(2px)`. `disabled` → opacité 50 %, `cursor-not-allowed`. `focus-visible` → contour 3px `orange` décalé de 3px.
  - `ArcadeTitle({ as = 'h1', size = 'lg', className, children })` : `font-title font-extrabold uppercase italic leading-[0.9]`. `size` : `'md'` = `text-2xl`, `'lg'` = `text-4xl md:text-5xl`, `'xl'` = `text-5xl md:text-7xl`. `as` accepte `'h1' | 'h2' | 'h3' | 'span'`.

- [ ] **Step 1 : écrire le test qui échoue** dans `src/test/components/arcade/SkewButton.test.tsx`

```tsx
it('renders a link when href is given', () => {
  render(<SkewButton href="/jeux">Jouer</SkewButton>);
  expect(screen.getByRole('link', { name: 'Jouer' })).toHaveAttribute('href', '/jeux');
});

it('renders a button that fires onClick otherwise', async () => {
  const onClick = vi.fn();
  render(<SkewButton onClick={onClick}>Rejouer</SkewButton>);
  await userEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
  expect(onClick).toHaveBeenCalledOnce();
});

it('does not fire onClick when disabled', async () => {
  const onClick = vi.fn();
  render(<SkewButton onClick={onClick} disabled>Rejouer</SkewButton>);
  await userEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
  expect(onClick).not.toHaveBeenCalled();
});
```

- [ ] **Step 2 : lancer le test pour le voir échouer**

Run : `npx vitest run src/test/components/arcade/SkewButton.test.tsx`
Attendu : FAIL, module `@/components/arcade/SkewButton` introuvable.

- [ ] **Step 3 : implémenter les trois composants** selon les signatures ci-dessus.

- [ ] **Step 4 : lancer le test et vérifier qu'il passe**

Run : `npx vitest run src/test/components/arcade/SkewButton.test.tsx`
Attendu : PASS (3 tests).

- [ ] **Step 5 : commit**

```bash
git add lsf-web/src/components/arcade/CutBlock.tsx lsf-web/src/components/arcade/SkewButton.tsx lsf-web/src/components/arcade/ArcadeTitle.tsx lsf-web/src/test/components/arcade/SkewButton.test.tsx
git commit -m "feat(front): bloc coupé, bouton incliné et titre condensé" -m "Refs #6"
```

---

### Task 3 : barre de joueur

**Files :**
- Create : `lsf-web/src/components/arcade/PlayerBar.tsx`
- Create : `lsf-web/src/components/arcade/ConnectedPlayerBar.tsx`
- Test : `lsf-web/src/test/components/arcade/PlayerBar.test.tsx`

**Interfaces :**
- Consumes : `getLevelFromXp(xp)` de `@/lib/profile` (100 XP par niveau, renvoie `{ level, xpInLevel, xpForNext }`), `useAuthStore`, `useProgressStore`.
- Produces :
  - `PlayerBar({ username, xpTotal, streakDays, points }: { username: string; xpTotal: number; streakDays: number; points?: number })` : barre noire, texte blanc. De gauche à droite : badge jaune coupé « Niveau N » (`CutBlock color="yellow" cut="sm"`), pseudo (`truncate`, masqué sous `sm`), 10 segments inclinés (`skewX(-20deg)`, allumés en `green`, éteints en `#333`) dans un conteneur `role="progressbar"` avec `aria-label="Expérience du niveau"`, `aria-valuenow={xpInLevel}`, `aria-valuemin={0}`, `aria-valuemax={xpForNext}`, puis le texte « {xpInLevel} / {xpForNext} XP », la série et les points (masqués sous `sm`, absents si `points` est `undefined`). Segments allumés : `Math.floor(xpInLevel / xpForNext * 10)`. Nombres formatés avec `toLocaleString('fr-FR')`.
  - `ConnectedPlayerBar()` : rend `PlayerBar` avec `user.username`, `progress.xpTotal` et `progress.streakDays`, sans `points` (le total de points arrive au lot 2, #7). Rend `null` si `user` ou `progress` vaut `null`.

- [ ] **Step 1 : écrire les tests qui échouent** dans `src/test/components/arcade/PlayerBar.test.tsx`

```tsx
const base = { username: 'Raphaël', xpTotal: 340, streakDays: 12 };

it('shows level, XP in level and streak', () => {
  render(<PlayerBar {...base} />);
  expect(screen.getByText('Niveau 4')).toBeInTheDocument();
  expect(screen.getByText('40 / 100 XP')).toBeInTheDocument();
  expect(screen.getByText('12 jours de série')).toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'Expérience du niveau' })).toHaveAttribute('aria-valuenow', '40');
});

it('lights one segment per 10 % of the level', () => {
  render(<PlayerBar {...base} />);
  expect(screen.getAllByTestId('xp-segment-on')).toHaveLength(4);
  expect(screen.getAllByTestId('xp-segment-off')).toHaveLength(6);
});

it('starts the next level empty when XP lands on a threshold', () => {
  render(<PlayerBar {...base} xpTotal={200} />);
  expect(screen.getByText('Niveau 3')).toBeInTheDocument();
  expect(screen.getByText('0 / 100 XP')).toBeInTheDocument();
  expect(screen.queryAllByTestId('xp-segment-on')).toHaveLength(0);
});

it.each([[0, '0 jour de série'], [1, '1 jour de série'], [2, '2 jours de série']])(
  'pluralises a streak of %i', (days, label) => {
    render(<PlayerBar {...base} streakDays={days} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

it('shows points only when provided', () => {
  const { rerender } = render(<PlayerBar {...base} />);
  expect(screen.queryByText(/points/)).not.toBeInTheDocument();
  rerender(<PlayerBar {...base} points={1280} />);
  expect(screen.getByText(/1\s280 points/)).toBeInTheDocument();
});

it('truncates a long username', () => {
  render(<PlayerBar {...base} username={'x'.repeat(80)} />);
  expect(screen.getByText('x'.repeat(80))).toHaveClass('truncate');
});

describe('ConnectedPlayerBar', () => {
  afterEach(() => {
    useAuthStore.setState({ user: null });
    useProgressStore.setState({ progress: null });
  });

  it('renders nothing while progress is not loaded', () => {
    useAuthStore.setState({ user: { id: '1', email: 'a@b.c', username: 'Raphaël', role: 'User', createdAt: '' } });
    const { container } = render(<ConnectedPlayerBar />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the bar once user and progress are known', () => {
    useAuthStore.setState({ user: { id: '1', email: 'a@b.c', username: 'Raphaël', role: 'User', createdAt: '' } });
    useProgressStore.setState({ progress: { xpTotal: 340, streakDays: 12, lessonsCompleted: 3, completedLessonIds: [] } });
    render(<ConnectedPlayerBar />);
    expect(screen.getByText('Niveau 4')).toBeInTheDocument();
  });
});
```

Les segments portent `data-testid="xp-segment-on"` ou `data-testid="xp-segment-off"`.

- [ ] **Step 2 : lancer les tests pour les voir échouer**

Run : `npx vitest run src/test/components/arcade/PlayerBar.test.tsx`
Attendu : FAIL, modules introuvables.

- [ ] **Step 3 : implémenter `PlayerBar` et `ConnectedPlayerBar`**

- [ ] **Step 4 : lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/test/components/arcade/PlayerBar.test.tsx`
Attendu : PASS.

- [ ] **Step 5 : commit**

```bash
git add lsf-web/src/components/arcade/PlayerBar.tsx lsf-web/src/components/arcade/ConnectedPlayerBar.tsx lsf-web/src/test/components/arcade/PlayerBar.test.tsx
git commit -m "feat(front): barre de joueur (niveau, XP, série)" -m "Refs #6"
```

---

### Task 4 : transition en volet diagonal

**Files :**
- Create : `lsf-web/src/components/arcade/PageWipe.tsx`
- Create : `lsf-web/src/app/template.tsx`
- Test : `lsf-web/src/test/components/arcade/PageWipe.test.tsx`

**Interfaces :**
- Consumes : `useReducedMotion` et `motion` de `framer-motion`.
- Produces : `PageWipe()` (composant client, sans props). `template.tsx` rend `<><PageWipe />{children}</>`.

Comportement (choix faits pour ce lot) :
- Next ne joue pas d'animation de sortie avec l'App Router. On joue donc la **seconde moitié** du volet : la nouvelle page monte sous deux bandes qui la couvrent, puis les bandes filent vers la droite. On voit d'abord la bande noire partir, puis la bande orange, puis la page.
- Bandes : `position: fixed`, `top: -10%`, `bottom: -10%`, `left: -30%`, `width: 160%`, `skewX(-18deg)`, `z-[60]` (au-dessus de l'en-tête `z-50`), `pointer-events-none`, conteneur `aria-hidden`. La bande noire est au-dessus de l'orange. Animation `x` de `'0%'` à `'140%'`, 0,45 s, `ease: [0.7, 0, 0.3, 1]`. La bande noire part à 0 s, l'orange à 0,08 s. Le composant rend `null` quand l'animation de la bande orange est terminée (`onAnimationComplete`).
- Pas de volet au premier affichage, pour que le HTML rendu par le serveur ne soit jamais couvert, même si le JS tarde. Implémentation : une variable de module `let hasMounted = false` passée à `true` dans un `useEffect`, et lue dans l'initialiseur d'un `useState`. On ne la modifie jamais pendant le rendu, parce que le serveur garde l'état du module d'une requête à l'autre.
- `useReducedMotion()` vrai → `null`.

- [ ] **Step 1 : écrire les tests qui échouent** dans `src/test/components/arcade/PageWipe.test.tsx`

```tsx
const reduced = vi.fn(() => false);
vi.mock('framer-motion', async importOriginal => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => reduced(),
}));

beforeEach(() => reduced.mockReturnValue(false));

// La variable de module doit repartir de zéro à chaque test
async function loadPageWipe() {
  vi.resetModules();
  return (await import('@/components/arcade/PageWipe')).PageWipe;
}

it('does not cover the page on first load', async () => {
  const PageWipe = await loadPageWipe();
  const { container } = render(<PageWipe />);
  expect(container).toBeEmptyDOMElement();
});

it('plays on later navigations without blocking clicks or screen readers', async () => {
  const PageWipe = await loadPageWipe();
  render(<PageWipe />).unmount();
  const { container } = render(<PageWipe />);
  const overlay = container.firstElementChild!;
  expect(overlay).toHaveAttribute('aria-hidden', 'true');
  expect(overlay).toHaveClass('pointer-events-none');
  expect(overlay.children).toHaveLength(2);
});

it('stays off when the user prefers reduced motion', async () => {
  reduced.mockReturnValue(true);
  const PageWipe = await loadPageWipe();
  render(<PageWipe />).unmount();
  const { container } = render(<PageWipe />);
  expect(container).toBeEmptyDOMElement();
});
```

- [ ] **Step 2 : lancer les tests pour les voir échouer**

Run : `npx vitest run src/test/components/arcade/PageWipe.test.tsx`
Attendu : FAIL, module introuvable.

- [ ] **Step 3 : implémenter `PageWipe` et `template.tsx`**

- [ ] **Step 4 : lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/test/components/arcade/PageWipe.test.tsx`
Attendu : PASS (3 tests).

- [ ] **Step 5 : commit**

```bash
git add lsf-web/src/components/arcade/PageWipe.tsx lsf-web/src/app/template.tsx lsf-web/src/test/components/arcade/PageWipe.test.tsx
git commit -m "feat(front): transition entre les pages en volet diagonal" -m "Refs #6"
```

---

### Task 5 : en-tête et layout commun

**Files :**
- Modify : `lsf-web/src/components/Navbar.tsx` (style uniquement : liens, menu téléphone et déconnexion gardent leur logique)
- Modify : `lsf-web/src/app/layout.tsx` (lignes 42-46)
- Modify : `CHANGELOG.md` (section « Non publié »)

**Interfaces :**
- Consumes : `CutBlock`, `SkewButton`, `ArcadeTitle`, `ConnectedPlayerBar`, `surfaceClass`.

- [ ] **Step 1 : rendre l'en-tête `sticky`**

Dans `layout.tsx`, remplacer `<Navbar />` + `<div className="pt-16 …">` par `<div className="sticky top-0 z-50"><Navbar /><ConnectedPlayerBar /></div>` suivi de `<div className="flex flex-1 flex-col">{children}</div>`. Dans `Navbar.tsx`, le `<header>` perd `fixed top-0 left-0 right-0 z-50`.

- [ ] **Step 2 : passer `Navbar` au nouveau style**

- Barre blanche `h-14`, filet bas `border-b-2 border-night`.
- Logo : `ArcadeTitle as="span" size="md"`, « L'EAR'N » en noir suivi de « IT » dans un `CutBlock color="orange" cut="sm"`.
- Liens en `font-title` majuscules italiques. Le lien actif devient un `CutBlock cut="sm"` de la couleur de sa section : Accueil `yellow`, Modules `green`, Dictionnaire `blue`, Jeux `orange`. Les autres liens sont soulignés au survol (2px, `night`).
- Pastilles XP et série supprimées : la barre de joueur les porte.
- Visiteur : lien « Connexion » en texte, `SkewButton href="/register"` « S'inscrire ».
- Connecté : lien vers le profil (pseudo) et bouton de déconnexion en icône (`aria-label="Déconnexion"`).
- Menu téléphone : panneau blanc, liens empilés en `CutBlock` pleine largeur pour le lien actif.
- Plus aucune classe de l'ancien style dans le fichier : `btn*`, `sticker`, `panel`, `tile`, `shadow-hard*`, `bg-paper`, `bg-ink`, `bg-sun`, `bg-tomato`, `bg-ocean`, `bg-mint`, `font-display`.

- [ ] **Step 3 : vérifier qu'il ne reste aucune classe de l'ancien style**

Run : `grep -nE "\b(btn[-a-z]*|sticker|panel|tile|shadow-hard[-a-z]*|(bg|text|border)-(paper|ink|sun|tomato|ocean|mint)|font-display)\b" src/components/Navbar.tsx`
Attendu : aucune ligne.

- [ ] **Step 4 : suite complète, typage, lint, build**

Run : `npx vitest run && npx tsc --noEmit && npx eslint src && npm run build`
Attendu : seulement les 2 échecs déjà connus de `ProfileXpBar.test.tsx` (#1), aucune erreur de typage, de lint ni de build.

- [ ] **Step 5 : vérification visuelle** (`npm run dev`, API lancée, voir `local_dev_run` dans les notes)

- Visiteur sur `/` : en-tête blanc, pas de barre de joueur, bouton « S'inscrire » incliné.
- Connecté : barre noire sous l'en-tête, niveau, XP et série justes par rapport à `/profile`. Sur 375 px de large, le pseudo et les points disparaissent et rien ne déborde.
- Navigation `/modules` → `/jeux` : bande noire puis bande orange qui filent vers la droite. Rien au premier chargement de la page.
- Système en « réduire les animations » : aucune bande.
- Tab au clavier : contour visible sur chaque lien et sur le bouton.
- Les anciennes pages restent lisibles (fond blanc, ancien style par-dessus) : c'est attendu jusqu'aux lots 3 à 8.

- [ ] **Step 6 : CHANGELOG et commit**

Dans `CHANGELOG.md`, section `## [Non publié]`, créer `### Ajouté` avec : « Nouveau socle visuel « angles coupés » : polices Barlow, en-tête et barre de joueur, transition entre les pages (#6). »

```bash
git add lsf-web/src/components/Navbar.tsx lsf-web/src/app/layout.tsx CHANGELOG.md
git commit -m "feat(front): en-tête et barre de joueur au style angles coupés" -m "Closes #6"
```
