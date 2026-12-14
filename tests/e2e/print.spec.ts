import {expect, test} from '@playwright/test';
import {expectOpacity, openHome, scrollStory} from './scene';

test.describe('impression', () => {
  test('l’accueil s’imprime immobile et complet, même au milieu de la scène', async ({page}) => {
    await openHome(page, '/en');
    await scrollStory(page, 100);
    await expectOpacity(page, '[data-scene="hero"]', 0);
    await page.emulateMedia({media: 'print'});

    for (const part of ['hero', 'beyond', 'domains']) {
      const selector = `[data-scene="${part}"]`;
      await expectOpacity(page, selector, 1);
      await expect(page.locator(selector), part).toHaveCSS('position', /static|relative/);
    }
    await expect(page.locator('[data-scene="stage"] canvas').first()).toBeHidden();
    // La scène avait effacé le plein du titre, ligne par ligne.
    for (const piece of ['[data-ink]', '[data-row] h3']) {
      for (const el of await page.locator(piece).all()) {
        await expect(el, piece).toHaveCSS('clip-path', 'none');
      }
    }

    // Aucun temps n'est posé sur un autre.
    const boxes = await page.evaluate(() =>
      ['hero', 'beyond', 'domains'].map((part) => {
        const {top, bottom} = document
          .querySelector(`[data-scene="${part}"]`)!
          .getBoundingClientRect();
        return {top, bottom};
      }),
    );
    expect(boxes[1]!.top).toBeGreaterThanOrEqual(boxes[0]!.bottom - 1);
    expect(boxes[2]!.top).toBeGreaterThanOrEqual(boxes[1]!.bottom - 1);
  });

  test('la barre ne se répète pas sur chaque feuille', async ({page}) => {
    for (const path of ['/en', '/en/about']) {
      await page.goto(path);
      await page.emulateMedia({media: 'print'});
      await expect(page.locator('[data-passage="bar"]'), path).toHaveCSS('position', 'absolute');
      await page.emulateMedia({media: 'screen'});
      await expect(page.locator('[data-passage="bar"]'), path).toHaveCSS('position', 'fixed');
    }
  });
});
