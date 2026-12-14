import {PALETTE} from '@/fil/palette';

const TURN = 8.2;
/** Où les deux faisceaux se rangent l'un sur l'autre. */
const JOINED = 0.86;
const STEPS = 84;
const STRANDS = 11;
/** Les deux faisceaux changent de côté là où ils sont le plus écartés : rien ne s'y croise. */
const CUTS = [0, Math.PI / TURN, (2 * Math.PI) / TURN, 1];

const SIDES = [
  {side: -1, color: PALETTE.ivory, opacity: 0.62}, // le métier
  {side: 1, color: PALETTE.mint, opacity: 0.95}, // la technique
];

/**
 * Deux faisceaux partent chacun de leur côté, se croisent, et finissent en un seul. Porté de
 * `drawBraid` (docs/design/pages/pages-about.html). `down` : de haut en bas, entre les deux
 * textes ; `across` : de gauche à droite, sur téléphone. L'image s'étire à sa place.
 */
export function drawBraid(direction: 'down' | 'across'): string {
  const [width, height] = direction === 'down' ? [240, 520] : [340, 120];
  const [length, wide] = direction === 'down' ? [height, width] : [width, height];

  /** `lane` : place dans le faisceau, de -1 à 1. */
  const at = (u: number, side: number, lane: number) => {
    const loose = Math.max(0, 1 - u / JOINED) ** 1.15;
    const across =
      wide / 2 +
      side * Math.cos(u * TURN) * loose * wide * 0.4 +
      lane * wide * (0.035 + 0.075 * loose);
    const point = direction === 'down' ? [across, u * length] : [u * length, across];
    return point.map((value) => value.toFixed(1)).join(' ');
  };

  const parts = SIDES.flatMap(({side, color, opacity}) =>
    CUTS.slice(1).map((to, index) => {
      const from = CUTS[index]!;
      const first = Math.max(0, Math.floor(from * STEPS));
      const last = Math.min(STEPS, Math.ceil(to * STEPS));
      const steps = Array.from({length: last - first + 1}, (_, k) => (first + k) / STEPS);
      const line = (lane: number) => steps.map((u) => at(u, side, lane));
      const strands = Array.from(
        {length: STRANDS},
        (_, i) => `M${line((i / (STRANDS - 1)) * 2 - 1).join('L')}`,
      );
      return {
        depth: side * Math.sin(((from + to) / 2) * TURN),
        svg:
          // Le fond cache le faisceau qui passe derrière.
          `<path d="M${[...line(-1.05), ...line(1.05).reverse()].join('L')}Z" fill="${PALETTE.background}" stroke="none"/>` +
          `<path d="${strands.join('')}" stroke="${color}" stroke-opacity="${opacity}"/>`,
      };
    }),
  );

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">` +
    `<style>path{vector-effect:non-scaling-stroke}</style><g fill="none" stroke-width="1.1">` +
    parts
      .sort((a, b) => a.depth - b.depth)
      .map(({svg}) => svg)
      .join('') +
    `</g></svg>`
  );
}
