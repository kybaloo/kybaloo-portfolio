import {PALETTE} from './palette';

export type RibbonTone = 'night' | 'forest';
export type RibbonLayer = 'back' | 'front';

export interface RibbonOptions {
  width: number;
  height: number;
  /** Nombre de fils. */
  threads?: number;
  /** Ampleur des ondulations, en part de la hauteur. */
  amplitude?: number;
  /** Ne garde que les portions qui passent devant le titre. */
  frontOnly?: boolean;
  /** Le complément exact de `frontOnly` : ce qui passe derrière le titre. */
  backOnly?: boolean;
  /** `night` : fond sombre. `forest` : fond vert, fils plus clairs et plus discrets. */
  tone?: RibbonTone;
  /** Pose le fond de la palette et recadre l'image (motif de projet) au lieu de l'étirer. */
  background?: boolean;
}

const POINTS = 60;
const DEFAULT_THREADS = 66;
const DEFAULT_AMPLITUDE = 0.25;

/** Une graine par nom : le même nom redonne toujours le même ruban. */
function seed(name: string): () => number {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) ^ (h >>> 13)) >>> 0) / 4294967296;
}

const TONES = {
  night: {edge: PALETTE.mint, core: PALETTE.ribbonCore, gain: 1},
  forest: {edge: PALETTE.mintLight, core: PALETTE.mint, gain: 0.8},
} as const;

/**
 * Géométrie du ruban, portée de `docs/design/pages/fil.js`. Un point est « devant »
 * quand le fil passe de notre côté du ruban ; un segment n'est devant que si ses
 * deux bouts le sont. Chaque segment est donc dans une seule couche, et les deux
 * couches refont le ruban sans trou ni doublon.
 */
export function ribbonSvg(name: string, options: RibbonOptions): string {
  const {
    width: w,
    height: h,
    threads: n = DEFAULT_THREADS,
    amplitude: amp = DEFAULT_AMPLITUDE,
    frontOnly = false,
    backOnly = false,
    tone = 'night',
    background = false,
  } = options;
  const {edge, core, gain} = TONES[tone];
  const r = seed(name);
  const a = r() * 6.28;
  const b = r() * 6.28;
  const f = 0.8 + r() * 0.7;
  const tw = 1.1 + r() * 1.2;
  const tilt = (r() - 0.5) * 0.5;
  const keepFront = frontOnly && !backOnly;
  const keepBack = backOnly && !frontOnly;

  let paths = '';
  for (let i = 0; i < n; i++) {
    const v = (i / Math.max(n - 1, 1)) * 2 - 1;
    const e = Math.abs(v);
    const pts: {x: number; y: number; front: boolean}[] = [];
    for (let k = 0; k < POINTS; k++) {
      const u = k / (POINTS - 1);
      const t = u * 6.28;
      const q = a + u * 3.14 * tw;
      const y =
        0.5 +
        tilt * (u - 0.5) +
        amp * 0.55 * Math.sin(b + t * f) +
        v * amp * Math.cos(q) +
        0.03 * v * Math.sin(t * 2 + a);
      pts.push({
        x: Math.round(u * (w + 80) - 40),
        y: Math.round(y * h),
        front: v * Math.sin(q) >= 0.02,
      });
    }

    // Séries de segments consécutifs de la couche voulue.
    let d = '';
    let open = false;
    for (let k = 0; k < POINTS - 1; k++) {
      const front = pts[k]!.front && pts[k + 1]!.front;
      const wanted = keepFront ? front : keepBack ? !front : true;
      if (!wanted) {
        open = false;
        continue;
      }
      if (!open) d += `M${pts[k]!.x} ${pts[k]!.y}`;
      d += ` ${pts[k + 1]!.x} ${pts[k + 1]!.y}`;
      open = true;
    }
    if (!d) continue;
    const opacity = ((0.28 + e * 0.6) * gain).toFixed(2);
    paths += `<path d="${d}" stroke="${e > 0.93 ? edge : core}" stroke-opacity="${opacity}"/>`;
  }

  const fit = background ? 'xMidYMid slice' : 'none';
  const ground =
    background && !keepFront
      ? `<rect width="${w}" height="${h}" fill="${PALETTE.background}"/>`
      : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${fit}">` +
    `<style>path{vector-effect:non-scaling-stroke}</style>${ground}` +
    `<g fill="none" stroke-width="1.1">${paths}</g></svg>`
  );
}

/**
 * Les quatre formes de ruban de la conception. Le nom du fichier dit laquelle :
 * `accueil`, `fin-<page>`, `<projet>-motif`, et toute autre page (en-tête).
 */
export const SHAPES = {
  accueil: {width: 1600, height: 900, threads: 66, amplitude: 0.2},
  page: {width: 1600, height: 560, threads: 66, amplitude: 0.25},
  fin: {width: 1600, height: 560, threads: 50, amplitude: 0.22},
  motif: {width: 640, height: 400, threads: 46, amplitude: 0.3, background: true},
} as const satisfies Record<string, RibbonOptions>;

export type RibbonShape = keyof typeof SHAPES;

export function ribbonShape(name: string): RibbonShape {
  if (name === 'accueil') return 'accueil';
  if (name.startsWith('fin-')) return 'fin';
  if (name.endsWith('-motif')) return 'motif';
  return 'page';
}

/**
 * Adresse d'un ruban : `/fil/<nom>[-foret][-arriere|-avant].svg`. Sans calque,
 * le ruban entier ; `-arriere` passe derrière le titre, `-avant` devant.
 */
export function ribbonUrl(
  name: string,
  {tone = 'night', layer}: {tone?: RibbonTone; layer?: RibbonLayer} = {},
): string {
  const suffix =
    (tone === 'forest' ? '-foret' : '') +
    (layer ? `-${layer === 'back' ? 'arriere' : 'avant'}` : '');
  return `/fil/${name}${suffix}.svg`;
}
