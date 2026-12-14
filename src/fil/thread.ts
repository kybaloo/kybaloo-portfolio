/**
 * Géométrie du fil de l'accueil, portée de `drawRun` (docs/design/pages/pages-accueil.html).
 * Il entre par le bord droit, s'emmêle à la première étape de la méthode, se redresse jusqu'à
 * la dernière, porte un nœud par poste, puis devient la ligne qui souligne l'adresse.
 */

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Ce que le fil relie, mesuré à l'écran. Tout est en pixels, depuis le coin du conteneur. */
export interface ThreadLayout {
  /** Largeur du conteneur, qui va d'un bord à l'autre de l'écran. */
  width: number;
  /** Hauteur de la fenêtre. */
  screen: number;
  phone: boolean;
  /** Titre de la méthode. */
  heading: Box;
  steps: Box[];
  /** Les noms d'étape : le texte lui-même, plus étroit que sa colonne. */
  names: Box[];
  /** Bord gauche des textes d'étape. */
  texts: number;
  /** Vide tant qu'aucun poste n'est confirmé. */
  jobs: Box[];
  mail: Box;
}

/** Un morceau de fil, dessiné pendant que la pointe va de `from` à `to`. */
export interface Segment {
  d: string;
  from: number;
  to: number;
  /** `edge` : bord d'un faisceau, plus clair. `core` : intérieur. */
  tone: 'edge' | 'core';
  /** Le fil du milieu de son faisceau, le seul qui continue après la méthode. */
  lead: boolean;
}

export interface ThreadNode {
  x: number;
  y: number;
  radius: number;
}

const BUNDLES = 5;
/** Le nœud est coupé en tronçons : seul celui où passe la pointe est repeint. */
const CUTS = 20;
/** Pas du tracé d'un fil dans le nœud. Moitié moins que sur la maquette, où le premier dessin
 *  coûtait deux fois plus : l'écart avec la courbe exacte ne dépasse pas 0,13 px. */
const STEPS = 13 * CUTS;
/** Écart entre deux faisceaux rangés. */
const GAP = 5;

/** Au dixième de pixel. */
const ink = (value: number) => Math.round(value * 10) / 10;

/** Milieu du couloir : entre les noms et les textes, ou dans la marge sur téléphone. */
function corridor({phone, names, texts, width}: ThreadLayout): number {
  return phone ? names[0]!.x - 28 : texts - Math.max(86, width * 0.1);
}

/** Part dessinée d'un tronçon quand la pointe est à `tip`. */
export function segmentProgress({from, to}: Segment, tip: number): number {
  if (tip <= from) return 0;
  return tip >= to ? 1 : (tip - from) / (to - from);
}

/** Un nœud par poste, à la hauteur de son nom. */
export function threadNodes(layout: ThreadLayout): ThreadNode[] {
  const x = corridor(layout);
  const [drop, radius] = layout.phone ? [50, 9] : [56, 12];
  return layout.jobs.map(({y}) => ({x, y: y + drop, radius}));
}

/** Ce qui reste d'emmêlé à `u`, de 1 en haut du nœud à 0 quand les fils sont rangés. */
const tangle = (u: number) => (1 - u) ** 1.5;

/** Ampleur du nœud. Un texte agrandi la réduit : le fil ne passe jamais sur un nom d'étape. */
function knotSize({width, phone, names}: ThreadLayout, center: number, top: number, calm: number) {
  if (phone) return 18;
  const room = names.map(({x, y, width: length}) => {
    const u = Math.min(1, Math.max(0, (y - top) / (calm - top)));
    // 1,33 : le plus grand écart d'un fil à son faisceau, une fois ses ondes ajoutées.
    return (center - x - length - 2 * GAP - 16) / (1.33 * tangle(u) || 1);
  });
  return Math.max(0, Math.min(124, width * 0.082, ...room));
}

/** Nombre de fils d'un faisceau. */
const strandsOf = ({phone}: ThreadLayout) => (phone ? 4 : 7);

/** Nombre de fils, tous faisceaux réunis. */
export const strandCount = (layout: ThreadLayout) => BUNDLES * strandsOf(layout);

