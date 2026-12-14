import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';
import {SITE} from '../../src/lib/site';
import {posterEms} from '../../src/modules/case-study/poster';
import {anyPanel, hydrated} from './preview';

/**
 * Le pire contenu et le pire écran, sur chaque page : rien ne déborde, rien ne se chevauche.
 * Les données sont posées dans la page par le test, jamais dans le contenu du site.
 */
test.use({contextOptions: {reducedMotion: 'reduce'}});

const PATHS = [
  '/',
  '/work',
  '/work/issuesync',
  '/work/univ-check',
  '/about',
  '/expertise',
  '/contact',
] as const;
const LOCALES = ['en', 'fr'] as const;

/** Largeur de l'écran, puis taille du texte en %. */
const SCREENS = [
  [320, 100],
  [320, 200],
  [820, 200],
  [1440, 100],
  [1440, 200],
] as const;

/** Quarante signes chacun, l'un d'un seul tenant, comme un nom de paquet. */
const LONG_NAMES = [
  'InternationalizationSynchronizerPlatform',
  'Plateforme nationale de suivi des stocks',
];
/** Lus dans le texte du fichier : Playwright ne sait pas importer les captures dont il dépend. */
const PROJECT_NAMES = [
  ...readFileSync('src/content/projects.ts', 'utf8').matchAll(/^ {4}name: '([^']+)'/gm),
].map(([, name]) => name!);
/** Soixante signes. */
const LONG_EMAIL = 'florentin.tchangai.architecture.log@cabinet-solutions.africa';

/** Remplace noms de projet et adresse là où la page les écrit, comme le ferait le contenu. */
async function injectWorst(page: Page, name: string) {
  const [user, domain] = SITE.email.split('@') as [string, string];
  const [longUser, longDomain] = LONG_EMAIL.split('@') as [string, string];
  const words: Record<string, string> = {
    [user]: longUser,
    [domain]: longDomain,
    [`@${domain}`]: `@${longDomain}`,
    ...Object.fromEntries([...PROJECT_NAMES, ...LONG_NAMES].map((project) => [project, name])),
  };
  await page.evaluate(
    ({words, ems}) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const long = words[node.data.trim()];
        if (!long) continue;
        node.data = long;
        // À côté d'un nom d'affiche, le serveur écrit sa largeur.
        const {style} = node.parentElement!;
        if (style.getPropertyValue('--ems')) style.setProperty('--ems', ems);
      }
    },
    {words, ems: String(posterEms(name))},
  );
}

/** Ce qui sort de l'écran ou de son cadre, et les lignes de texte qui se touchent. */
const problems = (page: Page, root: string) =>
  page.locator(root).evaluate((top) => {
    type Box = {left: number; right: number; top: number; bottom: number};
    const found = new Set<string>();
    const lines: (Box & {text: string})[] = [];
    const short = (text: string) => text.trim().slice(0, 40);

    /** Ce qui coupe cet élément : la fenêtre, et tout ancêtre sans débordement visible. */
    const frames = (element: Element) => {
      const all: Box[] = [
        {left: 0, right: document.documentElement.clientWidth, top: -Infinity, bottom: Infinity},
      ];
      // Dans un cadre qui défile vers le bas, ce qui est plus bas n'est pas perdu.
      let scrollsDown = false;
      for (let at: Element | null = element; at && at !== document.body; at = at.parentElement) {
        const {overflowX, overflowY} = getComputedStyle(at);
        // Un cadre qui se parcourt au clavier est fait pour défiler de côté.
        if (/auto|scroll/.test(overflowX) && (at as HTMLElement).tabIndex >= 0) return undefined;
        scrollsDown ||= /auto|scroll/.test(overflowY);
        if (overflowX === 'visible') continue;
        const {left, right, top, bottom} = at.getBoundingClientRect();
        all.push({
          left,
          right,
          top: scrollsDown ? -Infinity : top,
          bottom: scrollsDown ? Infinity : bottom,
        });
      }
      return all;
    };
    const check = (label: string, element: Element, box: Box) => {
      const cut = (frames(element) ?? []).some(
        (frame) =>
          box.left < frame.left - 1 ||
          box.right > frame.right + 1 ||
          box.top < frame.top - 1 ||
          box.bottom > frame.bottom + 1,
      );
      if (cut) found.add(`coupé : « ${label} », de ${[box.left, box.right].map(Math.round)}`);
    };
    const skipped = (element: Element) =>
      element.closest('.sr-only, [inert]') !== null ||
      (top === document.body && element.closest('[role="dialog"]') !== null);
    /** Collé au bord d'un cadre qui défile, il passe devant le texte : c'est voulu. */
    const sticks = (element: Element | null): boolean =>
      element !== null &&
      element !== top &&
      (getComputedStyle(element).position === 'sticky' || sticks(element.parentElement));

    const walker = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const parent = node.parentElement!;
      if (!node.data.trim() || skipped(parent)) continue;
      if (!parent.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
      // La hauteur des capitales : la boîte d'une ligne déborde toujours sur ses voisines.
      const half = parseFloat(getComputedStyle(parent).fontSize) * 0.36;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const {left, right, top: above, bottom: below, width} of range.getClientRects()) {
        if (width < 1) continue;
        const middle = (above + below) / 2;
        const line = {left, right, top: middle - half, bottom: middle + half};
        check(short(node.data), parent, line);
        if (frames(parent) && !sticks(parent)) lines.push({text: short(node.data), ...line});
      }
    }
    for (const element of top.querySelectorAll('a, button, input, textarea')) {
      if (skipped(element) || !element.checkVisibility({visibilityProperty: true})) continue;
      const box = element.getBoundingClientRect();
      // Le lien d'évitement attend au-dessus de l'écran.
      if (box.bottom > 0) check(short(element.textContent || element.id), element, box);
    }
    for (const [i, a] of lines.entries()) {
      for (const b of lines.slice(i + 1)) {
        // Les mêmes lettres deux fois : le contour et l'aplat du titre de l'accueil.
        if (a.text === b.text) continue;
        const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (across > 2 && down > 2) found.add(`superposé : « ${a.text} » et « ${b.text} »`);
      }
    }
    return [...found];
  });

/** Passe la page en revue à chaque écran, une fois le texte remis en place. */
async function review(page: Page, root: string) {
  for (const [width, percent] of SCREENS) {
    await page.setViewportSize({width, height: 900});
    await page.evaluate(async (size) => {
      document.documentElement.style.fontSize = `${size}%`;
      scrollTo(0, 0);
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, percent);
    expect.soft(await problems(page, root), `${width} px, texte à ${percent} %`).toEqual([]);
  }
}

for (const path of PATHS) {
  for (const locale of LOCALES) {
    test(`/${locale}${path} tient avec le pire contenu`, async ({page}) => {
      test.slow();
      await page.goto(`/${locale}${path}`);
      await hydrated(page);
      for (const name of LONG_NAMES) {
        await injectWorst(page, name);
        await review(page, 'body');
      }
    });
  }
}

test('l’aperçu tient avec le pire contenu', async ({page}) => {
  test.slow();
  await page.goto('/en/work');
  await hydrated(page);
  await page.locator('main a[data-preview="issuesync"]').click();
  await expect(anyPanel(page)).toBeVisible();
  for (const name of LONG_NAMES) {
    await injectWorst(page, name);
    await review(page, '[role="dialog"]');
  }
});
