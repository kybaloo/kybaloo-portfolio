import {expect, type Page, type Route} from '@playwright/test';

/** Outils communs aux tests de l'accueil. */

export const html = (page: Page) => page.locator('html');
export const track = (page: Page) => page.locator('[data-scene="track"]');
export const stage = (page: Page) => page.locator('[data-scene="stage"]');
export const canvases = (page: Page) => stage(page).locator('canvas');
export const ribbons = (page: Page) => stage(page).locator('img[src^="/fil/accueil"]');

/**
 * Détourne le fichier de la scène, et lui seul. Son nom change à chaque construction :
 * il se reconnaît à la bibliothèque d'animation qu'il contient.
 */
export async function routeSceneFile(page: Page, answer: (route: Route) => unknown) {
  await page.route(/\/_next\/static\/.+\.js/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (body.includes('ScrollTrigger')) await answer(route);
    else await route.fulfill({response, body});
  });
}

/** L'accueil avec sa scène, ou sans elle quand son fichier est refusé. */
export async function openHome(page: Page, path: string, {scene = true} = {}) {
  if (!scene) await routeSceneFile(page, (route) => route.abort());
  await page.goto(path);
  if (scene) await sceneReady(page);
  else await expect(html(page)).toHaveClass(/\bscene-off\b/);
}

/** La scène a dessiné : ses deux canvas sont là, et la page n'est pas immobile. */
export async function sceneReady(page: Page) {
  await expect(canvases(page)).toHaveCount(2);
  await expect(html(page)).not.toHaveClass(/\bscene-off\b/);
}

/** Défile jusqu'à `percent` % du récit, sans attendre que la scène y arrive. */
export async function scrollStory(page: Page, percent: number) {
  await track(page).evaluate((el, share) => {
    const {top, height} = el.getBoundingClientRect();
    scrollTo(0, top + scrollY + (height - innerHeight) * share);
  }, percent / 100);
}

/** Opacité à l'écran, celles des ancêtres comprises. Attend qu'elle soit celle demandée. */
export const expectOpacity = (page: Page, selector: string, opacity: 0 | 1) =>
  expect
    .poll(
      () =>
        page
          .locator(selector)
          .first()
          .evaluate((el) => {
            let shown = 1;
            for (let node: Element | null = el; node; node = node.parentElement) {
              shown *= Number(getComputedStyle(node).opacity);
            }
            return Math.round(shown * 100) / 100;
          }),
      {message: `opacité de ${selector}`},
    )
    .toBe(opacity);

/** Chrome sans carte graphique, comme en CI, relit lui-même le canvas pour l'afficher. */
const SOFTWARE_CHROME = /GL Driver Message .*GPU stall due to ReadPixels/;

/** Erreurs et avertissements de console, et exceptions, relevés pendant tout le test. */
export function watchConsole(page: Page) {
  const messages: string[] = [];
  page.on('console', (message) => {
    if (!['error', 'warning'].includes(message.type())) return;
    if (!SOFTWARE_CHROME.test(message.text())) messages.push(message.text());
  });
  page.on('pageerror', (error) => messages.push(error.message));
  return messages;
}
