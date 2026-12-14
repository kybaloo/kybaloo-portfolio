/** Une boîte du schéma. `decision` : le point où le chemin se sépare, cerné du trait acide. */
export interface DiagramNode {
  title: string;
  note?: string;
  decision?: true;
}

/** Du premier nœud vers le second. Dans l'ordre du tracé. */
export type DiagramLink = readonly [from: string, to: string];

/** Où se posent les boîtes, dans un sens de lecture. */
export interface DiagramPlan {
  width: number;
  height: number;
  boxes: Record<string, readonly [x: number, y: number, width: number]>;
  /** Mots posés près d'un lien ou d'une boîte : abscisse, ligne de base, texte. */
  notes?: readonly (readonly [x: number, y: number, text: string])[];
}

export const BOX_HEIGHT = 78;

/** En unités du dessin. À l'écran, 13 px au moins : dès 1200 px en long, dès 375 px en haut. */
export const TEXT_SIZES = {
  wide: {title: 18, note: 16.5},
  tall: {title: 15, note: 13.5},
} as const;

/** Un lien est un faisceau de trois fils. */
const THREADS = [-5, 0, 5];
/** Écart de chaque sortie d'une décision avec le milieu de sa boîte. */
const FORK = 50;

type Side = 'left' | 'right' | 'top' | 'bottom';
type Box = {x: number; y: number; width: number};

const OPPOSITE: Record<Side, Side> = {left: 'right', right: 'left', top: 'bottom', bottom: 'top'};
const isFlat = (side: Side) => side === 'left' || side === 'right';

/** Le bord par où partir : de côté si l'autre boîte est à côté, sinon par le haut ou le bas. */
function sideTowards(from: Box, to: Box): Side {
  if (to.x >= from.x + from.width) return 'right';
  if (to.x + to.width <= from.x) return 'left';
  return to.y > from.y ? 'bottom' : 'top';
}

/** Milieu d'un bord, décalé le long de ce bord. */
function pointOn({x, y, width}: Box, side: Side, shift: number): [number, number] {
  if (side === 'left') return [x, y + BOX_HEIGHT / 2 + shift];
  if (side === 'right') return [x + width, y + BOX_HEIGHT / 2 + shift];
  return [x + width / 2 + shift, side === 'top' ? y : y + BOX_HEIGHT];
}

function thread([x1, y1]: [number, number], [x2, y2]: [number, number], flat: boolean): string {
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
  const bend = flat ? `${mx} ${y1} ${mx} ${y2}` : `${x1} ${my} ${x2} ${my}`;
  return `M${x1} ${y1}C${bend} ${x2} ${y2}`;
}

/** Boîtes et tracés d'un schéma, prêts à dessiner. */
export function layoutDiagram(
  plan: DiagramPlan,
  nodes: Record<string, DiagramNode>,
  links: readonly DiagramLink[],
) {
  const boxes = Object.entries(nodes).map(([id, node]) => {
    const [x, y, width] = plan.boxes[id]!;
    return {id, node, x, y, width};
  });
  const boxOf = (id: string) => boxes.find((box) => box.id === id)!;
  const sideOf = ([from, to]: DiagramLink) => sideTowards(boxOf(from), boxOf(to));

  /** Les sorties d'une décision par un même bord s'écartent, dans l'ordre de leurs arrivées. */
  const forkOf = (link: DiagramLink) => {
    if (!boxOf(link[0]).node.decision) return 0;
    const exits = links.filter((other) => other[0] === link[0] && sideOf(other) === sideOf(link));
    if (exits.length < 2) return 0;
    const along = isFlat(sideOf(link)) ? 'y' : 'x';
    return exits.some((other) => boxOf(other[1])[along] < boxOf(link[1])[along]) ? FORK : -FORK;
  };

  return {
    boxes,
    links: links.map((link) => {
      const side = sideOf(link);
      const fork = forkOf(link);
      return {
        id: link.join(' → '),
        paths: THREADS.map((shift) =>
          thread(
            pointOn(boxOf(link[0]), side, shift + fork),
            pointOn(boxOf(link[1]), OPPOSITE[side], shift),
            isFlat(side),
          ),
        ),
      };
    }),
  };
}
