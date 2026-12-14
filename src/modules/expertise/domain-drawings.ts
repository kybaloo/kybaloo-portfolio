import type {DomainId} from '@/content/types';
import {PALETTE} from '@/fil/palette';
import {seed, SHAPES} from '@/fil/ribbon';

/**
 * Cinq dessins, un seul fil : démêler, aiguiller, tresser, mesurer, tenir. Portés de
 * docs/design/pages/pages-expertise.html.
 */

const {width: W, height: H} = SHAPES.domaine;
const {ribbonCore: CORE, mint: MINT, mintLight: LIGHT, threadBright: BRIGHT} = PALETTE;

const range = (count: number) => Array.from({length: count}, (_, index) => index);

/** Passe de 0 à 1 entre `a` et `b`, sans angle. */
function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const point = (x: number, y: number) => `${+x.toFixed(1)} ${+y.toFixed(1)}`;

interface Ink {
  color: string;
  opacity: number;
  fill?: string;
}

const path = (d: string, {color, opacity, fill}: Ink) =>
  `<path d="${d}" stroke="${color}" stroke-opacity="${opacity}"${fill ? ` fill="${fill}"` : ''}/>`;

/** Un fil d'un bord à l'autre. `heightAt` donne sa hauteur, de 0 à 1. */
function thread(heightAt: (u: number) => number, steps: number, ink: Ink): string {
  const points = range(steps + 1).map((k) => {
    const u = k / steps;
    return {x: u * W, y: Math.round(heightAt(u) * H * 10) / 10};
  });
  // Là où le fil est droit, ses deux bouts suffisent.
  const kept = points.filter(
    ({y}, k) => k === 0 || k === steps || y !== points[k - 1]!.y || y !== points[k + 1]!.y,
  );
  return path(`M${kept.map(({x, y}) => point(x, y)).join('L')}`, ink);
}

/** Stratégie : quarante-quatre fils emmêlés deviennent un seul faisceau. */
function untangle(): string {
  const count = 44;
  return range(count)
    .map((i) => {
      const lane = (i / (count - 1)) * 2 - 1;
      const random = seed(`s${i}`);
      const a = random() * 6.28;
      const turns = 1.2 + random() * 2.2;
      const b = random() * 6.28;
      return thread(
        (u) => {
          const loose = 1 - smooth(0.18, 0.72, u);
          const wave = 0.3 * Math.sin(a + u * 6.28 * turns) + 0.13 * Math.sin(b + u * 15);
          return 0.5 + lane * 0.018 + loose * wave;
        },
        160,
        i % 9 ? {color: CORE, opacity: 0.6} : {color: MINT, opacity: 0.95},
      );
    })
    .join('');
}

/** Architecture : cinq faisceaux changent de voie sans jamais se mêler. */
function route(): string {
  const crossings = [0.12, 0.3, 0.5, 0.68, 0.86];
  /** Les voies de chaque faisceau, d'un aiguillage au suivant. */
  const bundles = [
    [0, 2, 1, 1, 3, 3],
    [1, 0, 0, 2, 2, 1],
    [2, 1, 3, 0, 0, 0],
    [3, 4, 4, 4, 1, 2],
    [4, 3, 2, 3, 4, 4],
  ];
  return bundles
    .flatMap((lanes, bundle) =>
      range(7).map((index) => {
        const rank = index - 3;
        const edge = Math.abs(rank) === 3;
        return thread(
          (u) => {
            let lane = lanes[0]!;
            crossings.forEach((crossing, k) => {
              const step = lanes[k + 1]! - lanes[k]!;
              const turn =
                crossing + (bundle - 2) * 0.012 + rank * 0.0022 * (Math.sign(-step) || 1);
              lane += step * smooth(turn - 0.022, turn + 0.022, u);
            });
            return 0.12 + lane * 0.19 + rank * 0.0125;
          },
          420,
          edge ? {color: MINT, opacity: 0.95} : {color: CORE, opacity: 0.65},
        );
      }),
    )
    .join('');
}

