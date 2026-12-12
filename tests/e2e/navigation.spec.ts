import {expect, test, type Page} from '@playwright/test';

const bar = (page: Page) => page.getByRole('banner');
const menuButton = (page: Page) => bar(page).getByRole('button', {name: 'Menu'});
const barLinks = (page: Page) => bar(page).getByRole('navigation').getByRole('link');

/** Les pages sont encore courtes : on les allonge pour pouvoir défiler. */
async function scrollTo(page: Page, y: number) {
  await page.addStyleTag({content: 'main { min-height: 300vh; }'});
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
}

test.describe('barre', () => {
  test('1199 px : les liens laissent la place au bouton Menu', async ({page}) => {
    await page.setViewportSize({width: 1199, height: 900});
    await page.goto('/en/work');
    await expect(barLinks(page)).toHaveCount(0);
    await expect(menuButton(page)).toBeVisible();
    await expect(bar(page).getByText(/Lomé/)).toBeHidden();
    await expect(bar(page).getByRole('link', {name: 'Français'})).toBeVisible();
  });

  for (const [locale, labels] of [
    ['en', ['Home', 'Work', 'About', 'Expertise', 'Contact']],
    ['fr', ['Accueil', 'Projets', 'À propos', 'Expertise', 'Contact']],
  ] as const) {
    test(`1200 px : les cinq liens sont visibles (${locale})`, async ({page}) => {
      await page.setViewportSize({width: 1200, height: 900});
      await page.goto(`/${locale}/work`);
      await expect(barLinks(page)).toHaveText(labels);
      await expect(menuButton(page)).toBeVisible();
    });
  }

  test('sous 360 px, la langue quitte la barre et reste au pied de page', async ({page}) => {
    const inBar = bar(page).getByRole('link', {name: 'Français'});
    await page.setViewportSize({width: 360, height: 800});
    await page.goto('/en/work');
    await expect(inBar).toBeVisible();

    await page.setViewportSize({width: 359, height: 800});
    await expect(inBar).toBeHidden();
    await expect(page.getByRole('contentinfo').getByRole('link', {name: 'Français'})).toBeVisible();
  });

  // Une barre fixe n'élargit pas la page : le contrôle de débordement commun
  // ne la voit pas.
  for (const locale of ['en', 'fr']) {
    test(`rien ne se touche ni ne sort de l’écran (${locale})`, async ({page}) => {
      await page.goto(`/${locale}/work`);
      await expect(bar(page).getByText(/\d\d:\d\d/)).toBeAttached();
      for (const width of [320, 359, 360, 375, 819, 820, 1024, 1199, 1200, 1440, 1920]) {
        await page.setViewportSize({width, height: 900});
        const edges = await bar(page).evaluate((header) =>
          [...header.children]
            .filter((child) => child.checkVisibility())
            .map((child) => child.getBoundingClientRect())
            .flatMap(({left, right}) => [left, right]),
        );
        expect(edges.length, `${width} px`).toBeGreaterThanOrEqual(4);
        expect([0, ...edges, width], `${width} px`).toEqual(
          [0, ...edges, width].sort((a, b) => a - b),
        );
      }
    });
  }

  test('après 60 px, il ne reste que le nom et Menu', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/en/work');
    await expect(barLinks(page)).toHaveCount(5);

    await scrollTo(page, 60);
    await expect(barLinks(page)).toHaveCount(0);
    await expect(bar(page).getByText(/Lomé/)).toBeHidden();
    await expect(bar(page).getByRole('link')).toHaveText(['Florentin Tchangai']);
    await expect(menuButton(page)).toBeVisible();

    await scrollTo(page, 0);
    await expect(barLinks(page)).toHaveCount(5);
  });

  test('sur l’accueil, il faut un quart d’écran', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 800});
    await page.goto('/en');
    await scrollTo(page, 210);
    await expect(barLinks(page)).toHaveCount(0);

    await scrollTo(page, 190);
    await expect(barLinks(page)).toHaveCount(5);
  });

  test('la page courante porte aria-current, et elle seule', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/fr/about');
    const current = bar(page).locator('[aria-current="page"]');
    await expect(current).toHaveText(['À propos']);

    await bar(page).getByRole('link', {name: 'Projets'}).click();
    await expect(page).toHaveURL(/\/fr\/work$/);
    await expect(current).toHaveText(['Projets']);

    await bar(page).getByRole('link', {name: 'Florentin Tchangai'}).click();
    await expect(page).toHaveURL(/\/fr$/);
    await expect(current).toHaveText(['Accueil']);
  });
});

test.describe('heure de Lomé', () => {
  test.use({timezoneId: 'Asia/Tokyo', viewport: {width: 1440, height: 900}});

  test('celle de Lomé, où que soit le visiteur, et elle avance', async ({page}) => {
    await page.clock.install({time: new Date('2026-12-12T14:31:30Z')});
    await page.goto('/en');
    await expect(bar(page).getByText('Lomé 14:31')).toBeVisible();
    await page.clock.runFor(60_000);
    await expect(bar(page).getByText('Lomé 14:32')).toBeVisible();
  });

  test('absente du HTML, sa place est réservée', async ({page, request}) => {
    expect(await (await request.get('/en')).text()).not.toMatch(/Lomé (<[^>]+>)*\d\d:\d\d/);

    const clockWidth = () =>
      bar(page)
        .getByText('Lomé')
        .evaluate((el) => el.getBoundingClientRect().width);
    await page.goto('/en');
    await expect(bar(page).getByText(/Lomé \d\d:\d\d/)).toBeVisible();
    const withTime = await clockWidth();
    await bar(page)
      .getByText(/\d\d:\d\d/)
      .evaluate((el) => (el.textContent = ''));
    expect(await clockWidth()).toBeCloseTo(withTime, 0);
  });
});

test.describe('pied de page', () => {
  const footer = (page: Page) => page.getByRole('contentinfo');

  test('navigation, liens extérieurs et droits', async ({page}) => {
    await page.goto('/fr/work');
    await expect(
      footer(page).getByRole('navigation', {name: 'Pied de page'}).getByRole('link'),
    ).toHaveText(['Accueil', 'Projets', 'À propos', 'Expertise', 'Contact']);
    await expect(footer(page).locator('[aria-current="page"]')).toHaveText(['Projets']);

    const elsewhere = footer(page).getByRole('navigation', {name: 'Ailleurs'}).getByRole('link');
    // Pas de lien vers un CV tant que `SITE.cv` n'est pas défini.
    await expect(elsewhere).toHaveText(['Email', 'LinkedIn', 'GitHub']);
    await expect(elsewhere.nth(0)).toHaveAttribute('href', /^mailto:\S+@\S+$/);
    await expect(footer(page)).toContainText('Ingénieur logiciel et architecte de solutions');
    await expect(footer(page)).toContainText(/© \d{4} Florentin Tchangai/);
  });

  test('« Retour en haut » ramène au début, au clavier aussi', async ({page}) => {
    await page.goto('/fr/work');
    await scrollTo(page, 500);
    await footer(page).getByRole('link', {name: 'Retour en haut'}).press('Enter');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', {name: 'Aller au contenu'})).toBeFocused();
  });
});
