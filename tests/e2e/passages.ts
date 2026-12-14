import type {Page} from '@playwright/test';

/** Outils communs aux tests des passages (View Transitions). */

export type Passage = {
  /** Morceaux que le navigateur photographie à part. */
  named: string[];
  end: number;
  /** Ce que chaque morceau fait bouger, quand il part et quand il s'arrête. */
  moves: Record<string, {delay: number; end: number; properties: string[]}>;
  pointerEvents: string;
  /** Couche de la barre parmi ces morceaux. */
  barLayer: string;
  /** Couches de l'aperçu qui devient une couverture : elle, le nom, les fils de devant. */
  coverLayers: string[];
  /** La barre d'avant reste-t-elle sous la nouvelle ? */
  oldBarShown: boolean;
};

/** Relève chaque passage au moment où il démarre. */
export const watchPassages = (page: Page) =>
  page.addInitScript(() => {
    const passages: Passage[] = [];
    Object.assign(window, {passages});
    const start = Document.prototype.startViewTransition;
    Document.prototype.startViewTransition = function (...args) {
      const transition = start.apply(this, args);
      const named = [...document.querySelectorAll<HTMLElement>('body *')]
        .filter((el) => el.checkVisibility())
        .filter((el) => getComputedStyle(el).viewTransitionName !== 'none')
        .map((el) => el.dataset.passage ?? getComputedStyle(el).viewTransitionName);
      // Coupé avant d'avoir démarré, un passage n'a rien montré : il n'est pas relevé.
      void transition.ready.then(
        () => {
          const moves: Passage['moves'] = {};
          for (const {effect} of document.getAnimations()) {
            if (!(effect instanceof KeyframeEffect)) continue;
            const {pseudoElement} = effect;
            const {delay, endTime} = effect.getComputedTiming();
            const end = Number(endTime);
            if (!pseudoElement?.startsWith('::view-transition') || end === 0) continue;
            const frames = effect.getKeyframes();
            const move = (moves[pseudoElement] ??= {delay: 0, end: 0, properties: []});
            move.delay = Math.max(move.delay, delay ?? 0);
            move.end = Math.max(move.end, end);
            move.properties.push(
              ...['opacity', 'transform', 'width', 'height', 'clipPath'].filter(
                (key) => new Set(frames.map((frame) => frame[key])).size > 1,
              ),
            );
          }
          const styleOf = (pseudo: string) => getComputedStyle(document.documentElement, pseudo);
          const oldBar = styleOf('::view-transition-old(bar)');
          passages.push({
            named,
            end: Math.max(0, ...Object.values(moves).map((move) => move.end)),
            moves,
            pointerEvents: styleOf('::view-transition').pointerEvents,
            barLayer: styleOf('::view-transition-group(bar)').zIndex,
            coverLayers: ['couverture', 'nom', 'dessus'].map(
              (name) => styleOf(`::view-transition-group(${name})`).zIndex,
            ),
            oldBarShown: oldBar.display !== 'none' && oldBar.opacity !== '0',
          });
        },
        () => {},
      );
      return transition;
    };
  });

export const passages = (page: Page) =>
  page.evaluate(() => (window as unknown as {passages: Passage[]}).passages);
