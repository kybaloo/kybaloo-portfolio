import {describe, expect, it} from 'vitest';
import {
  segmentProgress,
  threadNodes,
  threadSegments,
  type Segment,
  type ThreadLayout,
} from '@/fil/thread';

const rows = (count: number, x: number, y: number, width: number, height: number) =>
  Array.from({length: count}, (_, index) => ({x, y: y + index * height, width, height}));

/** L'accueil à 1440 px, en anglais : cinq étapes, six postes, une adresse. */
const layout: ThreadLayout = {
  width: 1440,
  screen: 900,
  phone: false,
  heading: {x: 58, y: 168, width: 1325, height: 117},
  steps: rows(5, 58, 390, 1325, 181),
  names: rows(5, 58, 440, 590, 181),
  texts: 925,
  jobs: rows(6, 58, 1730, 1325, 170),
  mail: {x: 58, y: 3400, width: 951, height: 86},
};

const phone: ThreadLayout = {
  width: 375,
  screen: 812,
  phone: true,
  heading: {x: 64, y: 112, width: 291, height: 40},
  steps: rows(5, 64, 200, 291, 150),
  names: rows(5, 64, 222, 270, 150),
  texts: 64,
  jobs: rows(6, 64, 1250, 291, 260),
  mail: {x: 64, y: 3200, width: 268, height: 44},
};

const LAYOUTS = {
  ordinateur: layout,
  'ordinateur, adresse courte': {...layout, mail: {...layout.mail, width: 560}},
  téléphone: phone,
};

type Point = [x: number, y: number];

/** Les points d'un tracé `M`, `L`, `C`, échantillonnés comme le navigateur les dessine. */
function points({d}: Segment): Point[] {
  const all: Point[] = [];
  for (const [, command, rest] of d.matchAll(/([MLC])([^MLC]+)/g)) {
    const numbers = rest!.trim().split(' ').map(Number);
    if (!numbers.every(Number.isFinite)) throw new Error(`Tracé illisible : ${d}`);
    if (command !== 'C') {
      all.push([numbers[0]!, numbers[1]!]);
      continue;
    }
    const start = all.at(-1)!;
    for (let i = 1; i <= 40; i++) {
      const t = i / 40;
      const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3];
      const along = (axis: 0 | 1) =>
        [start[axis], numbers[axis]!, numbers[2 + axis]!, numbers[4 + axis]!].reduce(
          (sum, value, index) => sum + value * weights[index]!,
          0,
        );
      all.push([along(0), along(1)]);
    }
  }
  return all;
}

/** Un fil entre par le bord droit de l'écran : chaque entrée commence une nouvelle suite. */
function threads(of: ThreadLayout): Segment[][] {
  const all: Segment[][] = [];
  for (const segment of threadSegments(of)) {
    if (points(segment)[0]![0] > of.width) all.push([]);
    all.at(-1)!.push(segment);
  }
  return all;
}

const distance = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(ax - bx, ay - by);

describe('segmentProgress', () => {
  const segment = {from: 100, to: 200} as Segment;

  it('va de 0 à 1 quand la pointe traverse le tronçon', () => {
    expect(segmentProgress(segment, 150)).toBe(0.5);
    expect(segmentProgress(segment, 90)).toBe(0);
    expect(segmentProgress(segment, 100)).toBe(0);
    expect(segmentProgress(segment, 200)).toBe(1);
    expect(segmentProgress(segment, 4000)).toBe(1);
  });

  it('est complet quand rien ne bouge', () => {
    expect(segmentProgress(segment, Infinity)).toBe(1);
  });
});

