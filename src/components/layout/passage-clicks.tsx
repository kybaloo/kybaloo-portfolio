'use client';

import {useEffect} from 'react';

/** Termine le passage en cours. Faux s'il n'y en a pas. */
function finishPassage(): boolean {
  const running = document
    .getAnimations()
    .filter(
      ({effect}) =>
        effect instanceof KeyframeEffect && effect.pseudoElement?.startsWith('::view-transition'),
    );
  running.forEach((animation) => animation.finish());
  return running.length > 0;
}

/** Écart, en px, au-delà duquel un appui n'est plus un clic : un doigt tremble un peu. */
const DRAG = 10;

/**
 * Pendant un passage, le navigateur montre des images de la barre et de la page :
 * un clic les traverse et se perd. Un appui termine donc le passage, et le clic
 * est rendu à l'élément visé.
 */
export function PassageClicks() {
  useEffect(() => {
    let interrupted = false;
    let pressed = {x: 0, y: 0};
    let waiting = 0;
    let firstPath = location.pathname;

    const onPointerDown = (event: PointerEvent) => {
      // Pendant la prise de vue, avant les images, tout clic tombe sur <html>.
      interrupted = finishPassage() || event.target === document.documentElement;
      pressed = {x: event.clientX, y: event.clientY};
    };

    const onClick = (event: MouseEvent) => {
      // Second clic d'un double clic qui a déjà changé de page : il ne visait rien sur celle-ci.
      if (event.detail < 2) firstPath = location.pathname;
      else if (firstPath !== location.pathname) {
        interrupted = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      // Un clic encore à rendre passerait après celui-ci, et l'emporterait sur lui.
      cancelAnimationFrame(waiting);
      // `detail` vaut 0 pour un clic au clavier : il a déjà la bonne cible, mais les
      // images couvriraient le menu qui s'ouvre.
      if (event.detail === 0) {
        finishPassage();
        return;
      }
      if (!interrupted) return;
      interrupted = false;
      const reached = event.target as Element;
      if (reached.closest('a, button')) return;
      // Relâché ailleurs : ce qui est là n'a jamais été visé.
      if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > DRAG) return;

      const giveUpAt = performance.now() + 1000;
      const deliver = () => {
        const passing = finishPassage();
        const aimed = document.elementFromPoint(event.clientX, event.clientY);
        if ((passing || aimed === document.documentElement) && performance.now() < giveUpAt) {
          waiting = requestAnimationFrame(deliver);
        } else if (aimed && aimed !== reached) {
          // C'est l'appui, et non le clic, qui place le curseur dans un champ.
          aimed.closest<HTMLElement>('input, textarea, select')?.focus();
          aimed.dispatchEvent(new MouseEvent('click', event));
        }
      };
      deliver();
    };

    addEventListener('pointerdown', onPointerDown, true);
    addEventListener('click', onClick, true);
    return () => {
      removeEventListener('pointerdown', onPointerDown, true);
      removeEventListener('click', onClick, true);
    };
  }, []);

  return null;
}
