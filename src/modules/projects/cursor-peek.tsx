'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import styles from './cursor-peek.module.css';

/** Au doigt, et sous 820 px, l'image est déjà dans la ligne. */
const MOUSE = '(hover: hover) and (pointer: fine) and (min-width: 820px)';
/** Lissage de la poursuite, en ms : le `power3` d'une demi-seconde de la maquette. */
const SMOOTHING = 110;
const HIDE = 'cursor-peek:hide';

/**
 * Efface l'image. À appeler quand quelque chose s'ouvre par-dessus la page ; elle revient
 * d'elle-même au mouvement suivant sur l'index.
 */
export const hideCursorPeek = () => dispatchEvent(new Event(HIDE));

/** Montre l'image de la ligne survolée. `mount` met le cadre et ses images dans la page. */
function followCursor(area: HTMLElement, mount: () => HTMLElement): () => void {
  const mouse = matchMedia(MOUSE);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const stop = new AbortController();
  let peek: HTMLElement | undefined;
  let current: Element | null = null;
  let layer = 0;
  let frame = 0;
  let last = 0;
  let [x, y] = [0, 0];
  let goal = {x: 0, y: 0};

  const place = () => {
    peek!.style.transform = `translate(${x}px, ${y}px)`;
  };

  const glide = (now: number) => {
    const share = 1 - Math.exp(-(last ? Math.min(50, now - last) : 16) / SMOOTHING);
    x += (goal.x - x) * share;
    y += (goal.y - y) * share;
    const there = Math.hypot(goal.x - x, goal.y - y) < 0.5;
    if (there) ({x, y} = goal);
    place();
    last = there ? 0 : now;
    frame = there ? 0 : requestAnimationFrame(glide);
  };

  const hide = () => {
    current = null;
    delete peek?.dataset.open;
  };

  const show = (row: Element): HTMLElement => {
    peek ??= mount();
    const shots = [...peek.children] as HTMLElement[];
    const shot = shots[[...row.parentElement!.children].indexOf(row)]!;
    // Effacée, elle repart de rien : l'image d'avant ne réapparaît pas dessous.
    const faded = getComputedStyle(peek).opacity === '0';
    for (const other of shots) {
      delete other.dataset.top;
      if (faded) other.style.visibility = '';
    }
    shot.dataset.top = '';
    shot.style.visibility = 'visible';
    shot.style.zIndex = String(++layer);
    current = row;
    return peek;
  };

  const move = ({target, pointerType, clientX, clientY}: PointerEvent) => {
    const row = (target as Element).closest('li');
    if (!row || pointerType === 'touch' || !mouse.matches) return hide();
    const changed = row !== current;
    // En mouvement réduit, elle se pose près du curseur, une fois par ligne.
    if (still.matches && !changed) return;
    const box = changed || !peek ? show(row) : peek;

    const {offsetWidth: width, offsetHeight: height} = box;
    goal = {
      x: Math.min(clientX + 36, innerWidth - width - 20),
      y: Math.max(20, Math.min(clientY - height / 2, innerHeight - height - 20)),
    };
    const opening = box.dataset.open === undefined;
    if (opening || still.matches) {
      ({x, y} = goal);
      place();
    }
    box.dataset.open = '';
    if (!frame) frame = requestAnimationFrame(glide);
  };

  // `pointerover` : la page qui défile sous une souris immobile change aussi de ligne.
  area.addEventListener('pointerover', move, {signal: stop.signal});
  area.addEventListener('pointermove', move, {signal: stop.signal});
  area.addEventListener('pointerleave', hide, {signal: stop.signal});
  addEventListener(HIDE, hide, {signal: stop.signal});
  return () => {
    stop.abort();
    cancelAnimationFrame(frame);
  };
}

/**
 * L'image du projet survolé, qui suit le curseur. Décorative : la ligne dit déjà tout.
 * Entoure la liste. `shots` : une image par `<li>`, dans le même ordre. Rien n'est dans la page,
 * ni téléchargé, avant la première ligne survolée à la souris.
 */
export function CursorPeek({shots, children}: {shots: ReactNode; children: ReactNode}) {
  const area = useRef<HTMLDivElement>(null);
  const peek = useRef<HTMLDivElement>(null);
  const [wanted, setWanted] = useState(false);
  useEffect(
    () =>
      followCursor(area.current!, () => {
        flushSync(() => setWanted(true));
        return peek.current!;
      }),
    [],
  );

  return (
    <div ref={area}>
      {children}
      {wanted && (
        <div ref={peek} data-peek aria-hidden className={styles.peek}>
          {shots}
        </div>
      )}
    </div>
  );
}
