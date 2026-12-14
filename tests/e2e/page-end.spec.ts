import {expect, test, type Page} from '@playwright/test';
import {SITE} from '../../src/lib/site';

/** Pages qui finissent par l'invitation à écrire. */
const PAGES = ['work', 'about', 'expertise'];

const end = (page: Page) => page.locator('main section').last();

for (const name of PAGES) {
  for (const [locale, title, text, send] of [
    [
      'en',
      'Have a challenge in mind?',
      'Let’s turn your ideas into working solutions.',
      'Send a message',
    ],
    [
      'fr',
      'Vous avez un défi en tête ?',
      'Transformons vos idées en solutions qui fonctionnent.',
      'Envoyer un message',
    ],
  ] as const) {
    test(`/${locale}/${name} finit par l’invitation à écrire`, async ({page}) => {
      await page.setViewportSize({width: 1440, height: 900});
      await page.goto(`/${locale}/${name}`);
      await end(page).scrollIntoViewIfNeeded();

      const heading = end(page).getByRole('heading', {level: 2});
      await expect(heading).toHaveText(title);
      await expect(end(page).getByText(text)).toBeVisible();
      await expect(end(page).getByRole('link', {name: send})).toHaveAttribute(
        'href',
        `/${locale}/contact`,
      );
      await expect(end(page).getByRole('link', {name: SITE.email})).toHaveAttribute(
        'href',
        `mailto:${SITE.email}`,
      );
      await expect(end(page).getByRole('link')).toHaveCount(2);

      // Les derniers mots ouvrent leur propre ligne, comme sur la maquette.
      const accent = (await heading.locator('em').boundingBox())!;
      const first = (await heading.boundingBox())!;
      expect(accent.y - first.y).toBeGreaterThan(80);
      expect(accent.x - first.x).toBeLessThan(250);

      // Le ruban de cette page, décoratif, derrière le texte.
      const ribbon = end(page).locator('img');
      await expect(ribbon).toHaveAttribute('src', `/fil/fin-${name}-foret.svg`);
      await expect(ribbon).toHaveAttribute('alt', '');
      await expect
        .poll(() => ribbon.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
        .toBeGreaterThan(0);
      const over = await end(page)
        .getByRole('link')
        .evaluateAll((links) =>
          links.filter((el) => {
            const {x, y, width, height} = el.getBoundingClientRect();
            return !el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
          }),
        );
      expect(over).toEqual([]);
    });
  }

  for (const width of [320, 820, 1440, 1920]) {
    test(`/en/${name}, ${width} px : d’un bord à l’autre, jusqu’au pied de page`, async ({
      page,
    }) => {
      await page.setViewportSize({width, height: 900});
      await page.goto(`/en/${name}`);
      const section = (await end(page).boundingBox())!;
      const footer = (await page.getByRole('contentinfo').boundingBox())!;
      expect(section.x).toBe(0);
      expect(section.width).toBe(width);
      expect(section.y + section.height).toBeCloseTo(footer.y, 0);
      await expect(end(page)).toHaveCSS('background-color', 'rgb(31, 81, 64)');
    });
  }
}
