'use client';

import {useLayoutEffect, type RefObject} from 'react';
import {leaveDuration, swipeOutcome} from './swipe';

/** Même seuil que la feuille de style : le panneau vient alors du bas. */
const FROM_BELOW = '(max-width: 819px)';
/** En deçà, en px, un doigt posé tremble : il ne demande encore rien. */
const TREMBLE = 4;
/** Début du geste que Chrome garde pour lui, en px : le panneau part après, sans saut. */
const HIDDEN = 16;

interface Parts {
  veil: RefObject<HTMLElement | null>;
  /** Ce que le doigt tire : l'image et la poignée. */
  handle: RefObject<HTMLElement | null>;
  /** Ce qui défile, posé directement dans le panneau. */
  content: RefObject<HTMLElement | null>;
}

interface Drag {
  finger: number;
  x: number;
  y: number;
  /** Décalage du panneau quand le doigt s'est posé : il peut être attrapé en pleine ouverture. */
  from: number;
  /** Le panneau est sous le doigt : geste de tirage, ou ouverture arrêtée. */
  pulling: boolean;
  /** Le doigt a fait plus que trembler. */
  moved: boolean;
  offset: number;
  height: number;
  velocity: number;
  lastY: number;
  lastTime: number;
}

/** Sur téléphone, tirer l'image vers le bas ferme le panneau. Porté de `fil.js`. */
export function useSwipeToClose({veil, handle, content}: Parts, open: boolean, close: () => void) {
  // Avant l'affichage : rouvert en pleine fermeture, il repart d'où il est, sans garder le geste.
  useLayoutEffect(() => {
    if (!open) return;
    return listen({veil: veil.current!, handle: handle.current!, content: content.current!}, close);
  }, [veil, handle, content, open, close]);
}

function listen(
  {veil, handle, content}: Record<keyof Parts, HTMLElement>,
  close: () => void,
): () => void {
  // Par le contenu : la référence du panneau, son parent, n'est posée qu'après la sienne.
  const panel = content.parentElement!;
  const fromBelow = matchMedia(FROM_BELOW);
  const stop = new AbortController();
  let drag: Drag | null = null;

  const mark = (state?: 'dragging' | 'returning') => {
    for (const el of [panel, veil]) {
      el.toggleAttribute('data-dragging', state === 'dragging');
      el.toggleAttribute('data-returning', state === 'returning');
    }
  };

  const place = (offset: number, height: number) => {
    panel.style.transform = `translateY(${offset}px)`;
    veil.style.opacity = String(Math.min(1, 1 - offset / height));
  };

  /** Rend la main à la feuille de style : le panneau rejoint sa place depuis là où il est. */
  const release = (state?: 'returning') => {
    drag = null;
    mark(state);
    panel.style.transform = '';
    veil.style.opacity = '';
  };

  const abandon = () => {
    if (drag?.pulling) release('returning');
    drag = null;
  };

  const start = (event: TouchEvent) => {
    if (event.touches.length > 1) return abandon(); // un second doigt : ce n'est plus ce geste
    // Page agrandie au pincement : ce doigt la déplace. La marge couvre les arrondis.
    const zoomed = (visualViewport?.scale ?? 1) > 1.01;
    if (!fromBelow.matches || content.scrollTop > 0 || zoomed) return;
    const touch = event.changedTouches[0]!;
    const from = new DOMMatrix(getComputedStyle(panel).transform).f;
    drag = {
      finger: touch.identifier,
      x: touch.clientX,
      y: touch.clientY,
      from,
      pulling: from > 0,
      moved: false,
      offset: from,
      height: panel.offsetHeight,
      velocity: 0,
      lastY: touch.clientY,
      lastTime: event.timeStamp,
    };
    // Encore en mouvement : il s'arrête sous le doigt.
    if (!drag.pulling) return;
    mark('dragging');
    place(from, drag.height);
  };

  const move = (event: TouchEvent) => {
    if (event.touches.length > 1) return abandon(); // le second s'est posé hors de l'image
    const touch = [...event.changedTouches].find(({identifier}) => identifier === drag?.finger);
    if (!drag || !touch) return;
    const {clientX, clientY} = touch;
    if (!drag.moved) {
      const [right, down] = [clientX - drag.x, clientY - drag.y];
      if (Math.hypot(right, down) < TREMBLE) return;
      // Vers le haut ou de côté : le contenu défile, et ce doigt ne tire plus rien.
      const scrolls = down <= Math.abs(right) || !event.cancelable;
      if (!drag.pulling && scrolls) return void (drag = null);
      drag.pulling = drag.moved = true;
      drag.y += Math.max(-HIDDEN, Math.min(HIDDEN, down));
      mark('dragging');
    }
    event.preventDefault();
    const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
    drag.velocity = 0.7 * drag.velocity + (0.3 * (clientY - drag.lastY)) / elapsed;
    drag.lastY = clientY;
    drag.lastTime = event.timeStamp;
    const offset = drag.from + clientY - drag.y;
    drag.offset = offset < 0 ? offset / 8 : offset; // plus haut que sa place, il résiste
    place(drag.offset, drag.height);
  };

  const end = (event: TouchEvent) => {
    if (!drag || [...event.touches].some(({identifier}) => identifier === drag?.finger)) return;
    const {pulling, offset: distance, height, velocity, lastTime, lastY, y} = drag;
    if (!pulling) return void (drag = null);
    const restMs = event.timeStamp - lastTime;
    // Attrapé puis lâché au même endroit, il finit de s'ouvrir.
    const still = Math.abs(lastY - y) < TREMBLE;
    if (still || swipeOutcome({distance, height, velocity, restMs}) === 'return') {
      return release('returning');
    }
    drag = null;
    // Il reste sous le doigt jusqu'à ce que l'adresse ait changé, puis sort de là.
    panel.style.setProperty('--leave', `${leaveDuration({distance, height, velocity})}ms`);
    close();
  };

  release();
  panel.style.removeProperty('--leave');
  const {signal} = stop;
  handle.addEventListener('touchstart', start, {passive: true, signal});
  handle.addEventListener('touchmove', move, {passive: false, signal});
  handle.addEventListener('touchend', end, {signal});
  // Appel entrant, geste du système : le doigt n'a rien décidé.
  handle.addEventListener('touchcancel', abandon, {signal});
  return () => stop.abort();
}
