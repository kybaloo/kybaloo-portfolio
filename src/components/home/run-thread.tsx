'use client';

import {cn} from 'cn';
import {useEffect, useRef} from 'react';
import {
  segmentProgress,
  threadNodes,
  threadSegments,
  type Box,
  type Segment,
  type ThreadLayout,
  type ThreadNode,
} from '@/fil/thread';
import styles from './run-thread.module.css';

/** Hauteur de la pointe à l'écran : aux trois quarts, là où le regard arrive. */
const TIP = 0.74;
/** Lissage de la pointe, en ms. */
const SMOOTHING = 130;

interface Drawing {
  parts: {segment: Segment; path: SVGPathElement; share?: number}[];
  nodes: {node: ThreadNode; circle: SVGCircleElement}[];
  start: number;
  end: number;
}

const anchors = (run: HTMLElement, name: string) => [
  ...run.querySelectorAll<HTMLElement>(`[data-thread="${name}"]`),
];

/** Le cadre du texte lui-même, plus étroit que celui de son élément s'il va à la ligne. */
function textOf(element: Element): DOMRect {
  const text = document.createRange();
  text.selectNodeContents(element);
  return text.getBoundingClientRect();
}

function measure(run: HTMLElement): ThreadLayout {
  const {left, top, width} = run.getBoundingClientRect();
  const box = (rect: DOMRect): Box => ({
    x: rect.left - left,
    y: rect.top - top,
    width: rect.width,
    height: rect.height,
  });
  const boxes = (name: string) =>
    anchors(run, name).map((element) => box(element.getBoundingClientRect()));

  const steps = anchors(run, 'step');
  // Sur deux lignes, le lien prend toute la largeur ; le trait s'arrête avec le texte.
  const address = box(textOf(anchors(run, 'mail')[0]!));
  return {
    width,
    screen: innerHeight,
    phone: innerWidth < 820,
    heading: boxes('heading')[0]!,
    steps: boxes('step'),
    names: steps.map((step) => box(textOf(step.firstElementChild!))),
    texts: steps[0]!.lastElementChild!.getBoundingClientRect().left - left,
    jobs: boxes('job'),
    mail: {...boxes('mail')[0]!, x: address.x, width: address.width},
  };
}

function draw(svg: SVGSVGElement, run: HTMLElement): Drawing {
  const layout = measure(run);
  const segments = threadSegments(layout);
  const nodes = threadNodes(layout);
  const jobs = anchors(run, 'job');

  // D'un seul texte : plusieurs centaines de tracés, créés un par un, prendraient plus longtemps.
  // `pathLength` : la part dessinée se règle de 0 à 1, sans mesurer chaque tracé.
  svg.innerHTML =
    segments
      .map(
        ({d, tone, lead}) =>
          `<path pathLength="1" class="${cn(styles[tone], lead && styles.lead)}" d="${d}"/>`,
      )
      .join('') +
    nodes
      .map(({x, y, radius}, index) => {
        const current = jobs[index]!.dataset.current !== undefined;
        return `<circle class="${cn(styles.node, current && styles.current)}" cx="${x}" cy="${y}" r="${radius}"/>`;
      })
      .join('');

  const paths = svg.querySelectorAll('path');
  const circles = svg.querySelectorAll('circle');
  return {
    parts: segments.map((segment, index) => ({segment, path: paths[index]!})),
    nodes: nodes.map((node, index) => ({node, circle: circles[index]!})),
    start: Math.min(...segments.map(({from}) => from)),
    end: Math.max(...segments.map(({to}) => to)),
  };
}

/**
 * Dessine le fil jusqu'à `tip`. Seuls changent les tronçons que la pointe vient de traverser.
 * `display`, et non `visibility` : le navigateur ne met pas en page ce qui reste à dessiner.
 */
function paint({parts, nodes}: Drawing, tip: number) {
  for (const part of parts) {
    const share = segmentProgress(part.segment, tip);
    if (share === part.share) continue;
    part.share = share;
    part.path.style.display = share === 0 ? 'none' : '';
    part.path.style.strokeDasharray = share === 0 || share === 1 ? '' : `${share} 2`;
  }
  for (const {node, circle} of nodes) circle.classList.toggle(styles.off!, tip < node.y);
}

/** Fait suivre la lecture au fil. Renvoie de quoi tout arrêter. */
function followReading(svg: SVGSVGElement): () => void {
  const run = svg.parentElement!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let drawing: Drawing | undefined;
  let tip = 0;
  let frame = 0;
  let last = 0;

  const update = (now: number) => {
    frame = 0;
    // Toutes les lectures avant le dessin : après, une seule ferait calculer deux fois les styles
    // de plusieurs centaines de tracés.
    const screen = innerHeight;
    const {top, bottom} = run.getBoundingClientRect();
    // Sur un écran très haut, la page s'arrête avant que l'adresse n'atteigne la pointe.
    const finished = document.documentElement.getBoundingClientRect().bottom <= screen + 2;
    // Loin de l'écran, rien à dessiner : le haut de la page n'attend pas pour ce fil.
    const far = top > 2 * screen || bottom < -screen;
    if (far && !still.matches) return;

    const fresh = !drawing;
    drawing ??= draw(svg, run);
    const {start, end} = drawing;
    /** Où la pointe doit être, depuis le haut du fil. */
    const reading = finished ? end : Math.min(end, Math.max(start, screen * TIP - top));
    const goal = still.matches ? Infinity : reading;
    if (fresh) tip = goal;
    if (tip !== goal) {
      const elapsed = last ? Math.min(50, now - last) : 16;
      tip += (goal - tip) * (1 - Math.exp(-elapsed / SMOOTHING));
      if (Math.abs(goal - tip) < 0.5) tip = goal;
    }
    paint(drawing, tip);
    last = tip === goal ? 0 : now;
    if (last) frame = requestAnimationFrame(update);
  };

  const wake = () => {
    if (!frame && !still.matches) frame = requestAnimationFrame(update);
  };

  /** Tout de suite, avant l'affichage : le dessin ne se sépare jamais de la page. */
  const redraw = () => {
    cancelAnimationFrame(frame);
    drawing = undefined;
    last = 0;
    update(0);
  };

  // Le premier appel vient de lui-même. Chaque repère compte, et pas seulement le conteneur :
  // l'adresse peut changer de largeur, ses lettres arrivées, sans que rien d'autre ne bouge.
  const observer = new ResizeObserver(redraw);
  for (const element of [run, ...run.querySelectorAll('[data-thread]')]) observer.observe(element);
  still.addEventListener('change', redraw);
  addEventListener('scroll', wake, {passive: true});
  addEventListener('resize', wake);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    still.removeEventListener('change', redraw);
    removeEventListener('scroll', wake);
    removeEventListener('resize', wake);
  };
}

/**
 * Le fil qui relie la méthode, le parcours et le contact. À poser en premier dans
 * `[data-thread="run"]`, dont il lit les repères. Décoratif : sans script, il n'y en a pas.
 */
export function RunThread() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => followReading(svg.current!), []);

  return <svg ref={svg} aria-hidden className={styles.thread} />;
}
