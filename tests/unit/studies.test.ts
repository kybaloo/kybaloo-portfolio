import {describe, expect, it, vi} from 'vitest';
import {sectionOf} from '@/components/layout/nav-link';
import {PROJECTS} from '@/content/projects';
import {hasStudy} from '@/modules/case-study/has-study';
import {posterEms} from '@/modules/case-study/poster';
import {STUDIES} from '@/modules/case-study/studies';

vi.mock('server-only', () => ({}));

describe('registre des études', () => {
  it('chaque étude désigne un projet connu : une faute de frappe la cacherait', () => {
    const slugs = PROJECTS.map(({slug}) => slug);
    expect(Object.keys(STUDIES).filter((slug) => !slugs.includes(slug))).toEqual([]);
  });

  it('répond par oui ou par non', () => {
    expect(hasStudy('issuesync')).toBe(true);
    for (const slug of ['univ-check', 'inconnu', 'constructor', '']) {
      expect(hasStudy(slug), slug).toBe(false);
    }
  });
});

describe('nom en affiche', () => {
  it('sa largeur est estimée au-dessus de la réalité, de 5 % au plus', () => {
    // Mesurées dans Chrome, en cadratins : Archivo 800, largeur 104 %, approche -0,055 em.
    for (const [name, real] of [
      ['IssueSync', 4.94],
      ['SmartLoan', 5.259],
      ['Univ-Check', 5.489],
      ['Expo MIT 2023', 6.968],
      ['VA-Hire', 3.611],
      ['Sapientia', 4.449],
      ['CodArena', 4.773],
      ['SYNERGY', 4.982],
      ['DjaiFlow', 4.079],
      ['FACAM Conseil', 7.272],
      ['Hybrid Cloud AI', 7.171],
      ['RAROC', 3.681],
      ['FACAM Collaboration', 10.058],
      ['Carlos Attivi', 5.649],
    ] as const) {
      expect(posterEms(name), name).toBeGreaterThanOrEqual(real);
      expect(posterEms(name), name).toBeLessThan(real * 1.05);
    }
  });
});

describe('lien de navigation', () => {
  it('distingue la page elle-même de sa section', () => {
    for (const [pathname, href, expected] of [
      ['/work', '/work', 'page'],
      ['/work/issuesync', '/work', 'true'],
      ['/work/issuesync', '/', undefined],
      ['/work/issuesync', '/about', undefined],
      ['/', '/', 'page'],
      ['/workshop', '/work', undefined],
    ] as const) {
      expect(sectionOf(pathname, href), `${pathname} et ${href}`).toBe(expected);
    }
  });
});
