import {describe, expect, it} from 'vitest';
import {placesFor, sizesFor, type Place} from '@/modules/projects/plate-layout';

const brief = ({from, to, ratio, drop}: Place) => [`${from} / ${to}`, ratio, drop];

/** Les rangées se lisent dans l'ordre : une planche qui repart à gauche en ouvre une autre. */
function rowsOf(places: Place[]): Place[][] {
  const rows: Place[][] = [];
  for (const place of places) {
    const last = rows.at(-1)?.at(-1);
    if (last && place.from >= last.to) rows.at(-1)!.push(place);
    else rows.push([place]);
  }
  return rows;
}

describe('places des planches', () => {
  it.each([
    [1, [['1 / 11', 2, 0]]],
    [
      5,
      [
        ['1 / 10', 16 / 9, 0],
        ['10 / 13', 3 / 4, 24],
        ['2 / 8', 16 / 10, 0],
        ['9 / 13', 4 / 5, 8],
        ['4 / 13', 2, 0],
      ],
    ],
    [
      7,
      [
        ['1 / 10', 16 / 9, 0],
        ['10 / 13', 3 / 4, 24],
        ['2 / 7', 1, 0],
        ['7 / 13', 16 / 10, 11],
        ['1 / 8', 16 / 10, 0],
        ['9 / 13', 4 / 5, 8],
        ['4 / 13', 2, 0],
      ],
    ],
  ])('%i planches : celles de la maquette', (count, expected) => {
    expect(placesFor(count).map(brief)).toEqual(expected);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 12, 15])('%i planches : composées', (count) => {
    const places = placesFor(count);
    expect(places).toHaveLength(count);
    for (const {from, to} of places) {
      expect(from).toBeGreaterThanOrEqual(1);
      expect(to).toBeLessThanOrEqual(13);
      expect(to - from).toBeGreaterThanOrEqual(3); // plus étroite, son nom n'y tient plus
    }
    const rows = rowsOf(places);
    for (const row of rows) {
      expect(row.length).toBeLessThanOrEqual(2);
      const [left, right] = row;
      if (!right) continue;
      // Jamais une grille de cartes : deux tailles, deux formats, deux hauteurs de départ.
      expect(left!.to - left!.from).not.toBe(right.to - right.from);
      expect(left!.ratio).not.toBe(right.ratio);
      expect(left!.drop).toBe(0);
      expect(right.drop).toBeGreaterThan(0);
    }
    // Une rangée n'est pas la copie de la précédente.
    const written = rows.map((row) => JSON.stringify(row.map(brief)));
    written.forEach((row, i) => expect(row).not.toBe(written[i - 1]));
  });

  it('aucune planche : aucune place', () => {
    expect(placesFor(0)).toEqual([]);
  });

  it('au téléphone, la troisième de chaque suite est carrée', () => {
    expect(placesFor(7).map(({phoneRatio}) => phoneRatio)).toEqual([1.6, 1.6, 1, 1.6, 1.6, 1, 1.6]);
  });
});

describe('largeur annoncée au navigateur', () => {
  const capture = {width: 1400, height: 680};

  it('celle de la place, quand l’image a le même format', () => {
    // Deux fois plus large que haute, sur 10 colonnes. Au téléphone, la place est plus haute.
    const [alone] = placesFor(1);
    expect(sizesFor(alone!, {width: 1400, height: 700})).toBe(
      '(max-width: 819px) calc(125vw - 50px), (max-width: 1439px) 77vw, 1100px',
    );
  });

  it('plus large quand sa place est plus haute : l’image déborde, coupée', () => {
    const narrow = placesFor(7)[1]!; // 3 colonnes, 313 px sur 418 à 1440 px
    const [phone, tablet, desktop] = sizesFor(narrow, capture).split(', ');
    expect(phone).toBe('(max-width: 819px) calc(129vw - 51px)');
    expect(tablet).toBe('(max-width: 1439px) 60vw');
    expect(desktop).toBe('860px');
  });
});
