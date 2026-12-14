'use client';

import {clsx} from 'cn/lite';
import {useEffect, useRef} from 'react';
import {
  segmentProgress,
  strandCount,
  strandSegments,
  threadNodes,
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
/** Écrans entre le haut de la fenêtre et le fil quand le dessin commence : assez tôt pour qu'un
 *  appareil lent ait fini avant de le montrer. */
const NEAR = 2.5;

interface Drawing {
  layout: ThreadLayout;
  /** Fils déjà dans la page. Les nœuds viennent avec le dernier, par-dessus. */
  strands: number;
  complete: boolean;
  parts: {segment: Segment; path: Element; share: number}[];
  nodes: {node: ThreadNode; circle: Element}[];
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

/** Ajoute du SVG d'un seul texte : élément par élément, ce serait plus long. */
function append(svg: SVGSVGElement, markup: string): Element[] {
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.innerHTML = markup;
  svg.append(group);
  return [...group.children];
}

const begin = (run: HTMLElement): Drawing => ({
  layout: measure(run),
  strands: 0,
  complete: false,
  parts: [],
  nodes: [],
  start: Infinity,
  end: -Infinity,
});

/** Ajoute les `count` fils suivants, encore cachés : `paint` montre ce que la pointe a passé. */
function extend(svg: SVGSVGElement, run: HTMLElement, drawing: Drawing, count: number) {
  const {layout, strands} = drawing;
  const total = strandCount(layout);
  drawing.strands = Math.min(total, strands + count);
  const segments = Array.from({length: drawing.strands - strands}, (_, index) =>
    strandSegments(layout, strands + index),
  ).flat();
  // `pathLength` : la part dessinée se règle de 0 à 1, sans mesurer chaque tracé.
  const paths = append(
    svg,
    segments
      .map(
        ({d, tone, lead}) =>
          `<path display="none" pathLength="1" class="${clsx(styles[tone], lead && styles.lead)}" d="${d}"/>`,
      )
      .join(''),
  );
  for (const [index, segment] of segments.entries()) {
    drawing.parts.push({segment, path: paths[index]!, share: 0});
    drawing.start = Math.min(drawing.start, segment.from);
    drawing.end = Math.max(drawing.end, segment.to);
  }
  if (drawing.strands < total) return;

  drawing.complete = true;
  const nodes = threadNodes(layout);
  const jobs = anchors(run, 'job');
  const circles = append(
    svg,
    nodes
      .map(({x, y, radius}, index) => {
        const current = jobs[index]!.dataset.current !== undefined;
        return `<circle class="${clsx(styles.node, current && styles.current)}" cx="${x}" cy="${y}" r="${radius}"/>`;
      })
      .join(''),
  );
  drawing.nodes = nodes.map((node, index) => ({node, circle: circles[index]!}));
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
    if (share === 0) part.path.setAttribute('display', 'none');
    else part.path.removeAttribute('display');
    if (share === 0 || share === 1) part.path.removeAttribute('stroke-dasharray');
    else part.path.setAttribute('stroke-dasharray', `${share} 2`);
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
    if (top > NEAR * screen || bottom < (1 - NEAR) * screen) return;

    // Un fil par image tant que personne ne le voit : d'un seul bloc, la page se figerait sur
    // un appareil lent. Déjà à l'écran, il arrive entier.
    const seen = top < screen && bottom > 0;
    if (!drawing) {
      drawing = begin(run);
      svg.replaceChildren();
      if (!seen) {
        // Mesurer occupe déjà toute une image.
        frame = requestAnimationFrame(update);
        return;
      }
    }
    const arriving = !drawing.complete;
    if (arriving) extend(svg, run, drawing, seen ? Infinity : 1);

    const {start, end} = drawing;
    /** Où la pointe doit être, depuis le haut du fil. */
    const reading = finished ? end : Math.min(end, Math.max(start, screen * TIP - top));
    const goal = still.matches ? Infinity : reading;
    if (arriving) tip = goal;
    if (tip !== goal) {
      const elapsed = last ? Math.min(50, now - last) : 16;
      tip += (goal - tip) * (1 - Math.exp(-elapsed / SMOOTHING));
      if (Math.abs(goal - tip) < 0.5) tip = goal;
    }
    paint(drawing, tip);
    last = tip === goal ? 0 : now;
    if (last || !drawing.complete) frame = requestAnimationFrame(update);
  };

  const wake = () => {
    if (!frame && !(still.matches && drawing?.complete)) frame = requestAnimationFrame(update);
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
