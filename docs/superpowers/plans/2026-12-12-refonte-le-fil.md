# Refonte « Le fil » : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer toute l'interface du portfolio par la direction « Le fil », en anglais et en français, avec un formulaire qui envoie vraiment et aucune affirmation non vérifiée.

**Architecture:** On garde le socle de `dev` (langues, redirections, tests, Sanity en sommeil) et on refait l'interface. Les pages sont rendues à l'avance par le serveur. Le navigateur n'anime que ce qui répond à un geste, plus la scène d'accueil, chargée après l'affichage du titre. Les contenus vivent dans `src/content`, typés et contrôlés.

**Tech Stack:** Next 16.3.4, React 19.2, Tailwind 4.3, next-intl 4.14, shadcn (base « Base UI » 1.9), GSAP 3.15 et ScrollTrigger pour l'accueil, WebGL2 sans bibliothèque, Resend par son API HTTP, Vitest, Playwright.

**Spec:** [docs/superpowers/specs/2026-12-12-refonte-le-fil-design.md](../specs/2026-12-12-refonte-le-fil-design.md). Les maquettes validées sont dans [docs/design](../../design/) : elles fixent l'aspect, les textes proposés et les réglages. Ce plan dit quoi en faire.

---

## Pour Florentin

### Ce que tu verras à chaque lot

Chaque lot finit par un aperçu en ligne. Le suivant attend ton accord.

| Lot             | Tu pourras                                                                           | Il me faut de toi                                                              |
| --------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| 1. Socle        | Naviguer en deux langues : barre, menu plein écran, pied de page. Pages encore vides | Rien                                                                           |
| 2. Accueil      | Vivre la page entière : ruban, domaines, projets, méthode, parcours, contact         | Parcours exact et dates. Projets à montrer                                     |
| 3. Projets      | Ouvrir un aperçu, filtrer, lire l'étude d'IssueSync                                  | Par projet : ton rôle, ton droit d'en parler. Limites d'IssueSync : oui ou non |
| 4. Autres pages | Lire About et Expertise, t'envoyer un message                                        | Master, portrait ou non, adresse qui reçoit, clé Resend posée par toi          |
| 5. Finition     | Essayer sur ton téléphone, voir les images de partage et les mesures                 | Ton téléphone Android, dix minutes                                             |

Sans réponse, le lot avance quand même : l'élément concerné reste visible sur l'aperçu et absent du site public.

### Ce que ton accord sur ce plan autorise

- Des enregistrements Git réguliers sur la branche `feat/refonte-le-fil`.
- L'envoi de cette branche sur GitHub à la fin de chaque lot, pour créer l'aperçu Vercel.

Ton dépôt est public : ce qui est envoyé devient lisible sur GitHub, même si l'aperçu Vercel reste protégé. Cela concerne les maquettes, ce plan et les contenus encore à confirmer. Les deux captures où l'on voit des noms et une adresse e-mail (Univ-Check et Sapientia) restent sur ta machine.

Il n'autorise ni fusion, ni mise en production, ni envoi de la branche du correctif. Chacun te sera demandé.

### Ce que les essais ont appris

Essais faits dans une copie jetable, hors du dépôt, le 12 décembre 2026.

| Question                                     | Résultat                                                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Le site actuel est-il sain ?                 | Oui : 127 tests unitaires passent, le site se construit en 1 min 30                                             |
| Faut-il mettre Node à jour ?                 | Pas pour commencer : tout passe avec ton Node 22, avec un simple avertissement. Node 24 reste conseillé         |
| Le passage de l'aperçu à l'étude de cas ?    | Il marche avec Next.js 16.3.4, sans bibliothèque                                                                |
| Et au retour, avec le bouton du navigateur ? | La page change d'un coup, sans animation. C'est une limite de React, pas un réglage. L'aperçu se rouvre bien    |
| L'aperçu a-t-il sa propre adresse ?          | Oui : Retour, Suivant, lien partagé et retour du focus fonctionnent                                             |
| Les aperçus Vercel sont-ils publics ?        | Non, il faut ta connexion Vercel. On peut donc y montrer les projets à confirmer                                |
| Les contrôles automatiques de GitHub ?       | **Bloqués depuis septembre par un problème de facturation de ton compte GitHub.** Je les lance ici en attendant |

---

## Global Constraints

Valables pour toutes les tâches.

**Contenu**

- Aucune invention. Un projet, un poste ou un chiffre non confirmé porte `status: 'draft'` et n'apparaît jamais en production.
- Jamais publiés : 99,9 %, moins de 400 ms, 0 % de fraude, 100 % de fiabilité, 50 M$, 40 %, 98 %, « plus de 20 applications », « Technology Architect ». Pour IssueSync : ni empreinte, ni GraphQL, ni Commander, ni fidélité de 100 %.
- Nom affiché : **Florentin Tchangai**. Titre : « Software engineer and solution architect ».
- Aucune donnée personnelle des CV en PDF dans un message, un commit ou une pull request.
- Les textes viennent des maquettes. Ceux que les maquettes signalent « à confirmer » sont relus par Florentin avant la mise en ligne.

**Aspect**

- Couleurs : fond `#101512`, surface `#171F1A`, surface haute `#202B24`, forêt `#1F5140`, menthe `#6CC3A2`, menthe claire `#9FE3C8`, ivoire `#E9E8E0`, secondaire `#A2ADA5`, filet `#29352D`, champ `#6B7B71`, acide `#D6FF58`, alerte `#FF9C82`. Déclarées dans `globals.css` ; seuls `src/fil/palette.ts` et les images de partage peuvent les répéter.
- Interdits : étiquette en capitales au-dessus d'un titre, sections numérotées, grille de cartes identiques, bandeau de statistiques, halo, texte en dégradé, pastille « disponible », colonne latérale de métadonnées, ombre portée.
- Seuils : 820 px et 1200 px. Aucun débordement horizontal de 320 à 1920 px. Cibles tactiles de 44 px.
- Pages composées : un fichier `.module.css` à côté du composant, porté de la maquette, avec les variables de `globals.css`. Composants shadcn et mises en page simples : classes Tailwind.

**Mouvement**

- Courbes : `--ease-out` (0.23, 1, 0.32, 1), `--ease-in-out` (0.77, 0, 0.175, 1), `--ease-panel` (0.32, 0.72, 0, 1). Durées : tableau du §6 de la conception.
- On n'anime que `transform`, `opacity`, `clip-path` et la longueur des traits SVG. Menu et aperçu utilisent des **transitions** CSS, jamais des `@keyframes` : ce sont elles qui repartent de la position visible.
- Mouvement réduit : rien d'épinglé, tracés complets, fondus de 160 ms seulement. Le scroll natif n'est jamais détourné.
- Animation de l'accueil : 60 Ko compressés au plus, GSAP compris, chargée après le titre.

**Technique**

