import type {Job} from '@/content/types';

/** Place d'un poste entre le début du parcours, 0, et aujourd'hui, 1. */
export interface JobScale {
  company: string;
  start: number;
  /** `null` : poste en cours. */
  end: number | null;
}

const MONTH = 1 / 12;
/** Au-delà, le repère d'une année toucherait le bord droit. */
const LAST_MARK = 0.95;

/** Le premier jour d'un mois, en années : '2024-07' donne 2024,5. */
function yearOf(month: Job['from']): number {
  const [year, number] = month.split('-').map(Number);
  return year! + (number! - 1) * MONTH;
}

/** Convertit une date en place sur l'échelle, qui va du premier poste à aujourd'hui. */
function scaleOf(jobs: Job[], now: Date) {
  const first = Math.min(...jobs.map(({from}) => yearOf(from)));
  const today = now.getUTCFullYear() + (now.getUTCMonth() + (now.getUTCDate() - 1) / 31) * MONTH;
  const length = Math.max(today - first, MONTH);
  return {first, at: (year: number) => Math.min(1, Math.max(0, (year - first) / length))};
}

/** Dans l'ordre reçu. Un poste dure jusqu'à la fin de son dernier mois. */
export function careerScale(jobs: Job[], now: Date): JobScale[] {
  const {at} = scaleOf(jobs, now);
  return jobs.map(({company, from, to}) => ({
    company,
    start: at(yearOf(from)),
    end: to ? at(yearOf(to) + MONTH) : null,
  }));
}

/** Le 1er janvier de chaque année traversée. */
export function yearMarks(jobs: Job[], now: Date): {year: number; at: number}[] {
  const {first, at} = scaleOf(jobs, now);
  const marks = [];
  for (let year = Math.ceil(first); at(year) < LAST_MARK; year++) marks.push({year, at: at(year)});
  return marks;
}
