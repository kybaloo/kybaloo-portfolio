import {describe, expect, it} from 'vitest';
import type {Job} from '@/content/types';
import {careerScale, yearMarks} from '@/modules/about/career-scale';

const now = new Date('2026-12-12');
const jobs = (...periods: Pick<Job, 'from' | 'to'>[]) => periods as Job[];

describe('échelle du parcours', () => {
  it('va du premier poste à aujourd’hui', () => {
    const scale = careerScale(jobs({from: '2024-11'}, {from: '2022-07', to: '2024-03'}), now);
    expect(scale[1]!.start).toBe(0);
    expect(scale[0]!.end).toBeNull(); // poste en cours : sort de l'écran
    expect(scale.every((j) => j.start >= 0 && (j.end ?? 1) <= 1)).toBe(true);
  });

  it('compte le dernier mois en entier : un poste d’un mois a une longueur', () => {
    const [, short] = careerScale(
      jobs({from: '2021-01'}, {from: '2023-05', to: '2023-05'}),
      new Date('2025-01-01'),
    );
    expect(short!.end! - short!.start).toBeCloseTo(1 / 48);
  });

  it('reste entre 0 et 1 quand un poste finit ce mois-ci, ou commence plus tard', () => {
    const scale = careerScale(
      jobs({from: '2021-06', to: '2026-12'}, {from: '2027-02'}, {from: '2027-02', to: '2027-05'}),
      now,
    );
    expect(scale.map(({start, end}) => [start, end])).toEqual([
      [0, 1],
      [1, null],
      [1, 1],
    ]);
  });

  it('un premier poste commencé ce mois-ci ne divise pas par zéro', () => {
    expect(careerScale(jobs({from: '2026-12'}), new Date('2026-12-01'))[0]!.start).toBe(0);
  });

  it('la droite suit la date du jour', () => {
    const career = jobs({from: '2021-06'}, {from: '2024-06'});
    expect(careerScale(career, new Date('2027-06-01'))[1]!.start).toBeCloseTo(0.5);
    expect(careerScale(career, new Date('2030-06-01'))[1]!.start).toBeCloseTo(1 / 3);
  });
});

describe('repères des années', () => {
  it('une par janvier, sans celle qui toucherait le bord droit', () => {
    const career = jobs({from: '2021-06'});
    const years = (date: string) => yearMarks(career, new Date(date)).map(({year}) => year);
    expect(years('2026-12-12')).toEqual([2022, 2023, 2024, 2025, 2026]);
    expect(years('2027-02-01')).toEqual([2022, 2023, 2024, 2025, 2026]);
    expect(years('2027-12-01')).toEqual([2022, 2023, 2024, 2025, 2026, 2027]);
  });
});