- Composant serveur par défaut. `'use client'` seulement pour un geste ou un dessin mesuré à l'écran.
- `Link`, `useRouter` et `usePathname` viennent de `@/i18n/navigation`, jamais de `next/link`.
- Ne jamais recopier `history.state` dans `pushState` : Next.js ignore alors le changement d'adresse (constaté à l'essai).
- Un `<ViewTransition>` entoure **un seul** élément : autour de deux, le navigateur crée plusieurs morceaux (constaté à l'essai).
- Chaque tâche finit par `npm run verify` au vert.
- Dans les extraits, `…` remplace le corps d'un test : le commentaire de la ligne dit exactement ce qu'il vérifie. `@public` marque un test joué sur la version sans brouillons, celle que verra le public.

## Review Focus

Ce que la conception ne dit pas et qui gênerait le plus un visiteur. Chaque ligne a son test dans la tâche citée.

1. **Quitter l'accueil et y revenir plusieurs fois.** La scène repart, la position de lecture est juste, et aucune mémoire graphique ne s'accumule : un navigateur coupe le WebGL après une quinzaine de scènes oubliées (tâche 9).
2. **Le script d'animation n'arrive jamais** (réseau faible, bloqueur). L'accueil ne doit pas laisser quatre écrans vides : au bout de 4 s, il passe en version immobile complète (tâche 9).
3. **Un lien `?preview=` faux, ancien ou vers un projet non publié.** La page s'affiche normalement, sans panneau vide ni erreur (tâche 11).
4. **Un envoi lent ou répété.** Deux clics n'envoient qu'un message, un serveur muet donne un échec clair après 8 s, et le texte saisi reste (tâche 16).
5. **Tourner le téléphone au milieu de la scène ou du fil.** Les cinq domaines restent sur leurs lignes et le fil se redessine (tâches 9 et 10).

## Structure des fichiers

| Fichier                                                         | Rôle                                                                         |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/styles/globals.css`                                        | Couleurs, courbes, base, passages entre pages. Seule source des couleurs     |
| `src/fonts/`                                                    | Newsreader italique d'affiche et deux polices fixes pour les images, licence |
| `src/lib/fonts.ts`, `src/lib/site.ts`                           | Les quatre polices ; nom, titre, liens, navigation                           |
| `src/content/{types,projects,career,domains,validate,index}.ts` | Contenus et leurs règles ; les pages ne lisent que `index.ts`                |
| `src/fil/ribbon.ts`                                             | La géométrie du ruban à partir d'un nom. Fonction pure                       |
| `src/app/fil/[name]/route.ts`                                   | Les rubans fixes en fichiers SVG, hors du HTML                               |
| `src/fil/scene/{shaders,renderer,guard,timeline,mount}.ts`      | La scène d'accueil. Aucun autre fichier n'importe GSAP                       |
| `src/fil/thread.ts`                                             | Le fil de la méthode au contact : géométrie et avancement                    |
| `src/components/ui/`                                            | Composants shadcn, habillés                                                  |
| `src/components/layout/`                                        | Barre, menu, pied de page, langue, heure, passage de page                    |
| `src/components/home/`                                          | Une section de l'accueil par fichier                                         |
| `src/modules/projects/`                                         | Index, planches, aperçu, geste de fermeture                                  |
| `src/modules/case-study/`                                       | Couverture, parties, schémas ; `studies/issuesync.tsx`                       |
| `src/modules/contact/`                                          | Schéma, envoi, limite, action, formulaire                                    |
| `tests/e2e/pages.spec.ts`                                       | Contrôles communs à toutes les pages, langues et largeurs                    |

---

# Lot 1 : Socle

### Task 1: Table rase et outillage

**Files:**

- Modify: `.gitignore`, `.prettierignore`, `eslint.config.mjs`, `tsconfig.json`, `package.json`, `playwright.config.ts`, `src/lib/{site,json-ld}.ts`, `src/app/sitemap.ts`, `messages/{en,fr}.json`, `src/app/(site)/[locale]/{layout,page}.tsx` et les pages `about`, `contact`, `expertise`, `work`
- Create: `src/components/layout/pending-page.tsx`
- Delete: `src/components/home/`, `src/components/theme-provider.tsx`, `src/components/layout/theme-toggle.tsx`, `src/modules/`, `src/lib/projects-data.ts`, `src/app/(site)/[locale]/writing/`, `src/app/(site)/[locale]/work/[slug]/`, `public/about-me*.png`, `public/cv*`, `public/resume.pdf`, `public/projects/`
- Test: `tests/unit/claims.test.ts`, `tests/unit/seo.test.ts`

**Interfaces:**

- Produces: `SITE: {name; role: Record<'en' | 'fr', string>; location; github; linkedin; npm; email}` ; `npm run verify` ; `<PendingPage title={string} />`, page d'attente supprimée en tâche 19.

- [ ] **Step 1: Enregistrer les documents validés.** Ajouter `docs/design/**/p-univ.webp` et `docs/design/**/p-sapientia.webp` à `.gitignore` : elles montrent des noms et une adresse, et le dépôt est public. Ajouter `.claude/` à `.prettierignore`, aux `ignores` d'ESLint et à `exclude` de `tsconfig.json`, ainsi que `docs/design/**` à ceux d'ESLint. Passer Prettier sur `docs/*.md`. Commit : `docs: conception, maquettes et plan de la refonte`. Ne pas enregistrer `.claude/`. Avant le commit, `git diff --cached --name-only` ne doit citer ni `.claude/`, ni ces deux captures.
- [ ] **Step 2: Écrire les tests**

```ts
// tests/unit/claims.test.ts
const served = readdirSync('public', {recursive: true}).map(String);
it('ne sert ni CV, ni portrait, ni capture non validés', () => {
  expect(served.filter((f) => /\.(pdf|txt|png|jpe?g|webp)$/i.test(f))).toEqual([]);
});

// Parcourt messages/, src/content, src/lib et src/modules/case-study/studies. Pas le CSS, où « 400ms » est une durée.
const BANNED = [
  /99[.,]9 ?%/,
  /400 ?ms/,
  /50 ?M\$|\$ ?50/,
  /\b(40|98|100) ?%/,
  /Technology Architect/i,
  /GraphQL/i,
  /Commander/,
];
it.each(BANNED)('%s n’apparaît nulle part', (pattern) => {
  expect(filesMatching(pattern)).toEqual([]);
});
```

- [ ] **Step 3: Lancer `npm test -- claims`.** Attendu : échec, liste des fichiers en cause.
- [ ] **Step 4: Supprimer et réduire.** Chaque route restante rend `<PendingPage>` avec son seul `h1`. Les messages ne gardent que `meta`, `nav`, `language`, `a11y`, `footer`, `notFound` et les titres. `getPersonJsonLd` ne contient plus que nom, titre, ville et liens ; `getProjectJsonLd` disparaît jusqu'à la tâche 17. Désinstaller `next-themes`.
- [ ] **Step 5: Outiller.** `verify` enchaîne `format:check`, `validate:archive`, `lint`, `typecheck`, `typegen:check`, `test`, `test:e2e` (qui construit le site). Playwright utilise `channel: process.env.CI ? undefined : 'chrome'`, et son serveur reçoit `SHOW_DRAFTS=1` et un `SANITY_PREVIEW_SECRET` factice : sans lui, deux tests existants échouent en 500.
- [ ] **Step 6: Lancer `npm run verify`.** Attendu : tout passe. Le test de bascule de thème est supprimé, avec la raison dans le commit.
- [ ] **Step 7: Commit** `refactor: retirer l’ancienne interface et les affirmations non vérifiées`

### Task 2: Langues et adresses

**Files:**

- Modify: `src/i18n/routing.ts`, `src/lib/redirects.ts`, `src/components/layout/language-switch.tsx`, `src/app/global-not-found.tsx`, `src/app/sitemap.ts`
- Test: `tests/unit/{routing,redirects}.test.ts`, `tests/e2e/foundations.spec.ts`

**Interfaces:**

- Produces: `routing` avec `locales: ['en', 'fr']`, `defaultLocale: 'en'`, `localePrefix: 'always'`, sans `pathnames` ; `type Locale = 'en' | 'fr'`. Les liens s'écrivent donc `href="/work/issuesync"`.

- [ ] **Step 1: Réécrire les tests**

```ts
expect(routing.locales).toEqual(['en', 'fr']);
expect(routing.defaultLocale).toBe('en');
expect('pathnames' in routing && routing.pathnames).toBeFalsy();

const expected = [
  ['/about', '/en/about', true],
  ['/resume', '/en/about', true],
  ['/projects', '/en/work', true],
  ['/contact', '/en/contact', true],
  // Provisoire : deviendra /en/insights quand la section existera.
  ['/blog', '/en', false],
  ['/blog/:slug', '/en', false],
] as const;
```

Parcours : un navigateur en `de-DE` arrive sur `/en` ; `/fr/about` puis clic sur `EN` mène à `/en/about` ; `/fr/travaux` et `/en/writing` répondent 404 ; la page 404 sans langue a `lang="en"`.

- [ ] **Step 2: Lancer `npm test` et `npm run test:e2e -- foundations`.** Attendu : échec sur les anciennes valeurs.
- [ ] **Step 3: Implémenter.** `permanent: false` pour le blog : une redirection permanente serait gardée en mémoire par les navigateurs. `LanguageSwitch` passe `href={usePathname()}`.
- [ ] **Step 4: Relancer.** Attendu : tout passe, `/admin` répond toujours 410.
- [ ] **Step 5: Commit** `feat(i18n): anglais par défaut et mêmes chemins dans les deux langues`

### Task 3: Couleurs, polices et shadcn

**Files:**

- Modify: `src/styles/globals.css`, `src/lib/fonts.ts`, `package.json`
- Create: `components.json`, `src/components/ui/{button,input,textarea,label,field,dialog,toggle,toggle-group,separator,spinner}.tsx`, `src/fonts/newsreader-affiche-300-italique.woff2`, `src/fonts/OFL.txt`
- Test: `tests/unit/tokens.test.ts`

**Interfaces:**

- Produces: utilitaires `bg-background`, `bg-card`, `bg-popover`, `bg-secondary` (forêt), `bg-primary` (menthe), `text-mint-light`, `text-muted-foreground`, `text-on-forest`, `border-border`, `border-input`, `ring-ring` ; `font-display`, `font-serif`, `font-sans`, `font-mono` ; `ease-out`, `ease-in-out`, `ease-panel`.
- Produces: `<Button variant="default" | "ivory" | "link" size="default" | "sm">` (48 et 44 px, échelle 0,97 en 140 ms à l'appui) ; `<Spinner />`, les trois fils qui se tendent ; `fontVariables: string`.

- [ ] **Step 1: Réécrire les tests de couleurs.** Lire les valeurs dans `globals.css` et calculer les contrastes WCAG.

```ts
it.each([
  ['foreground', 'background', 4.5],
  ['muted-foreground', 'background', 4.5],
  ['primary-foreground', 'primary', 4.5],
  ['foreground', 'secondary', 4.5],
  ['mint-light', 'secondary', 4.5],
  ['destructive', 'card', 4.5],
  ['ring', 'secondary', 3],
  ['input', 'background', 3],
])('%s sur %s atteint %d', (a, b, min) =>
  expect(contrast(token(a), token(b))).toBeGreaterThanOrEqual(min),
);

it('aucune couleur en dur hors des fichiers autorisés', () => {
  // Autorisés : globals.css, src/fil/palette.ts, src/app/**/opengraph-image.tsx, src/sanity
  expect(filesMatching(/#[0-9a-f]{6}\b/i)).toEqual([]);
});
it('aucune variante dark: dans les composants', () => expect(filesMatching(/\bdark:/)).toEqual([]));
```

- [ ] **Step 2: Lancer `npm test -- tokens`.** Attendu : échec.
- [ ] **Step 3: Installer shadcn.** Commandes vérifiées à l'essai :

```bash
npx shadcn@4.24.1 init --base base --preset nova --yes --no-reinstall --no-pointer --no-rtl
npx shadcn@4.24.1 add button input textarea field dialog toggle-group --yes
```

L'outil ajoute des gris et un second bloc de variables : les remplacer par la palette, dans un seul `:root` sombre relié par `@theme inline`. Poser `color-scheme: dark`, `--radius: 4px` et `scroll-padding-top: 96px`. Retirer `tw-animate-css` et `lucide-react`, que rien n'utilise ; passer `shadcn` en `devDependencies`. Le paquet `cn` est celui de l'équipe shadcn (vérifié).

- [ ] **Step 4: Charger les polices.** Archivo : `next/font/google`, `axes: ['wdth']`, `display: 'block'`, préchargée (88 Ko). Newsreader : `next/font/local`, fichier latin de `family=Newsreader:ital,opsz,wght@1,72,300` (24 Ko au lieu de 143), `display: 'block'`. Inter variable (47 Ko) et IBM Plex Mono 400 (14 Ko) : `display: 'swap'`, Plex non préchargée. `block` évite que le titre change de largeur sous les yeux.
- [ ] **Step 5: Habiller les composants** d'après `docs/design/pages/fil.css` (boutons, champs) et la planche `docs/design/systeme-design/`. Retirer `zoom-in`, `rounded-xl`, `backdrop-blur` et les classes `dark:` du dialogue : le menu et l'aperçu apportent leurs transitions.
- [ ] **Step 6: Lancer `npm run verify`.** Attendu : tout passe. Comparer les boutons à la planche, à l'écran.
- [ ] **Step 7: Commit** `feat(ui): palette, polices et composants shadcn`

### Task 4: Barre et pied de page

**Files:**

- Create: `src/components/layout/{lome-clock,use-compact}.tsx`, `tests/e2e/pages.spec.ts`, `tests/e2e/navigation.spec.ts`
- Modify: `src/components/layout/{site-header,site-footer,language-switch,skip-link}.tsx`, `src/lib/site.ts`, `src/app/(site)/[locale]/layout.tsx`, `messages/{en,fr}.json`
- Modify: `package.json` (`@axe-core/playwright` en développement)

**Interfaces:**

- Consumes: `Button`, `SITE`, `Locale`.
- Produces: `NAV: readonly {href: '/' | '/work' | '/about' | '/expertise' | '/contact'; key: 'home' | 'work' | 'about' | 'expertise' | 'contact'}[]` ; `useCompact(): boolean` ; `PAGES: string[]` dans `pages.spec.ts`, que chaque tâche de page complète.

- [ ] **Step 1: Écrire les contrôles communs.** Pour chaque page de `PAGES`, en `en` et `fr`, aux largeurs 320, 375, 768, 1024, 1440 et 1920 :

```ts
expect(
  await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
).toBeLessThanOrEqual(0);
expect(await page.locator('h1').count()).toBe(1);
expect(errors).toEqual([]); // console et exceptions
// À 375 : liens et boutons hors d'un paragraphe, 44 px de haut au moins
expect(await smallTargets(page)).toEqual([]);
// Une seule fois par page, à 1440 et 375 :
expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
```

Navigation : à 1199 px, les liens de la barre sont masqués et le bouton Menu visible ; à 1200 px, les cinq liens sont visibles ; à 359 px, la langue n'est plus dans la barre. Après 60 px de défilement sur `/en/work`, seuls le nom et Menu restent ; sur l'accueil, il faut un quart d'écran. La page courante porte `aria-current="page"`.

- [ ] **Step 2: Lancer `npm run test:e2e -- pages navigation`.** Attendu : échec.
- [ ] **Step 3: Implémenter** d'après `.bar` et `.foot` de `fil.css` et le gabarit de `fil.js`. `LomeClock` n'affiche l'heure qu'après le montage, dans un espace réservé, avec `Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Lome'})`. Le lien CV n'apparaît que si `SITE.cv` est défini (tâche 14).
- [ ] **Step 4: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 5: Commit** `feat(layout): barre, pied de page et contrôles communs`

### Task 5: Menu plein écran et passage de page

**Files:**

- Create: `src/components/layout/{site-menu,page-transition}.tsx`, `src/components/layout/site-menu.module.css`
- Modify: `src/components/layout/site-header.tsx`, `src/styles/globals.css`, les pages, `tests/e2e/navigation.spec.ts`

**Interfaces:**

- Consumes: `Dialog` de `src/components/ui/dialog.tsx`, `NAV`.
- Produces: `<SiteMenu />` ; `<PageTransition>{children}</PageTransition>`, à poser dans chaque `page.tsx` et jamais dans le `layout`, où il ne se déclencherait pas.

- [ ] **Step 1: Écrire les tests**

```ts
test('Échap pendant l’ouverture repart de la position visible', async ({page}) => {
  // Relève l'ouverture à chaque image, dans la page ; Échap part vers 120 ms
  const {before, maxAfter} = await escapeWhileOpening(page);
  expect(before).toBeLessThan(95); // on est bien en plein mouvement
  expect(maxAfter).toBeLessThanOrEqual(before + 1); // un départ de l'état « ouvert » remonterait à 100
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', {name: 'Menu'})).toBeFocused();
});
test('un lien du menu change de page puis referme le rideau', …); // /en/about, dialogue masqué, focus dans la page
test('le focus ne sort pas du menu', …); // 20 tabulations, l’élément actif reste dans le dialogue
test('mouvement réduit : fondu de 160 ms, sans déplacement', …); // clip-path toujours à 0 %
```

- [ ] **Step 2: Lancer `npm run test:e2e -- navigation`.** Attendu : échec.
- [ ] **Step 3: Implémenter le menu.** `clip-path` en transition : 480 ms à l'ouverture, 280 ms à la fermeture, 420 ms quand on suit un lien. Les mots montent par transition, décalés de 35 ms à l'ouverture, sans décalage à la fermeture. Suivre un lien laisse la navigation se faire, puis referme le rideau sur la nouvelle page : c'est le passage « menu vers page », sans View Transition.
- [ ] **Step 4: Implémenter `PageTransition`** : un `<ViewTransition default="none" enter={{etude: 'none', default: 'page'}} exit={{etude: 'none', default: 'page'}}>` autour d'un seul `<div>`. Dans `globals.css` : fondu total de 380 ms au plus, `::view-transition { pointer-events: none }`, barre fixe, soulignement `now` qui glisse, 160 ms en mouvement réduit.
- [ ] **Step 5: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 6: Commit** `feat(layout): menu plein écran et passages entre pages`

**Fin du lot 1 :** envoyer la branche, ouvrir l'aperçu Vercel, vérifier les deux langues à 375 et 1440 px, le montrer à Florentin. Attendre son accord.

---

# Lot 2 : Accueil

### Task 6: Contenus typés et contrôlés

**Files:**

- Create: `src/content/{types,projects,career,domains,validate,index}.ts`, `src/content/captures/*.webp`, `scripts/e2e.mjs`
- Modify: `package.json`, `playwright.config.ts`, `.github/workflows/ci.yml`
- Test: `tests/unit/content.test.ts`

**Interfaces:**

- Produces, dans `types.ts` :

```ts
export type Localized<T = string> = Record<Locale, T>;
export type Status = 'published' | 'draft';
export type CategoryId =
  'finance' | 'platforms' | 'software' | 'infrastructure' | 'data' | 'transformation';
export type DomainId = 'strategy' | 'architecture' | 'software' | 'data' | 'infrastructure';
export interface Project {
  slug: string;
  name: string;
  status: Status;
  featured?: number; // rang sur l'accueil
  category: CategoryId;
  tagline: Localized;
  lead: Localized;
  context?: Localized;
  problem?: Localized;
  solution?: Localized;
  role?: Localized;
  contributions?: Localized<string[]>;
  stack: string[];
  cover?: {image: StaticImageData; alt: Localized}; // importée, jamais dans public/
  links: {live?: {url: string; label?: Localized}; source?: string};
}
export interface Job {
  company: string;
  status: Status;
  from: `${number}-${number}`; // '2024-11'
  to?: `${number}-${number}`; // absent : poste en cours
  role: Localized;
  facts: Localized<string[]>;
}
export interface Domain {
  id: DomainId;
  name: Localized;
  line: Localized; // phrase de l'accueil
  problem: Localized;
  action: Localized;
  tools: string[];
  seen: {project?: string; text?: Localized}[];
}
```

- Produces, dans `index.ts` : `getProjects(): Project[]`, `getFeaturedProjects(): Project[]`, `getProject(slug: string): Project | undefined`, `getNextProject(slug: string): Project | undefined`, `getCategories(): CategoryId[]`, `getCareer(): Job[]` (du plus récent au plus ancien), `getDomains(): Domain[]`. Toutes retirent les brouillons selon `draftsVisible(env: NodeJS.ProcessEnv): boolean`.
- Produces, dans `validate.ts` : `contentErrors(projects: Project[]): string[]`.

- [ ] **Step 1: Écrire les tests**

```ts
expect(draftsVisible({NODE_ENV: 'production'})).toBe(false);
expect(draftsVisible({NODE_ENV: 'production', VERCEL_ENV: 'production', SHOW_DRAFTS: '1'})).toBe(
  false,
);
expect(draftsVisible({NODE_ENV: 'production', VERCEL_ENV: 'preview'})).toBe(true);
expect(draftsVisible({NODE_ENV: 'production', SHOW_DRAFTS: '1'})).toBe(true);

expect(contentErrors([{...valid, links: {source: '#'}}])).toEqual([
  'issuesync : lien « source » vide ou « # »',
]);
expect(contentErrors([{...valid, lead: {en: 'x', fr: ' '}}])).toEqual([
  'issuesync : « lead » manque en fr',
]);
expect(contentErrors([{...valid, featured: 1, problem: undefined}])).toEqual([
  'issuesync : mis en avant sans « problem »',
]);
expect(contentErrors([{...valid, status: 'draft', role: undefined}])).toEqual([]);
expect(contentErrors(PROJECTS)).toEqual([]);
```

- [ ] **Step 2: Lancer `npm test -- content`.** Attendu : échec, module introuvable.
- [ ] **Step 3: Implémenter.** Textes repris de `PROJECTS` (`fil.js`), `JOBS` (`pages-about.html`) et `DOMS` (`pages-expertise.html`). Au départ, seul IssueSync est `published` ; tous les postes sont `draft`. `index.ts` lève une erreur au chargement si `contentErrors` n'est pas vide.
- [ ] **Step 4: Captures.** Reprendre celles des maquettes (`docs/design/pages/p-*.webp`), sauf Univ-Check et Sapientia : on y voit des noms et une adresse e-mail. Ces deux projets montrent leur motif de fils jusqu'à la réponse de Florentin.
- [ ] **Step 5: Faire échouer la construction sur une règle cassée.** `prebuild` lance `content.test.ts` et `routing.test.ts`, qui compare déjà les clés des deux langues. Vercel s'arrête donc, même sans les contrôles de GitHub.
- [ ] **Step 6: Tester les deux versions.** `scripts/e2e.mjs` construit et teste d'abord avec `SHOW_DRAFTS=1`, puis sans, avec `--grep @public`. Un filtre passé à la commande ne joue que la première passe. Dans `ci.yml`, l'étape Build disparaît : `test:e2e` construit.
- [ ] **Step 7: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 8: Commit** `feat(content): projets, parcours et domaines contrôlés à la construction`

### Task 7: La géométrie du fil

**Files:**

- Create: `src/fil/{ribbon,palette}.ts`, `src/fil/ribbon-image.tsx`, `src/app/fil/[name]/route.ts`
- Test: `tests/unit/ribbon.test.ts`

**Interfaces:**

- Produces: `ribbonSvg(name: string, options: RibbonOptions): string` et `RibbonOptions = {width: number; height: number; threads?: number; amplitude?: number; frontOnly?: boolean; tone?: 'night' | 'forest'; background?: boolean}` ; `<RibbonImage name tone layer="back" | "front" className />`, une image décorative (`alt=""`) servie par `/fil/<nom>.svg`.

- [ ] **Step 1: Écrire les tests**

```ts
expect(ribbonSvg('IssueSync', opts)).toBe(ribbonSvg('IssueSync', opts)); // même nom, même dessin
expect(ribbonSvg('IssueSync', opts)).not.toBe(ribbonSvg('SmartLoan', opts));
expect(ribbonSvg('IssueSync', {...opts, frontOnly: true}).length).toBeLessThan(
  ribbonSvg('IssueSync', opts).length,
);
expect(ribbonSvg('x', opts)).not.toMatch(/NaN|undefined/);
expect(gzipSync(ribbonSvg('accueil', {width: 1600, height: 900, threads: 66})).length).toBeLessThan(
  26_000,
);
```

- [ ] **Step 2: Lancer `npm test -- ribbon`.** Attendu : échec.
- [ ] **Step 3: Implémenter.** Porter `seed` et `ribbon` de `docs/design/pages/fil.js`. Coordonnées arrondies à l'unité et 60 points par fil au lieu de 90. Les SVG sont des fichiers à part : dans le HTML, ils pèseraient deux fois. La route est statique, limitée aux noms connus (accueil, projets, pages), et répond 404 ailleurs.
- [ ] **Step 4: Relancer, puis comparer à la maquette** (`http://localhost:4173/pages/pages-work.html`). Attendu : même allure.
- [ ] **Step 5: Commit** `feat(fil): ruban calculé et servi en SVG`

### Task 8: Accueil complet et immobile

**Files:**

- Create: `src/components/home/{hero,beyond,domains,work-index,approach,career,talk}.tsx`, un `.module.css` par section, `src/components/home/woven-word.tsx`, `src/lib/js-flag.tsx`, `tests/e2e/home.spec.ts`
- Modify: `src/app/(site)/[locale]/{page,layout}.tsx`, `messages/{en,fr}.json`

**Interfaces:**

- Consumes: `getFeaturedProjects`, `getCareer`, `getDomains`, `RibbonImage`, `Button`, `PageTransition`.
- Produces: la structure que la tâche 9 anime : `[data-scene="track"] > [data-scene="stage"]`, puis `data-scene="hero" | "beyond" | "domains" | "pocket"`, `[data-line]` sur chaque ligne du titre, `[data-row]` sur chaque domaine ; et pour la tâche 10 : `[data-thread="run" | "heading" | "step" | "job" | "mail"]`.
- Produces: `<JsFlag />`, qui pose la classe `js` sur `<html>`. Un script dans `<head>` la pose avant le premier affichage ; le composant la remet après un changement de langue, car React recrée alors `<html>`.

- [ ] **Step 1: Écrire les tests**

```ts
test.describe('sans JavaScript', () => {
  test.use({javaScriptEnabled: false});
  test('tout le texte est lisible, ruban compris', async ({page}) => {
    await page.goto('/en');
    await expect(page.getByRole('heading', {level: 1})).toHaveAccessibleName('I build digital systems that matter.');
    for (const name of DOMAINS_EN) await expect(page.getByRole('link', {name})).toBeVisible();
    await expect(page.locator('img[src^="/fil/accueil"]').first()).toBeVisible();
  });
});
test('mouvement réduit : rien n’est épinglé', …); // position calculée « static », track à sa hauteur naturelle
test('le titre français tient aux six largeurs', …); // bord droit de chaque [data-line] <= innerWidth
test('chaque domaine mène à sa partie', …); // /en/expertise#architecture
test('l’ordre de lecture', …); // h2 : Beyond writing code., Selected work, My approach, Experience since 2021, Have a challenge in mind?
```

- [ ] **Step 2: Lancer `npm run test:e2e -- home`.** Attendu : échec.
- [ ] **Step 3: Implémenter** d'après `pages-accueil.html`, textes compris. Le titre complet est dans `aria-label`, les lignes sont `aria-hidden`. Réglages du titre par langue : tableau du §5 de la conception.
- [ ] **Step 4: Ouverture en CSS seul.** Contours en 400 ms, remplissage de 0,25 à 1,6 s, phrase et boutons de 0,3 à 0,8 s. Elle ne dépend d'aucun script, donc un téléphone lent la joue à temps. Ici les `@keyframes` conviennent : rien ne les interrompt.
- [ ] **Step 5: Ruban fixe.** Il est caché tant que la scène peut encore démarrer, sinon il disparaîtrait au moment où le vrai ruban naît. Il s'affiche sans JavaScript, en mouvement réduit, sans WebGL2 ou après un échec du script.
- [ ] **Step 6: Réserver la hauteur de la scène** dès le premier affichage, pour qu'aucune section ne saute ensuite :

```css
@media (prefers-reduced-motion: no-preference) {
  :global(html.js:not(.scene-off)) .track {
    height: 480svh;
  } /* 1 + 3,8 écrans */
  :global(html.js:not(.scene-off)) .stage {
    position: sticky;
    top: 0;
    height: 100svh;
    overflow: clip;
  }
}
@media (prefers-reduced-motion: no-preference) and (max-width: 819px) {
  :global(html.js:not(.scene-off)) .track {
    height: 380svh;
  } /* 1 + 2,8 écrans */
}
```

- [ ] **Step 7: Lancer `npm run verify`, puis regarder** la page en `en` et `fr` à 375, 1024 et 1440 px à côté de la maquette.
- [ ] **Step 8: Commit** `feat(home): accueil complet, lisible sans script`

### Task 9: La scène d'accueil

**Files:**

- Create: `src/fil/scene/{shaders,renderer,guard,timeline,mount}.ts`, `src/components/home/home-scene.tsx`
- Modify: `package.json` (`gsap@3.15.1`), `src/components/home/hero.tsx`
- Test: `tests/unit/frame-guard.test.ts`, `tests/e2e/home-scene.spec.ts`

**Interfaces:**

- Consumes: les attributs `data-scene`, `data-line` et `data-row` de la tâche 8.
- Produces: `mountHomeScene(track: HTMLElement): () => void`, qui renvoie son nettoyage ; `createFrameGuard(): {frame(now: number): 'full' | 'half' | 'frozen'; pause(): void}`.

- [ ] **Step 1: Écrire les tests du garde-fou**

```ts
const run = (guard, ms, seconds) => {
  /* appelle frame() tous les `ms` pendant `seconds`, renvoie le dernier état */
};
expect(run(createFrameGuard(), 16, 10)).toBe('full');
expect(run(createFrameGuard(), 30, 1.4)).toBe('full'); // une seule mauvaise seconde
expect(run(createFrameGuard(), 30, 3)).toBe('half');
expect(run(createFrameGuard(), 30, 6)).toBe('frozen');
```

- [ ] **Step 2: Écrire les tests de parcours**

```ts
test('aller-retour répété', …); // 20 fois /en -> /en/work -> /en : une seule paire de canvas, aucun « Too many active WebGL contexts » en console, scène active
test('retour du navigateur', …); // défiler au 3e temps, ouvrir /en/work, Retour : même position à 2 px près
test('script bloqué', async ({page}) => {
  await page.route(sceneChunk, (route) => route.abort());
  await page.goto('/en');
  await expect(page.locator('html')).toHaveClass(/scene-off/, {timeout: 5000});
  await expect(page.getByRole('link', {name: /Solution architecture/})).toBeVisible();
});
test('rotation au milieu des domaines', …); // 390x844 -> 844x390 : les cinq domaines visibles, chaque faisceau à 3 px de sa ligne
test('sans WebGL2', …); // getContext neutralisé : deux images SVG, derrière et devant le titre
test('« Explore my work » mène aux projets', …); // #work en haut d’écran
test('changer de langue garde la scène', …); // /en -> FR : html.js présent, canvas présent
test('hors écran, plus rien n’est dessiné', …); // drawElements compté pendant 500 ms au niveau du pied de page : 0 appel
```

- [ ] **Step 3: Lancer les deux.** Attendu : échec.
- [ ] **Step 4: Implémenter** en portant `docs/design/pages/fil-scene.js`, avec quatre écarts :
  - `position: sticky` (tâche 8) remplace l'épinglage de ScrollTrigger, qui déplace des éléments appartenant à React. `scrub` reste à 0,6 sur ordinateur et 0,4 sur mobile.
  - L'ouverture du titre et des boutons est déjà faite en CSS : la scène ne fait naître que le ruban, en 2 s.
  - Le nettoyage annule GSAP, les écouteurs et la boucle, puis libère WebGL par `WEBGL_lose_context`.
  - Un changement de largeur ou d'orientation remesure les lignes des domaines ; la barre d'adresse mobile, non.
- [ ] **Step 5: Charger au bon moment.** `HomeScene` attend `document.fonts.ready`, puis importe `mount` à la demande. Une erreur, ou 4 s sans scène, pose `scene-off` sur `<html>`.
- [ ] **Step 6: Lancer `npm run verify`.** Attendu : tout passe. Mesurer les images par seconde dans le panneau intégré, aux deux formats : Chrome sans fenêtre ne sait pas mesurer le WebGL.
- [ ] **Step 7: Commit** `feat(home): ruban WebGL et récit au défilement`

### Task 10: Le fil de la méthode au contact

**Files:**

- Create: `src/fil/thread.ts`, `src/components/home/run-thread.tsx`, `src/modules/projects/cursor-peek.tsx`
- Test: `tests/unit/thread.test.ts`, `tests/e2e/home.spec.ts`

**Interfaces:**

- Consumes: les attributs `data-thread`.
- Produces: `threadSegments(layout: ThreadLayout): Segment[]` avec `Segment = {d: string; from: number; to: number; tone: 'edge' | 'core'; lead: boolean}` ; `segmentProgress(segment: Segment, tip: number): number` ; `<CursorPeek />`, l'image qui suit le curseur sur l'index.

- [ ] **Step 1: Écrire les tests**

```ts
const s = threadSegments(layout); // cinq étapes, six postes, une adresse
expect(s.every((x) => x.to > x.from)).toBe(true);
expect(segmentProgress({from: 100, to: 200} as Segment, 150)).toBe(0.5);
expect(segmentProgress({from: 100, to: 200} as Segment, 90)).toBe(0);
expect(threadSegments({...layout, jobs: []}).length).toBeGreaterThan(0); // parcours encore vide en production
```

Parcours : la pointe est à 74 % de la fenêtre, à 4 px près, une fois le défilement arrêté ; elle recule quand on remonte ; en mouvement réduit, tous les tronçons sont complets ; après rotation, le fil souligne toujours l'e-mail ; sans poste confirmé, la section Parcours et ses nœuds sont absents (`@public`).

- [ ] **Step 2: Lancer `npm test -- thread`.** Attendu : échec.
- [ ] **Step 3: Implémenter** en portant `drawRun` et `follow` de `pages-accueil.html`. Conserver le découpage en tronçons : 16,8 ms par image au lieu de 21,8. `CursorPeek` n'existe que pour les appareils à souris et n'importe pas GSAP : un lissage de quelques lignes suffit.
- [ ] **Step 4: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 5: Commit** `feat(home): un seul fil, de la méthode au contact`

**Fin du lot 2 :** aperçu, mesures de fluidité, accord de Florentin.

---

# Lot 3 : Projets

### Task 11: Aperçu d'un projet

**Files:**

- Create: `src/modules/projects/{project-preview,use-preview,use-swipe-to-close}.tsx`, `src/modules/projects/swipe.ts`, `src/modules/projects/project-preview.module.css`
- Modify: `src/components/home/work-index.tsx`
- Test: `tests/unit/swipe.test.ts`, `tests/e2e/preview.spec.ts`

**Interfaces:**

- Consumes: `Dialog`, `Project`, `RibbonImage`.
- Produces: `<ProjectPreview projects={Project[]} />`, à poser une fois par page dans un `<Suspense>` ; `<PreviewLink slug={string}>`, un vrai lien vers `/work/<slug>` ; `usePreview(): {slug: string | null; open(slug: string): void; close(): void}` ; `swipeOutcome(input: {distance: number; height: number; velocity: number; restMs: number}): 'close' | 'return'`.

- [ ] **Step 1: Écrire les tests du geste**

```ts
expect(swipeOutcome({distance: 310, height: 1000, velocity: 0, restMs: 0})).toBe('close'); // plus de 30 %
expect(swipeOutcome({distance: 100, height: 1000, velocity: 0.5, restMs: 10})).toBe('close'); // plus de 0,4 px/ms
expect(swipeOutcome({distance: 100, height: 1000, velocity: 0.5, restMs: 95})).toBe('return'); // doigt arrêté
expect(swipeOutcome({distance: 100, height: 1000, velocity: 0.3, restMs: 10})).toBe('return');
```

- [ ] **Step 2: Écrire les tests de parcours**

```ts
test('le clic ouvre, Retour ferme, Suivant rouvre', …); // adresse ?preview=issuesync, focus rendu à la ligne
test('lien partagé', …); // /en/work?preview=issuesync ouvre ; Fermer retire le paramètre sans quitter le site
for (const slug of ['inconnu', '', '<script>']) test(`?preview=${slug} : page normale`, …); // aucun dialogue, aucune erreur
test('Ctrl + clic ouvre un onglet', …); // /en/work/issuesync
test('sans JavaScript, la ligne mène à la page', …);
test('un brouillon dans ?preview= : page normale @public', …); // ?preview=smartloan
test('rubriques vides absentes', …); // aucun dt sans texte, aucun lien sans adresse
test('au doigt : petit geste revient, grand geste ferme', …); // événements tactiles réels
```

- [ ] **Step 3: Lancer les deux.** Attendu : échec.
- [ ] **Step 4: Implémenter.** `open` appelle `history.pushState({preview: true}, '', '?preview=<slug>')`. `close` revient en arrière si l'entrée vient de nous, sinon remplace l'adresse. Panneau en transition : 440 ms et 260 ms, par la droite, par le bas sous 820 px. Le tiroir tout fait de Base UI n'est pas retenu : ses seuils sont figés à 50 % et 0,5 px/ms. Le contenu du panneau tient dans **un** `<div>` entouré de `<ViewTransition name="couverture" share="etude" default="none">`.
- [ ] **Step 5: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 6: Commit** `feat(projects): aperçu avec sa propre adresse`

### Task 12: Page Work

**Files:**

- Create: `src/modules/projects/{project-plates,category-filter}.tsx`, `src/modules/projects/project-plates.module.css`
- Modify: `src/app/(site)/[locale]/work/page.tsx`, `messages/{en,fr}.json`
- Test: `tests/e2e/work.spec.ts`

**Interfaces:**

- Consumes: `getProjects`, `getCategories`, `PreviewLink`, `ProjectPreview`, `ToggleGroup`.
- Produces: `<ProjectPlates projects={Project[]} categories={CategoryId[]} />`.

- [ ] **Step 1: Écrire les tests**

```ts
test('trois filtres, un seul actif', …); // All, Fintech and finance, Platforms, Software engineering ; aria-pressed
test('filtrer garde les bons projets', …); // Software engineering : IssueSync seul
test('clics rapides sur trois filtres', …); // le dernier choisi l’emporte, aucune erreur en console
test('une seule catégorie : aucun filtre @public', …);
```

- [ ] **Step 2: Lancer `npm run test:e2e -- work`.** Attendu : échec.
- [ ] **Step 3: Implémenter** d'après `pages-work.html`. Chaque planche est dans un `<ViewTransition name={'planche-' + slug} default="none" update="planche" enter="planche-entre" exit="planche-sort">` ; le filtre change dans `startTransition`. Durées : 420, 260 et 160 ms. Sans capture publiable, la planche montre le ruban du projet.
- [ ] **Step 4: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 5: Commit** `feat(work): planches et filtres`

### Task 13: Étude de cas et IssueSync

**Files:**

- Create: `src/app/(site)/[locale]/work/[slug]/page.tsx`, `src/modules/case-study/{cover,part,diagram,choices,command,code-extract,next-project,studies}.tsx`, `src/modules/case-study/studies/issuesync.tsx`, `src/modules/case-study/diagram-layout.ts`
- Test: `tests/unit/diagram.test.ts`, `tests/e2e/case-study.spec.ts`

**Interfaces:**

- Consumes: `getProject`, `getNextProject`, `RibbonImage`, `PageTransition`.
- Produces: `STUDIES: Partial<Record<string, (props: {locale: Locale}) => React.ReactNode>>` ; `PARTS = ['introduction', 'context', 'problem', 'objectives', 'role', 'solution', 'architecture', 'decisions', 'implementation', 'tradeoffs', 'results', 'lessons', 'related'] as const` ; `<Part id={(typeof PARTS)[number]}>` ; `<Diagram label nodes links wide tall />`, dont `label` est la description en toutes lettres.

- [ ] **Step 1: Écrire les tests**

```ts
test('les parties suivent l’ordre du brief', …); // les data-part présents forment une sous-suite de PARTS
test('aucune partie vide', …); // chaque section a un titre et du texte ; « results » et « lessons » absentes
test('schéma horizontal dès 1200, vertical en dessous', …);
test('chaque schéma a sa description', …); // role="img", nom accessible de plus de 40 caractères
test('projet sans étude : page courte valable', …); // /en/work/univ-check : couverture, rubriques, projet suivant
test('un brouillon répond 404 @public', …); // /en/work/smartloan
test('l’aperçu devient la couverture', async ({page}) => {
  // Animations relevées pendant le passage
  expect(groups.filter((g) => g.includes('(couverture'))).toEqual(['::view-transition-group(couverture)']);
  expect(duration).toBe(620);
});
```

- [ ] **Step 2: Lancer `npm run test:e2e -- case-study`.** Attendu : échec.
- [ ] **Step 3: Implémenter** d'après `pages-issuesync.html`. Le lien de l'aperçu porte `transitionTypes={['etude']}`. La couverture est dans le même `<ViewTransition name="couverture">` que l'aperçu. Le lien « tous les projets » anime le retour en 200 ms ; le bouton Retour du navigateur change la page d'un coup.
- [ ] **Step 4: Tracés des schémas** à leur première apparition : 380 ms par lien, un départ toutes les 240 ms. Boîtes et noms sont déjà là.
- [ ] **Step 5: Vérifier les faits d'IssueSync** une dernière fois contre son code publié : chaque phrase de l'étude correspond à une ligne. Noter les fichiers lus dans le commit.
- [ ] **Step 6: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 7: Commit** `feat(case-study): modèle d’étude de cas et IssueSync`

**Fin du lot 3 :** aperçu, accord de Florentin. Les autres études s'écrivent avec lui, une par une, sans bloquer la suite.

---

# Lot 4 : Autres pages

### Task 14: About

**Files:**

- Create: `src/modules/about/{name-poster,career-stairs,two-sides,education}.tsx`, `src/modules/about/career-scale.ts`, `src/content/education.ts`
- Modify: `src/app/(site)/[locale]/about/page.tsx`, `src/lib/site.ts`
- Test: `tests/unit/career-scale.test.ts`, `tests/e2e/about.spec.ts`

**Interfaces:**

- Consumes: `getCareer`, `Job`.
- Produces: `careerScale(jobs: Job[], now: Date): {company: string; start: number; end: number | null}[]`, de 0 à 1 ; `getEducation(): {status: Status; period: Localized; title: Localized}[]` ; `SITE.cv?: Record<Locale, string>`.

- [ ] **Step 1: Écrire les tests**

```ts
const scale = careerScale(
  [{from: '2024-11'}, {from: '2022-07', to: '2024-03'}] as Job[],
  new Date('2026-12-12'),
);
expect(scale[1]!.start).toBe(0);
expect(scale[0]!.end).toBeNull(); // poste en cours : sort de l'écran
expect(scale.every((j) => j.start >= 0 && (j.end ?? 1) <= 1)).toBe(true);
```

Parcours : le nom d'affiche tient aux six largeurs ; sous 820 px, la frise est verticale ; en mouvement réduit, elle est complète ; sans CV défini, aucun bouton de téléchargement ; aucun portrait tant que Florentin n'en fournit pas.

- [ ] **Step 2: Lancer `npm test -- career`.** Attendu : échec.
- [ ] **Step 3: Implémenter** d'après `pages-about.html`. Balayage des années en 2,2 s, une fois. L'année de droite suit la date du jour au lieu d'être fixée à 2027.
- [ ] **Step 4: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 5: Commit** `feat(about): parcours en escalier et à l’échelle du temps`

### Task 15: Expertise

**Files:**

- Create: `src/modules/expertise/{domain-section,domain-drawings,jump-nav}.tsx`
- Modify: `src/app/(site)/[locale]/expertise/page.tsx`
- Test: `tests/e2e/expertise.spec.ts`

**Interfaces:**

- Consumes: `getDomains`, `DomainId`, `getProject`.
- Produces: `drawDomain(id: DomainId): string`, le SVG complet du dessin, servi par `/fil/domaine-<id>.svg` (route de la tâche 7).

- [ ] **Step 1: Écrire les tests.** Les ancres `#strategy`, `#architecture`, `#software`, `#data` et `#infrastructure` amènent le titre sous la barre, à l'arrivée directe comme au clic ; un domaine sans exemple n'a pas de ligne « Where » ; un projet brouillon n'est jamais cité (`@public`) ; aucun pourcentage dans la page.
- [ ] **Step 2: Lancer `npm run test:e2e -- expertise`.** Attendu : échec.
- [ ] **Step 3: Implémenter** d'après `pages-expertise.html` : les cinq dessins sont calculés à la construction et se découvrent en 1,1 s par `clip-path`, une fois.
- [ ] **Step 4: Lancer `npm run verify`.** Attendu : tout passe.
- [ ] **Step 5: Commit** `feat(expertise): cinq domaines, cinq gestes du fil`

### Task 16: Contact, avec envoi réel

**Files:**

- Create: `src/modules/contact/{schema,send,rate-limit,actions}.ts`, `src/modules/contact/{contact-form,contact-threads}.tsx`
- Modify: `src/app/(site)/[locale]/contact/page.tsx`, `.env.example`, `messages/{en,fr}.json`
- Test: `tests/unit/{contact-schema,contact-send,rate-limit}.test.ts`, `tests/e2e/contact.spec.ts`

**Interfaces:**

- Consumes: `Field`, `Input`, `Textarea`, `Button`, `Spinner`.
- Produces:

```ts
export type FieldId = 'name' | 'email' | 'subject' | 'message';
export type ErrorCode = 'required' | 'email' | 'too-long';
export type ContactState =
  | {status: 'idle' | 'sent'}
  | {
      status: 'invalid';
      errors: Partial<Record<FieldId, ErrorCode>>;
      values: Record<FieldId, string>;
    }
  | {status: 'failed'; reason: 'unavailable' | 'too-many'; values: Record<FieldId, string>};
export function submitContact(previous: ContactState, data: FormData): Promise<ContactState>;
export function sendMessage(message: Record<FieldId, string>): Promise<{ok: boolean}>;
export function allow(key: string, now: number): boolean; // 5 messages par 10 minutes
export function isContactConfigured(): boolean; // RESEND_API_KEY et CONTACT_TO présentes
```

- [ ] **Step 1: Écrire les tests unitaires** (`fetch` et `headers` simulés, aucun vrai envoi)

```ts
expect((await submitContact(idle, form({email: 'a@b'}))).status).toBe('invalid');
fetchMock.mockResolvedValue(new Response('{"id":"x"}', {status: 200}));
expect(await submitContact(idle, form())).toEqual({status: 'sent'});
expect(body()).toMatchObject({reply_to: 'ada@example.com', to: [process.env.CONTACT_TO]});
fetchMock.mockResolvedValue(new Response('{}', {status: 403}));
expect(await submitContact(idle, form())).toMatchObject({
  status: 'failed',
  values: {message: 'Hello'},
});
fetchMock.mockRejectedValue(new DOMException('', 'TimeoutError'));
expect((await submitContact(idle, form())).status).toBe('failed');
delete process.env.RESEND_API_KEY;
expect((await submitContact(idle, form())).status).toBe('failed');
// Champ piège rempli : réponse « sent », rien n'est envoyé
expect(await submitContact(idle, form({website: 'http://spam'}))).toEqual({status: 'sent'});
expect(fetchMock).not.toHaveBeenCalled();
```

- [ ] **Step 2: Écrire les tests de parcours.** `scripts/e2e.mjs` lance un faux Resend local, désigné par `RESEND_API_URL`, qui compte les appels et peut refuser ou se taire. Erreurs dans la langue de la page et focus sur le premier champ fautif ; double clic, un seul appel ; après un échec, les quatre champs gardent leur texte et le lien e-mail est visible ; sans configuration, ni formulaire ni bouton, seulement le lien e-mail (`@public`) ; sans JavaScript, l'envoi fonctionne.
- [ ] **Step 3: Lancer les deux.** Attendu : échec.
- [ ] **Step 4: Implémenter.** `sendMessage` fait un seul `POST /emails` vers `https://api.resend.com`, ou vers `RESEND_API_URL` dans les tests, avec `AbortSignal.timeout(8000)` : pas de bibliothèque pour un appel. `defaultValue` vient de `state.values`, car React vide le formulaire après une action. Longueurs maximales : 120, 254, 160 et 5000. La limite de fréquence vit dans la mémoire d'un serveur : elle ralentit un robot, elle ne l'arrête pas. Le journal ne contient ni nom, ni adresse, ni message.
- [ ] **Step 5: Dessiner les faisceaux** d'après `pages-contact.html` : 720 ms des champs vers le message de réponse.
- [ ] **Step 6: Vérifier l'envoi réel.** Florentin ouvre le compte Resend et pose lui-même `RESEND_API_KEY`, `CONTACT_TO` et, s'il a un domaine, `CONTACT_FROM` dans Vercel, puis l'aperçu est reconstruit : la page décide à la construction si le formulaire existe. Il envoie un message depuis l'aperçu et confirme l'avoir reçu. Sans cette confirmation, la tâche reste ouverte.
- [ ] **Step 7: Lancer `npm run verify`, puis commit** `feat(contact): envoi réel et réponses honnêtes`

**Fin du lot 4 :** aperçu, accord de Florentin.

---

# Lot 5 : Finition

### Task 17: Référencement et images de partage

**Files:**

- Create: `src/lib/metadata.ts`, `src/app/(site)/[locale]/**/opengraph-image.tsx`, `src/fonts/{archivo-affiche-800,newsreader-affiche-300}.ttf`
- Modify: `src/lib/json-ld.ts`, `src/app/sitemap.ts`, `src/app/favicon.ico`, les `generateMetadata`
- Test: `tests/unit/seo.test.ts`, `tests/e2e/seo.spec.ts`

**Interfaces:**

- Produces: `pageMetadata(input: {locale: Locale; path: string; title: string; description: string}): Metadata` ; `getProjectJsonLd(project: Project, locale: Locale)`.

- [ ] **Step 1: Écrire les tests.** Pour chaque page et langue : titre et description uniques ; `canonical` sans paramètre, même avec `?preview=` ; `hreflang` pour `en`, `fr` et `x-default` (vers `/en`) ; image de partage de 1200 × 630 qui répond 200 ; le sitemap ne contient ni brouillon ni page absente (`@public`), et chaque adresse y répond 200 ; les données structurées ne citent aucun employeur non confirmé (`@public`).
- [ ] **Step 2: Lancer `npm test -- seo`.** Attendu : échec.
- [ ] **Step 3: Implémenter.** Les images montrent le ruban et le titre, jamais un portrait. Le générateur de Next.js n'accepte pas les polices variables : utiliser les fichiers TTF fixes (109 et 118 Ko, vérifiés disponibles), lus côté serveur seulement.
- [ ] **Step 4: Lancer `npm run verify`, puis commit** `feat(seo): métadonnées, données structurées et images de partage`

### Task 18: Poids et vitesse

**Files:**

- Create: `tests/e2e/budget.spec.ts`, `docs/mesures.md`
- Modify: ce que les mesures désignent

- [ ] **Step 1: Écrire les limites**, mesurées compressées sur l'accueil au format téléphone :

```ts
expect(kb.fonts).toBeLessThanOrEqual(180); // aujourd'hui : 208
expect(kb.scriptBeforeScene).toBeLessThanOrEqual(200); // aujourd'hui : 183
expect(kb.scene).toBeLessThanOrEqual(60);
expect(cls).toBeLessThan(0.05);
```

- [ ] **Step 2: Lancer `npm run test:e2e -- budget`.** Corriger ce qui dépasse, sans relever la limite.
- [ ] **Step 3: Mesurer Lighthouse mobile** sur la version de production locale, trois passages par page, et garder la médiane. Cibles : 90, 95, 95, 95. Les aperçus Vercel demandent une connexion que Lighthouse n'a pas : la mesure en ligne se fera le jour de la mise en production, ou avant si Florentin crée un accès pour les tests.
- [ ] **Step 4: Écrire les chiffres réels** dans `docs/mesures.md`, y compris ceux qui ratent la cible. Commit : `perf: limites de poids et mesures`

### Task 19: Derniers contrôles

**Files:**

- Create: `tests/e2e/visual.spec.ts`, `tests/e2e/__images__/`
- Delete: `src/components/layout/pending-page.tsx`
- Modify: `README.md`

- [ ] **Step 1: Images de référence.** Chaque page, en `en` et `fr`, à 375 et 1440 px, mouvement réduit, heure figée : `toHaveScreenshot({maxDiffPixelRatio: 0.01})`. Les produire dans l'image Docker de Playwright, à la version du `package-lock.json` : un rendu Windows ne correspondrait pas à celui de GitHub.
- [ ] **Step 2: Pire cas.** Nom de projet de 40 lettres, adresse e-mail de 60 caractères, texte agrandi à 200 %, largeur de 320 px : rien ne déborde et rien ne se chevauche.
- [ ] **Step 3: Téléphone réel.** Florentin ouvre l'aperçu sur son Android. Ensemble : fluidité de la scène, geste de l'aperçu, menu, rotation, formulaire. Noter le modèle et le constat dans `docs/mesures.md`. Si la scène saccade, baisser le nombre de fils sur mobile avant toute autre correction.
- [ ] **Step 4: Lecteur d'écran.** Parcourir l'accueil, l'aperçu et le formulaire avec NVDA ou TalkBack.
- [ ] **Step 5: Relire les 14 critères du brief** un par un, avec la preuve de chacun.
- [ ] **Step 6: Lancer `npm run verify`, puis commit** `test: images de référence et contrôles finaux`

**Fin du lot 5, puis phase 6 :** rapport technique final, puis une question à Florentin, seule : fusionner et mettre en production ?

---

## Ce que le plan ne couvre pas

- Le **correctif de l'ancien site** (branche locale `hotfix/donnees-publiques`). Tant qu'il n'est pas envoyé, l'ancien site garde en ligne un CV avec des coordonnées personnelles, jusqu'à la mise en production de la refonte.
- L'**historique Git public**, qui garde les anciens CV et les anciennes captures même après leur suppression. Le nettoyer est une opération à part, à décider séparément.
- La section **Insights**, les contenus par Sanity et le thème clair, hors périmètre.
