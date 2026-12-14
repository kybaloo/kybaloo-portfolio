import type {Page} from '@playwright/test';

/** Outils communs aux dessins qui se tracent une fois (`DrawOnce`). */

/** Un observateur qui ne répond jamais. À appeler avant `goto`. */
export const muteObservers = (page: Page) =>
  page.addInitScript(() => {
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
  });

/** Avancement de chaque animation d'un dessin, de 0 à 1. Vide : rien ne bouge, tout est tracé. */
export const progressOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) =>
      el
        .getAnimations({subtree: true})
        .map((animation) => Number(animation.effect!.getComputedTiming().progress)),
    );