/** Un seul fil. Aucun ne dépend des autres : la page peut les ajouter peu à peu. */
export function strandSegments(layout: ThreadLayout, index: number): Segment[] {
  const {width, screen, phone, heading, steps} = layout;
  const center = corridor(layout);
  const [first, last] = [steps[0]!, steps.at(-1)!];
  const top = first.y - (phone ? 30 : 10);
  const calm = last.y + last.height / 2;
  const amplitude = knotSize(layout, center, top, calm);
  const segments: Segment[] = [];

  const strands = strandsOf(layout);
  const bundle = Math.floor(index / strands);
  const strand = index % strands;
  const rank = bundle - (BUNDLES - 1) / 2;
  const phase = bundle * 1.35;
  /** Place dans le faisceau, de -1 à 1 : écartés dans le nœud, confondus une fois rangés. */
  const side = (strand / (strands - 1)) * 2 - 1;
  const lead = strand === strands >> 1;
  const tone = Math.abs(side) === 1 || (lead && rank === 0) ? 'edge' : 'core';
  const add = (d: string, from: number, to: number) => segments.push({d, from, to, tone, lead});

  const at = (u: number) => {
    const loose = tangle(u);
    const t = u * (phone ? 34 : 25);
    const x =
      0.86 * Math.sin(t + phase + side * 0.13) +
      0.34 * Math.sin(t * 0.41 + phase * 2.1) +
      side * 0.13 * Math.cos(t * 0.7 + phase);
    const y =
      (phone ? 26 : 92) * Math.cos(t * 0.83 + phase * 1.7 + side * 0.1) +
      side * 9 * Math.sin(t * 0.6);
    return [
      center + rank * GAP + loose * amplitude * x,
      top + u * (calm - top) + loose * y,
    ] as const;
  };

  // L'entrée, depuis le bord droit, est tangente au premier tour du nœud : aucun angle.
  const [x, y] = at(0);
  const [nextX, nextY] = at(3 / 520); // le point que vise la maquette : il règle la courbe
  const reach = (phone ? 46 : 84) / (Math.hypot(nextX - x, nextY - y) || 1);
  const entry = phone ? heading.y - 62 + bundle * 5 + side * 3 : top - 150 + bundle * 9 + side * 5;
  add(
    `M${ink(width + 10)} ${ink(entry)}` +
      `C${ink(width * (phone ? 0.2 : 0.78))} ${ink(entry - (phone ? 6 : 20))} ` +
      `${ink(x - (nextX - x) * reach)} ${ink(y - (nextY - y) * reach)} ${ink(x)} ${ink(y)}`,
    top - screen * 0.4,
    top,
  );

  const points = Array.from({length: STEPS + 1}, (_, index) => at(index / STEPS));
  for (let cut = 0; cut < CUTS; cut++) {
    const part = points.slice((cut * STEPS) / CUTS, ((cut + 1) * STEPS) / CUTS + 1);
    add(
      `M${part.map(([px, py]) => `${ink(px)} ${ink(py)}`).join('L')}`,
      top + ((calm - top) * cut) / CUTS,
      top + ((calm - top) * (cut + 1)) / CUTS,
    );
  }

  if (lead) underline(layout, center, rank, calm, add);

  return segments;
}

export const threadSegments = (layout: ThreadLayout): Segment[] =>
  Array.from({length: strandCount(layout)}, (_, index) => strandSegments(layout, index)).flat();

/** Un fil rangé descend tout droit, puis passe sous l'adresse, d'un bord à l'autre. */
function underline(
  {phone, mail}: ThreadLayout,
  center: number,
  rank: number,
  calm: number,
  add: (d: string, from: number, to: number) => void,
) {
  const x = center + rank * GAP;
  const [left, right, line] = [mail.x, mail.x + mail.width, mail.y + mail.height - 2];
  /** Descend jusqu'à `bend`, puis tourne et souligne pendant que la pointe fait 230 px. */
  const finish = (bend: number, curve: string, end: number) => {
    add(`M${ink(x)} ${ink(calm)}L${ink(x)} ${ink(bend)}`, calm, bend);
    add(`M${ink(x)} ${ink(bend)}C${curve}L${ink(end)} ${ink(line)}`, bend, bend + 230);
  };

  if (phone) {
    finish(
      line - 60,
      `${ink(x)} ${ink(line - 20)} ${ink(x + 10)} ${ink(line)} ${ink(left)} ${ink(line)}`,
      right,
    );
  } else if (right <= x - 120) {
    finish(
      mail.y - 140,
      `${ink(x)} ${ink(line - 20)} ${ink(x - 60)} ${ink(line)} ${ink(right)} ${ink(line)}`,
      left,
    );
  } else {
    // Plus longue que sur la maquette, l'adresse est sur le chemin du fil : il la contourne.
    const beside = right + 48 + rank * GAP;
    const middle = mail.y - 85;
    finish(
      mail.y - 170,
      `${ink(x)} ${ink(middle)} ${ink(beside)} ${ink(middle)} ${ink(beside)} ${ink(mail.y)}` +
        `C${ink(beside)} ${ink(line - 16)} ${ink(right + 30)} ${ink(line)} ${ink(right)} ${ink(line)}`,
      left,
    );
  }
}
