import {describe, expect, it} from 'vitest';
import {
  BOX_HEIGHT,
  layoutDiagram,
  TEXT_SIZES,
  type DiagramLink,
  type DiagramNode,
  type DiagramPlan,
} from '@/modules/case-study/diagram-layout';
import {DIAGRAMS} from '@/modules/case-study/studies/issuesync-diagrams';

/** Départ et arrivée d'un tracé « M x y C … x y ». */
function ends(path: string) {
  const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return {from: numbers.slice(0, 2), to: numbers.slice(-2)};
}

const nodes: Record<string, DiagramNode> = {
  a: {title: 'a'},
  b: {title: 'b', decision: true},
  c: {title: 'c'},
  d: {title: 'd'},
};
const links: DiagramLink[] = [
  ['a', 'b'],
  ['b', 'c'],
  ['b', 'd'],
];
const wide: DiagramPlan = {
  width: 900,
  height: 300,
  boxes: {a: [0, 0, 200], b: [300, 0, 200], c: [300, 200, 200], d: [600, 0, 200]},
};
const tall: DiagramPlan = {
  width: 300,
  height: 500,
  boxes: {a: [50, 0, 200], b: [50, 150, 200], c: [0, 300, 140], d: [160, 300, 140]},
};

describe('tracé d’un schéma', () => {
  it('un lien est un faisceau de trois fils, de bord à bord', () => {
    const [first] = layoutDiagram(wide, nodes, links).links;
    expect(first!.paths.map(ends)).toEqual([
      {from: [200, 34], to: [300, 34]},
      {from: [200, 39], to: [300, 39]},
      {from: [200, 44], to: [300, 44]},
    ]);
  });

  it('à côté, il part par le côté ; dessous, par le bas', () => {
    const middle = (plan: DiagramPlan) =>
      layoutDiagram(plan, nodes, links).links.map(({paths}) => ends(paths[1]!));
    expect(middle(wide)).toEqual([
      {from: [200, 39], to: [300, 39]},
      {from: [400, 78], to: [400, 200]},
      {from: [500, 39], to: [600, 39]},
    ]);
  });

  it('une décision écarte ses sorties quand elles partent du même côté', () => {
    const [, left, right] = layoutDiagram(tall, nodes, links).links.map(({paths}) =>
      ends(paths[1]!),
    );
    expect(left).toEqual({from: [100, 228], to: [70, 300]});
    expect(right).toEqual({from: [200, 228], to: [230, 300]});
  });

  it('un lien vers une boîte placée avant la sienne part du bon bord', () => {
    const plan = {...wide, boxes: {...wide.boxes, a: [600, 0, 200], b: [0, 0, 200]}} as DiagramPlan;
    const [back] = layoutDiagram(plan, nodes, [['a', 'b']]).links;
    expect(ends(back!.paths[1]!)).toEqual({from: [600, 39], to: [200, 39]});
    const [up] = layoutDiagram(wide, nodes, [['c', 'b']]).links;
    expect(ends(up!.paths[1]!)).toEqual({from: [400, 200], to: [400, 78]});
  });
});

describe('schémas d’IssueSync', () => {
  for (const locale of ['en', 'fr'] as const) {
    for (const [name, {label, nodes, links, ...plans}] of Object.entries(DIAGRAMS[locale])) {
      it(`${name} (${locale}) : même contenu dans les deux sens, et une vraie description`, () => {
        expect(Object.keys(plans.wide.boxes).sort()).toEqual(Object.keys(nodes).sort());
        expect(Object.keys(plans.tall.boxes).sort()).toEqual(Object.keys(nodes).sort());
        for (const id of links.flat()) expect(nodes).toHaveProperty([id]);
        expect(label.length).toBeGreaterThan(40);
        // Un seul trait acide au plus : le point de décision.
        expect(Object.values(nodes).filter(({decision}) => decision).length).toBeLessThanOrEqual(1);
      });

      for (const way of ['wide', 'tall'] as const) {
        it(`${name} (${locale}, ${way}) : tout tient, rien ne se chevauche`, () => {
          const plan = plans[way];
          const {boxes} = layoutDiagram(plan, nodes, links);
          const {title, note} = TEXT_SIZES[way];
          // IBM Plex Mono : chaque signe occupe 0,6 cadratin.
          const length = (text: string, size: number) => [...text].length * size * 0.6;

          for (const box of boxes) {
            expect(box.x).toBeGreaterThanOrEqual(1);
            expect(box.x + box.width).toBeLessThanOrEqual(plan.width - 1);
            expect(box.y + BOX_HEIGHT).toBeLessThanOrEqual(plan.height - 1);
            const widest = Math.max(
              length(box.node.title, title),
              length(box.node.note ?? '', note),
            );
            expect(widest, box.id).toBeLessThanOrEqual(box.width - 12);
            for (const other of boxes) {
              if (other === box) continue;
              const apart =
                box.x + box.width < other.x ||
                other.x + other.width < box.x ||
                box.y + BOX_HEIGHT < other.y ||
                other.y + BOX_HEIGHT < box.y;
              expect(apart, `${box.id} et ${other.id}`).toBe(true);
            }
          }
          for (const [x, y, text] of plan.notes ?? []) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x + length(text, note), text).toBeLessThanOrEqual(plan.width);
            expect(y - note * 0.75, text).toBeGreaterThanOrEqual(0);
          }
        });
      }
    }
  }
});
