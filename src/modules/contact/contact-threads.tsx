'use client';

import {clsx} from 'cn/lite';
import {useEffect, useRef} from 'react';
import styles from './contact.module.css';

/** Voyage des faisceaux, des champs vers la réponse. */
const TRAVEL = 720;
const FADE = 160;
/** Un faisceau par champ. */
const BUNDLES = 4;
const STRANDS = 8;
/** Pas du tracé d'un fil dans le nœud. */
const STEPS = 300;

type Point = [x: number, y: number];

/** Tout est en pixels, depuis le coin de la section. */
interface Layout {
  width: number;
  height: number;
  /** Les deux colonnes se suivent : sur téléphone, et partout avec un texte très agrandi. */
  stacked: boolean;
  /** La place laissée au nœud, sous le texte. */
  room: {left: number; right: number; top: number; height: number};
  /** Ce que les faisceaux rejoignent : les champs, la réponse, ou l'adresse sans formulaire. */
  target: 'fields' | 'note' | 'mail';
  ends: Point[];
}

/** `ease-in-out` de la conception, calculée : `d` ne s'anime pas en CSS. */
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2);

const ink = (value: number) => Math.round(value * 10) / 10;

function measure(section: HTMLElement): Layout {
  const {left, top, width, height} = section.getBoundingClientRect();
  const room = section.querySelector('[data-thread="room"]')!.getBoundingClientRect();
  const note = section.querySelector('[data-thread="note"]');
  const mail = section.querySelector('[data-thread="mail"]');
  const single = note ?? mail;
  const [text, answer] = [...section.querySelectorAll('[data-thread="column"]')].map((column) =>
    column.getBoundingClientRect(),
  );
  const lines = single ? [single] : [...section.querySelectorAll('[data-slot="control-threads"]')];
  return {
    width,
    height,
    stacked: answer!.left < text!.right,
    room: {
      left: room.left - left,
      right: room.right - left,
      top: room.top - top,
      height: room.height,
    },
    target: note ? 'note' : mail ? 'mail' : 'fields',
    ends: Array.from({length: BUNDLES}, (_, bundle) => {
      const line = lines[bundle % lines.length]!.getBoundingClientRect();
      // Le haut de la réponse est un trait ; les champs et l'adresse ont le leur en bas.
      return [line.left - left, (note ? line.top + 1 : line.bottom - 1) - top];
    }),
  };
}

/** Porté de `draw` (docs/design/pages/pages-contact.html) : le fil entre, s'emmêle et se range. */
function knot({width, height, stacked, room}: Layout, bundle: number, strand: number) {
  const side = strand / 3.5 - 1;
  const phase = bundle * 1.6;
  const radius = room.height * (stacked ? 0.34 : 0.4);
  const middle = room.top + room.height * 0.56;
  const start = room.left + (stacked ? width * 0.5 : radius * 0.95);
  const end = stacked ? 60 : room.right - 10;

  const at = (u: number): Point => {
    const loose = (1 - u) ** 1.25;
    const t = u * 21;
    return [
      start +
        (end - start) * u +
        loose * radius * (1.05 * Math.sin(t + phase + side * 0.14) + side * 0.1),
      middle +
        loose * radius * (0.92 * Math.cos(t * 0.83 + phase * 1.7 + side * 0.12) + side * 0.09) +
        ((bundle - 1.5) * 10 + side * 3) * (1 - loose),
    ];
  };

  const [x, y] = at(0);
  // L'entrée : par la gauche sur ordinateur, par la droite en une colonne, jamais à travers le texte.
  const entry = stacked
    ? [
        [width + 10, middle - radius * 0.5 + bundle * 12 + side * 4],
        [width * 0.86, middle - radius * 0.6 + bundle * 12],
        [x + 50, y - 14 + side * 5],
      ]
    : [
        [-10, height - 30 - bundle * 16 + side * 6],
        [x * 0.35, height - 40 - bundle * 16],
        [x - 70, y + 60 + side * 8],
      ];
  const [from, ...curve] = entry.map(([px, py]) => `${ink(px!)} ${ink(py!)}`);
  const points = Array.from({length: STEPS + 1}, (_, step) =>
    at(step / STEPS)
      .map(ink)
      .join(' '),
  );
  return {d: `M${from}C${curve.join(' ')} ${points.join('L')}`, exit: at(1)};
}