/** Logiciel : trois faisceaux tressés, chacun devant puis derrière. */
function braid(): string {
  const steps = 200;
  const turns = 19;
  const quarter = Math.PI / 2;
  const at = (k: number, phase: number, lane: number) => {
    const q = (k / steps) * turns + phase;
    const thickness = 0.1 * (1 - 0.3 * Math.abs(Math.cos(q)));
    return point((k / steps) * W, (0.5 + 0.27 * Math.sin(q) + lane * thickness) * H);
  };
  const lanes = range(13).map((i) => i / 6 - 1);

  // Un faisceau passe devant, puis derrière, à chaque quart de tour : là, il ne croise personne.
  const parts = range(3).flatMap((strand) => {
    const phase = strand * 2.0944;
    const first = Math.floor(phase / quarter);
    const last = Math.ceil((turns + phase) / quarter);
    return range(last - first).map((index) => {
      const turn = first + index;
      const stepOf = (q: number) => ((q - phase) / turns) * steps;
      const from = Math.max(0, Math.floor(stepOf(turn * quarter)));
      const to = Math.min(steps, Math.ceil(stepOf((turn + 1) * quarter)));
      const line = (lane: number) => range(to - from + 1).map((k) => at(from + k, phase, lane));
      const lines = (chosen: number[]) => chosen.map((lane) => `M${line(lane).join('L')}`).join('');
      return {
        front: turn % 2 === 0,
        svg:
          // Le fond cache les faisceaux de derrière.
          `<path d="M${[...line(-1.08), ...line(1.08).reverse()].join('L')}Z" fill="${PALETTE.background}"/>` +
          path(lines(lanes.slice(1, -1)), {color: CORE, opacity: 0.75}) +
          path(lines([-1, 1]), {color: MINT, opacity: 0.95}),
      };
    });
  });
  return [...parts.filter(({front}) => !front), ...parts.filter(({front}) => front)]
    .map(({svg}) => svg)
    .join('');
}

/** Données : trente relevés, dont les pics se détachent au milieu. */
function measure(): string {
  const bell = (x: number, center: number, width: number) =>
    Math.exp(-(((x - center) / width) ** 2));
  return range(30)
    .map((i) => {
      const random = seed(`d${i}`);
      const base = 0.2 + (i / 29) * 0.74;
      const peaks = range(5).map(() => ({
        center: 0.16 + random() * 0.68,
        width: 0.018 + random() * 0.05,
        height: 0.05 + random() * 0.2,
      }));
      return thread(
        (u) => {
          const sum = peaks.reduce(
            (total, {center, width, height}) => total + height * bell(u, center, width),
            0,
          );
          return base - (0.15 + 0.85 * bell(u, 0.5, 0.26)) * sum * 0.72;
        },
        260,
        // Le fond cache les relevés de derrière.
        {color: i % 6 ? BRIGHT : LIGHT, opacity: 0.85, fill: PALETTE.background},
      );
    })
    .join('');
}

/** Infrastructure : vingt-trois fils tendus, six témoins, dont un allumé. */
function hold(): string {
  const at = (i: number) => 0.14 + (i / 22) * 0.72;
  const lines = range(23).map((i) =>
    thread(() => at(i), 1, i % 11 ? {color: CORE, opacity: 0.6} : {color: MINT, opacity: 0.95}),
  );
  const lights: [x: number, line: number][] = [
    [300, 3],
    [520, 14],
    [760, 8],
    [1010, 19],
    [1240, 5],
    [1390, 12],
  ];
  const dots = lights.map(
    ([x, line], k) =>
      `<circle cx="${x}" cy="${+(at(line) * H).toFixed(1)}" r="5" stroke="none" fill="${k === 2 ? PALETTE.acid : LIGHT}"/>`,
  );
  return [...lines, ...dots].join('');
}

const DRAWINGS: Record<DomainId, () => string> = {
  strategy: untangle,
  architecture: route,
  software: braid,
  data: measure,
  infrastructure: hold,
};

/** Le SVG complet d'un domaine, recadré à sa place au lieu d'être étiré. */
export function drawDomain(id: DomainId): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>path{vector-effect:non-scaling-stroke}</style>` +
    `<g fill="none" stroke-width="1.2">${DRAWINGS[id]()}</g></svg>`
  );
}