describe('threadSegments', () => {
  it('avance toujours', () => {
    for (const of of Object.values(LAYOUTS)) {
      expect(threadSegments(of).every(({from, to}) => to > from)).toBe(true);
    }
  });

  it('relie la méthode au contact même sans aucun poste', () => {
    const segments = threadSegments({...layout, jobs: []});
    expect(segments.length).toBeGreaterThan(0);
    expect(segments).toEqual(threadSegments(layout));
  });

  it.each(Object.entries(LAYOUTS))('cinq faisceaux, en petits tronçons : %s', (_, of) => {
    const all = threads(of);
    expect(all).toHaveLength(of.phone ? 20 : 35);
    expect(all.filter((thread) => thread.some(({lead}) => lead))).toHaveLength(5);
    // Vingt pour le nœud : seul celui où passe la pointe est repeint.
    for (const thread of all) expect(thread.length).toBeGreaterThanOrEqual(21);
  });

  it.each(Object.entries(LAYOUTS))('chaque fil est d’un seul tenant : %s', (_, of) => {
    for (const thread of threads(of)) {
      for (const [index, segment] of thread.slice(1).entries()) {
        const before = thread[index]!;
        expect(distance(points(before).at(-1)!, points(segment)[0]!)).toBeLessThan(0.2);
        expect(segment.from).toBeCloseTo(before.to, 5);
      }
    }
  });

  it.each(Object.entries(LAYOUTS))(
    'emmêlé à la première étape, droit à la dernière : %s',
    (_, of) => {
      const all = threads(of).flat().flatMap(points);
      const spread = (from: number, to: number) => {
        const xs = all.filter(([, y]) => y > from && y < to).map(([x]) => x);
        return Math.max(...xs) - Math.min(...xs);
      };
      const [first, last] = [of.steps[0]!, of.steps[4]!];
      expect(spread(first.y, first.y + first.height)).toBeGreaterThan(of.phone ? 35 : 180);
      // Au milieu de la dernière : cinq faisceaux, à 5 px l'un de l'autre.
      const calm = last.y + last.height / 2;
      expect(spread(calm - 1, calm + 1)).toBeCloseTo(20, 0);
    },
  );

  it.each(Object.entries(LAYOUTS))(
    'cinq fils soulignent l’adresse, sans la traverser : %s',
    (_, of) => {
      const {x, y, width, height} = of.mail;
      for (const thread of threads(of).filter((all) => all.some(({lead}) => lead))) {
        const path = points(thread.at(-1)!);
        const line = path.slice(-2);
        const ends = line.map(([at]) => at).sort((a, b) => a - b);
        expect(ends[0]).toBeCloseTo(x, 0);
        expect(ends[1]! - (x + width)).toBeGreaterThan(-60);
        for (const [, at] of line) expect(at).toBeCloseTo(y + height - 2, 0);
        const inside = thread
          .flatMap(points)
          .filter(([px, py]) => px > x - 2 && px < x + width + 2 && py > y && py < y + height - 14);
        expect(inside).toEqual([]);
      }
    },
  );

  it('des noms agrandis réduisent le nœud, qui ne passe jamais sur eux', () => {
    const names = layout.names.map((name) => ({...name, width: 690, height: 70}));
    const at = (of: ThreadLayout) => {
      const {x, y, width, height} = of.names[0]!;
      const xs = threads(of)
        .flat()
        .flatMap(points)
        .filter(([, py]) => py > y && py < y + height)
        .map(([px]) => px);
      return Math.min(...xs) - x - width;
    };
    expect(at({...layout, names: rows(5, 58, 440, 250, 181)})).toBeGreaterThan(200);
    expect(at({...layout, names})).toBeGreaterThan(10);
    expect(at({...layout, names})).toBeLessThan(60);
  });

  it('sur téléphone, il reste dans la marge, à gauche du texte', () => {
    const below = threads(phone)
      .flatMap((thread) => thread.slice(1))
      .flatMap(points)
      .filter(([, y]) => y > phone.steps[0]!.y && y < phone.mail.y);
    expect(Math.min(...below.map(([x]) => x))).toBeGreaterThan(0);
    expect(Math.max(...below.map(([x]) => x))).toBeLessThan(phone.names[0]!.x);
  });
});

describe('threadNodes', () => {
  it('un nœud par poste, à sa hauteur, sur le fil', () => {
    for (const of of [layout, phone]) {
      const nodes = threadNodes(of);
      expect(nodes).toHaveLength(6);
      // Le fil du milieu, là où il descend tout droit le long du parcours.
      const middle = threads(of).find((all) => all[0]!.lead && all[0]!.tone === 'edge')!;
      const straight = points(middle.at(-2)!);
      expect(straight).toHaveLength(2);
      for (const [index, {x, y, radius}] of nodes.entries()) {
        const {y: top, height} = of.jobs[index]!;
        expect(y - radius).toBeGreaterThan(top);
        expect(y + radius).toBeLessThan(top + height);
        for (const [at] of straight) expect(x).toBeCloseTo(at, 0);
      }
    }
    expect(threadNodes({...layout, jobs: []})).toEqual([]);
  });
});
