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

/**
 * Pendant un passage, le navigateur montre des images de la barre et de la page :
 * un clic les traverse et se perd. Un appui termine donc le passage, et le clic
 * est rendu à l'élément visé.
 */
export function PassageClicks() {
  useEffect(() => {
    let interrupted = false;

    const onPointerDown = (event: PointerEvent) => {
      // Pendant la prise de vue, avant les images, tout clic tombe sur <html>.
      interrupted = finishPassage() || event.target === document.documentElement;
    };

    const onClick = (event: MouseEvent) => {
      // `detail` vaut 0 pour un clic au clavier, qui a déjà la bonne cible.
      if (!interrupted || event.detail === 0) return;
      interrupted = false;
      const reached = event.target as Element;
      if (reached.closest('a, button')) return;

      const giveUpAt = performance.now() + 1000;
      const deliver = () => {
        const passing = finishPassage();
        const aimed = document.elementFromPoint(event.clientX, event.clientY);
        if ((passing || aimed === document.documentElement) && performance.now() < giveUpAt) {
          requestAnimationFrame(deliver);
        } else if (aimed && aimed !== reached) {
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