/** De la sortie du nœud à la ligne d'un champ, par la marge en une colonne. */
function tail(stacked: boolean, bundle: number, [x, y]: Point, [endX, endY]: Point) {
  if (stacked) {
    const margin = 5 + bundle * 3.2;
    return (
      `M${ink(x)} ${ink(y)}C${margin} ${ink(y)} ${margin} ${ink(y)} ${margin} ${ink(y + 46)}` +
      `L${margin} ${ink(endY - 16)}C${margin} ${ink(endY)} ${ink(endX)} ${ink(endY)} ${ink(endX + 8)} ${ink(endY)}`
    );
  }
  const half = (x + endX) / 2;
  return `M${ink(x)} ${ink(y)}C${ink(half)} ${ink(y)} ${ink(half - 10)} ${ink(endY)} ${ink(endX)} ${ink(endY)}`;
}

/** Garde les faisceaux accrochés à ce qu'ils rejoignent. Renvoie de quoi tout arrêter. */
function follow(svg: SVGSVGElement): () => void {
  const section = svg.parentElement!;
  const [knots, tails] = [svg.children[0]!, svg.children[1]!];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let layout: Layout | undefined;
  let exits: Point[] = [];
  /** D'où partent les faisceaux, et où ils sont. */
  let from: Point[] = [];
  let shown: Point[] = [];
  let start = -Infinity;
  let frame = 0;

  const paint = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - start) / TRAVEL));
    const {ends, stacked} = layout!;
    const share = ease(progress);
    shown = ends.map(([x, y], bundle) => {
      const [fromX, fromY] = from[bundle]!;
      return [fromX + (x - fromX) * share, fromY + (y - fromY) * share];
    });
    for (const [index, path] of [...tails.children].entries()) {
      const bundle = Math.floor(index / STRANDS);
      path.setAttribute('d', tail(stacked, bundle, exits[index]!, shown[bundle]!));
    }
    frame = progress < 1 ? requestAnimationFrame(paint) : 0;
  };

  const redraw = () => {
    const next = measure(section);
    const answered = layout && layout.target !== next.target;
    layout = next;
    svg.setAttribute('viewBox', `0 0 ${ink(next.width)} ${ink(next.height)}`);
    exits = [...knots.children].map((path, index) => {
      const {d, exit} = knot(next, Math.floor(index / STRANDS), index % STRANDS);
      path.setAttribute('d', d);
      return exit;
    });

    const now = performance.now();
    if (answered && still.matches) {
      start = -Infinity;
      tails.animate([{opacity: 0}, {opacity: 1}], FADE);
    } else if (answered) {
      [from, start] = [shown, now];
    }
    if (start === -Infinity) from = next.ends;
    cancelAnimationFrame(frame);
    paint(now);
  };

  // Une réponse, une erreur, un texte qui s'allonge : tout ce qui déplace une ligne change la
  // taille d'une colonne. Le premier appel vient de lui-même.
  const observer = new ResizeObserver(redraw);
  for (const element of [section, ...section.querySelectorAll('[data-thread="column"]')]) {
    observer.observe(element);
  }
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}

/**
 * Les quatre faisceaux partis du nœud. À poser en premier dans la section, dont ils lisent les
 * repères. Décoratifs : sans script, il n'y en a pas.
 */
export function ContactThreads() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => follow(svg.current!), []);

  const strands = Array.from({length: BUNDLES * STRANDS}, (_, index) => {
    const edge = index % STRANDS === 0 || index % STRANDS === STRANDS - 1;
    return <path key={index} className={clsx(edge && styles.edge)} />;
  });

  return (
    <svg ref={svg} aria-hidden className={styles.threads}>
      <g>{strands}</g>
      <g>{strands}</g>
    </svg>
  );
}
