/** Place d'une planche, dès 820 px, sur les douze colonnes de la page. */
export interface Place {
  /** Lignes de la grille, de 1 à 13. */
  from: number;
  to: number;
  /** Format de l'image, largeur sur hauteur. */
  ratio: number;
  /** Décalage vers le bas, en vw : deux planches voisines ne partent pas de la même hauteur. */
  drop: number;
  /** Format de l'image sous 820 px, où les planches se suivent. */
  phoneRatio: number;
}

type Row = Omit<Place, 'phoneRatio'>[];

// Les rangées de docs/design/pages/pages-work.html.
const ALONE: Row = [{from: 1, to: 11, ratio: 2, drop: 0}];
const OPENING: Row = [
  {from: 1, to: 10, ratio: 16 / 9, drop: 0},
  {from: 10, to: 13, ratio: 3 / 4, drop: 24},
];
const SQUARE: Row = [
  {from: 2, to: 7, ratio: 1, drop: 0},
  {from: 7, to: 13, ratio: 16 / 10, drop: 11},
];
const STEP: Row = [
  {from: 1, to: 8, ratio: 16 / 10, drop: 0},
  {from: 9, to: 13, ratio: 4 / 5, drop: 8},
];
const INDENTED_STEP: Row = [{from: 2, to: 8, ratio: 16 / 10, drop: 0}, STEP[1]!];
const CLOSING: Row = [{from: 4, to: 13, ratio: 2, drop: 0}];

/**
 * Les rangées selon le nombre de planches. La maquette fixe 1, 5 et 7 ; les autres reprennent
 * ses rangées, dans leur ordre.
 */
const LAYOUTS: Row[][] = [
  [],
  [ALONE],
  [STEP],
  [OPENING, CLOSING],
  [OPENING, INDENTED_STEP],
  [OPENING, INDENTED_STEP, CLOSING],
  [OPENING, SQUARE, STEP],
  [OPENING, SQUARE, STEP, CLOSING],
];
const MOST = LAYOUTS.length - 1;

/** Au-delà de sept planches, la composition recommence. */
const rowsFor = (count: number): Row[] =>
  LAYOUTS[count] ?? [...LAYOUTS[MOST]!, ...rowsFor(count - MOST)];

export function placesFor(count: number): Place[] {
  return rowsFor(count)
    .flat()
    .map((place, i) => ({...place, phoneRatio: i % 3 === 2 ? 1 : 16 / 10}));
}

/** À 1440 px, là où la page cesse de s'élargir : la largeur du contenu et sa gouttière. */
const CONTENT = 1440 - 2 * 57.6;
const GAP = 24;

/**
 * L'attribut `sizes` de l'image d'une planche. L'image remplit son cadre : plus large que lui
 * à hauteur égale, elle est coupée, et c'est sa largeur entière qu'il faut annoncer.
 */
export function sizesFor(
  {from, to, ratio, phoneRatio}: Place,
  image: {width: number; height: number},
): string {
  const spill = (frame: number) => Math.max(1, image.width / image.height / frame);
  const width = (((CONTENT + GAP) * (to - from)) / 12 - GAP) * spill(ratio);
  const phone = spill(phoneRatio);
  return [
    `(max-width: 819px) calc(${Math.ceil(100 * phone)}vw - ${Math.round(40 * phone)}px)`,
    `(max-width: 1439px) ${Math.ceil(width / 14.4)}vw`,
    `${Math.round(width)}px`,
  ].join(', ');
}
