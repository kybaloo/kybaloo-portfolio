import AxeBuilder from '@axe-core/playwright';
import {expect, test, type Page} from '@playwright/test';

/** Chemins sans langue. Une nouvelle page ajoute le sien ici. */
const PAGES: string[] = [
  '/',
  '/work',
  '/work/issuesync',
  '/work/univ-check',
  '/about',
  '/expertise',
  '/contact',
];
const LOCALES = ['en', 'fr'];
const WIDTHS = [320, 375, 768, 1024, 1440, 1920];
const AXE_WIDTHS = [375, 1440];

const urlOf = (locale: string, path: string) => `/${locale}${path === '/' ? '' : path}`;

/** L'heure n'apparaît qu'après le montage : quand elle est là, React a la main. */
const hydrated = (page: Page) =>
  expect(page.getByRole('banner').getByText(/\d\d:\d\d/)).toBeAttached();

/**
 * Le `overflow-x: clip` de `body` cache ce qui dépasse dès que `html` a son
 * propre débordement (défilement bloqué derrière un panneau, par exemple) : la
 * mesure vaudrait alors toujours zéro.
 */
const revealOverflow = (page: Page) =>
  page.addStyleTag({content: 'html, body { overflow-x: visible !important; }'});

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/** Liens et boutons visibles, hors d'un paragraphe, de moins de 44 px de haut. */
const smallTargets = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('a[href], button')]
      .filter((el) => !el.closest('p') && el.checkVisibility({visibilityProperty: true}))
      .map((el) => ({el, height: el.getBoundingClientRect().height}))
      .filter(({height}) => height < 44)
      .map(({el, height}) => `${el.textContent?.trim()} : ${height} px`),
  );

/** Violations d'axe, réduites à la règle et aux éléments en cause. */
const axeViolations = async (page: Page) =>
  (await new AxeBuilder({page}).analyze()).violations.map(
    ({id, nodes}) => `${id} : ${nodes.map(({target}) => target.join(' ')).join(', ')}`,
  );

for (const path of PAGES) {
  for (const locale of LOCALES) {
    test(`${urlOf(locale, path)} respecte les contrôles communs`, async ({page}) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));

      const response = await page.goto(urlOf(locale, path));
      // La page 404 a la barre, un seul `h1` et passe axe : un chemin mal écrit
      // dans PAGES doit échouer ici, pas sur un détail.
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await hydrated(page);
      await revealOverflow(page);
      expect.soft(await page.locator('h1').count()).toBe(1);

      // Un seul chargement, puis la fenêtre change de largeur.
      for (const width of WIDTHS) {
        await page.setViewportSize({width, height: 900});
        expect.soft(await overflow(page), `débordement à ${width} px`).toBeLessThanOrEqual(0);
        if (width === 375) expect.soft(await smallTargets(page)).toEqual([]);
        if (AXE_WIDTHS.includes(width)) {
          expect.soft(await axeViolations(page), `axe à ${width} px`).toEqual([]);
        }
      }
      expect(errors).toEqual([]);
    });
  }
}

// La page passe ces contrôles menu fermé ; le panneau n'existe qu'une fois ouvert.
for (const locale of LOCALES) {
  test(`le menu ouvert passe axe (${locale})`, async ({page}) => {
    await page.goto(urlOf(locale, '/work'));
    await hydrated(page);
    await page.getByRole('banner').getByRole('button', {name: 'Menu'}).click();
    const menu = page.getByRole('dialog', {name: 'Menu'});
    await menu.evaluate((el) =>
      Promise.all(el.getAnimations({subtree: true}).map((animation) => animation.finished)),
    );
    for (const width of AXE_WIDTHS) {
      await page.setViewportSize({width, height: 900});
      expect.soft(await axeViolations(page), `axe à ${width} px`).toEqual([]);
    }
  });
}

test('le contrôle de débordement voit ce que « clip » cache', async ({page}) => {
  await page.goto('/en');
  await hydrated(page);
  await page.addStyleTag({
    content:
      'html { overflow-y: scroll; } main::after { content: ""; display: block; width: 3000px; height: 1px; }',
  });
  expect(await overflow(page)).toBe(0);
  await revealOverflow(page);
  expect(await overflow(page)).toBeGreaterThan(0);
});
