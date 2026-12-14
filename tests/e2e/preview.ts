import {expect, type Page} from '@playwright/test';
import {html} from './scene';

/** Outils communs aux tests de l'aperçu d'un projet. */

export const row = (page: Page, slug = 'issuesync') =>
  page.locator(`#work a[href$="/work/${slug}"]`);
export const panel = (page: Page, name = 'IssueSync') => page.getByRole('dialog', {name});
/** Quel que soit le projet, menu compris : à zéro, la page n'a rien par-dessus elle. */
export const anyPanel = (page: Page) => page.locator('[role="dialog"]');
export const closeButton = (page: Page) =>
  anyPanel(page).getByRole('button', {name: /^(Close|Fermer)$/});
/** Ce qui défile dans le panneau. */
export const content = (page: Page) => anyPanel(page).locator('[data-preview-content]');
export const veil = (page: Page) => page.locator('[data-slot="dialog-overlay"]');

/** L'heure n'apparaît qu'après le montage : quand elle est là, React a la main. */
export const hydrated = (page: Page) =>
  expect(page.getByRole('banner').getByText(/\d\d:\d\d/)).toBeAttached();

export const scrollTop = (page: Page) => page.evaluate(() => scrollY);

/** Ouvre la page et amène l'index au milieu de l'écran. */
export async function openIndex(page: Page, path = '/en') {
  await page.goto(path);
  await hydrated(page);
  await row(page).evaluate((el) => el.scrollIntoView({block: 'center', behavior: 'instant'}));
}

/** Attend que le panneau et son voile aient fini de bouger. */
export async function settled(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.querySelectorAll('[role="dialog"], [data-slot="dialog-overlay"]')].filter(
            // Posé hors de l'écran, il n'a pas encore d'animation : il n'est pas arrivé non plus.
            (el) => el.hasAttribute('data-starting-style') || el.getAnimations().length > 0,
          ).length,
      ),
    )
    .toBe(0);
}

export async function openPreview(page: Page, slug = 'issuesync') {
  await row(page, slug).click();
  await expect(anyPanel(page)).toBeVisible();
  await settled(page);
}

/** Déplacement du panneau, en px, par rapport à sa place. */
export const offset = (page: Page) =>
  anyPanel(page).evaluate((el) => {
    const {e, f} = new DOMMatrix(getComputedStyle(el).transform);
    return {x: e, y: f};
  });

/** Le mouvement en cours du panneau : sa durée, et d'où il est parti. */
export const movement = (page: Page) =>
  anyPanel(page).evaluate((el) => {
    const animation = el.getAnimations()[0]!;
    const now = animation.currentTime;
    animation.currentTime = 0;
    const {e, f} = new DOMMatrix(getComputedStyle(el).transform);
    animation.currentTime = now;
    return {ms: Number(animation.effect!.getComputedTiming().endTime), from: {x: e, y: f}};
  });

/** Ralentit ou accélère tous les mouvements de la page. */
export async function playbackRate(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  return (rate: number) => cdp.send('Animation.setPlaybackRate', {playbackRate: rate});
}

/** La page telle quelle : rien par-dessus, et elle défile. */
export async function expectFree(page: Page) {
  await expect(anyPanel(page)).toHaveCount(0);
  await expect(html(page)).not.toHaveCSS('overflow-y', 'hidden');
  await expect(page.getByRole('heading', {level: 1})).toHaveCount(1);
}
