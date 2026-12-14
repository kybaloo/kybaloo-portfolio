import {afterEach, describe, expect, it, vi} from 'vitest';
import {JOBS} from '@/content/career';
import {DOMAINS} from '@/content/domains';
import {PROJECTS} from '@/content/projects';
import type {Domain, Job, Project} from '@/content/types';
import {contentErrors, domainErrors} from '@/content/validate';

// `prebuild` lance ce fichier : il vérifie des règles, jamais l'état du jour.
// Publier un projet ou un poste ne doit pas arrêter la construction.

// `server-only` lève toujours dans Vitest : voir tests/unit/sanity-env.test.ts.
vi.mock('server-only', () => ({}));

const text = (en: string, fr = en) => ({en, fr});

const valid: Project = {
  slug: 'issuesync',
  name: 'IssueSync',
  status: 'published',
  category: 'software',
  tagline: text('tagline'),
  lead: text('lead'),
  context: text('context'),
  problem: text('problem'),
  solution: text('solution'),
  role: text('role'),
  stack: ['Node.js'],
  links: {source: 'https://example.com'},
};

const job: Job = {
  company: 'Alpha',
  status: 'published',
  from: '2021-06',
  role: text('role'),
  facts: {en: ['fact'], fr: ['fait']},
};

const domain: Domain = {
  id: 'software',
  name: text('name'),
  line: text('line'),
  problem: text('problem'),
  action: text('action'),
  tools: {en: [], fr: []},
  seen: [],
};

type Content = {projects?: Project[]; jobs?: Job[]; domains?: Domain[]};

/** Recharge `@/content` sur d'autres contenus, avec ou sans brouillons. */
async function load(drafts: 'avec' | 'sans', {projects = [], jobs = [], domains = []}: Content) {
  // Sur Vercel, ces variables ont déjà une valeur pendant `prebuild`.
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL_ENV', undefined);
  vi.stubEnv('SHOW_DRAFTS', drafts === 'avec' ? '1' : undefined);
  vi.resetModules();
  vi.doMock('@/content/projects', () => ({PROJECTS: projects}));
  vi.doMock('@/content/career', () => ({JOBS: jobs}));
  vi.doMock('@/content/domains', () => ({DOMAINS: domains}));
  return import('@/content');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('@/content/projects');
  vi.doUnmock('@/content/career');
  vi.doUnmock('@/content/domains');
  vi.resetModules();
});

describe('brouillons', () => {
  it('ne sont visibles que hors production', async () => {
    const {draftsVisible} = await import('@/content');
    expect(draftsVisible({NODE_ENV: 'production'})).toBe(false);
    expect(
      draftsVisible({NODE_ENV: 'production', VERCEL_ENV: 'production', SHOW_DRAFTS: '1'}),
    ).toBe(false);
    expect(draftsVisible({NODE_ENV: 'production', VERCEL_ENV: 'preview'})).toBe(true);
    expect(draftsVisible({NODE_ENV: 'production', SHOW_DRAFTS: '1'})).toBe(true);
    expect(draftsVisible({NODE_ENV: 'production', SHOW_DRAFTS: '0'})).toBe(false);
    expect(draftsVisible({NODE_ENV: 'development'})).toBe(true);
  });
});

describe('règles des projets', () => {
  it('refuse un lien vide ou « # », même dans un brouillon', () => {
    expect(contentErrors([{...valid, links: {source: '#'}}])).toEqual([
      'issuesync : lien « source » vide ou « # »',
    ]);
    expect(contentErrors([{...valid, status: 'draft', links: {live: {url: ' '}}}])).toEqual([
      'issuesync : lien « live » vide ou « # »',
    ]);
  });

  it('refuse un texte publié qui manque dans une langue', () => {
    expect(contentErrors([{...valid, lead: {en: 'x', fr: ' '}}])).toEqual([
      'issuesync : « lead » manque en fr',
    ]);
    expect(contentErrors([{...valid, contributions: {en: ['x', ''], fr: ['x']}}])).toEqual([
      'issuesync : « contributions » manque en en',
    ]);
    expect(contentErrors([{...valid, contributions: {en: ['x'], fr: []}}])).toEqual([
      'issuesync : « contributions » manque en fr',
    ]);
    const live = {url: 'https://example.com', label: text('View', '')};
    expect(contentErrors([{...valid, links: {live}}])).toEqual([
      'issuesync : « links.live.label » manque en fr',
    ]);
  });

  it('refuse une mise en avant sans problème, solution ou rôle', () => {
    expect(contentErrors([{...valid, featured: 1, problem: undefined}])).toEqual([
      'issuesync : mis en avant sans « problem »',
    ]);
    expect(
      contentErrors([{...valid, featured: 1, solution: undefined, role: undefined}]),
    ).toHaveLength(2);
    expect(contentErrors([{...valid, problem: undefined}])).toEqual([]);
  });

  it('refuse un projet publié qui ne dit pas son cadre', () => {
    // Professionnel, client, personnel ou preuve de concept : le visiteur doit le savoir.
    expect(contentErrors([{...valid, context: undefined}])).toEqual([
      'issuesync : publié sans « context »',
    ]);
    expect(contentErrors([{...valid, status: 'draft', context: undefined}])).toEqual([]);
  });

  it('laisse un brouillon incomplet', () => {
    expect(contentErrors([{...valid, status: 'draft', role: undefined}])).toEqual([]);
    expect(contentErrors([{...valid, status: 'draft', featured: 1, role: undefined}])).toEqual([]);
    expect(contentErrors([{...valid, status: 'draft', lead: text('x', '')}])).toEqual([]);
  });

  it('arrêtent le chargement du contenu, donc la construction', async () => {
    await expect(load('sans', {projects: [{...valid, links: {source: '#'}}]})).rejects.toThrow(
      'issuesync : lien « source » vide ou « # »',
    );
  });
});

describe('règles des exemples de domaine', () => {
  const check = (example: Domain['seen'][number]) =>
    domainErrors([{...domain, seen: [example]}], [valid], [job]);

  it('accepte un projet ou une entreprise connus, même en brouillon', () => {
    expect(check({project: 'issuesync'})).toEqual([]);
    expect(check({company: 'Alpha', text: text('Reports')})).toEqual([]);
    const drafts = [{...valid, status: 'draft' as const}];
    expect(domainErrors([{...domain, seen: [{project: 'issuesync'}]}], drafts, [])).toEqual([]);
  });

  it('refuse un exemple sans projet ni entreprise', () => {
    expect(check({text: text('Reports, Alpha')})).toEqual([
      'software : exemple sans « project » ni « company »',
    ]);
  });

  it('refuse un projet ou une entreprise inconnus, à la lettre près', () => {
    expect(check({project: 'IssueSync'})).toEqual(['software : projet « IssueSync » inconnu']);
    expect(check({company: 'alpha'})).toEqual(['software : entreprise « alpha » inconnue']);
    expect(check({project: 'issuesync', company: ''})).toEqual([
      'software : entreprise «  » inconnue',
    ]);
  });

  it('arrêtent le chargement du contenu, donc la construction', async () => {
    const domains = [{...domain, seen: [{company: 'Alfa'}]}];
    await expect(load('sans', {jobs: [job], domains})).rejects.toThrow(
      'software : entreprise « Alfa » inconnue',
    );
  });
});

describe('contenu du site', () => {
  it('respecte les règles des projets', () => {
    expect(contentErrors(PROJECTS)).toEqual([]);
  });

  it('donne à chaque projet sa propre adresse', () => {
    const slugs = PROJECTS.map(({slug}) => slug);
    expect(slugs.filter((slug, i) => slugs.indexOf(slug) !== i)).toEqual([]);
  });

  it('ne laisse aucun texte vide dans le parcours et les domaines', () => {
    expect(JSON.stringify([JOBS, DOMAINS])).not.toMatch(/"\s*"/);
  });

  it('écrit les dates des postes en AAAA-MM, dans l’ordre', () => {
    for (const {company, from, to = '9999-12'} of JOBS) {
      expect([from, to], company).toEqual([from, to].sort());
      for (const date of [from, to]) expect(date, company).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    }
  });

  it('a les cinq domaines, dans l’ordre de l’accueil', () => {
    expect(DOMAINS.map(({id}) => id)).toEqual([
      'strategy',
      'architecture',
      'software',
      'data',
      'infrastructure',
    ]);
  });

  it('relie chaque exemple de domaine à un projet ou une entreprise connus', () => {
    expect(domainErrors(DOMAINS, PROJECTS, JOBS)).toEqual([]);
  });

  it('peut passer du serveur à un composant client', () => {
    const content = [PROJECTS, JOBS, DOMAINS];
    expect(JSON.parse(JSON.stringify(content))).toEqual(content);
  });
});

describe('lecture des projets', () => {
  const projects: Project[] = [
    {...valid, slug: 'a', category: 'software', featured: 2},
    {...valid, slug: 'b', category: 'finance', status: 'draft', featured: 1},
    {...valid, slug: 'c', category: 'platforms'},
    {...valid, slug: 'd', category: 'software', featured: 3},
  ];
  const slugs = (list: Project[]) => list.map(({slug}) => slug);

  it('retire les brouillons', async () => {
    const content = await load('sans', {projects});
    expect(slugs(content.getProjects())).toEqual(['a', 'c', 'd']);
    expect(slugs(content.getFeaturedProjects())).toEqual(['a', 'd']);
    expect(content.getProject('b')).toBeUndefined();
    expect(content.getProject('c')?.slug).toBe('c');
    expect(content.getCategories()).toEqual(['platforms', 'software']);
  });

  it('les montre quand ils sont demandés, en avant selon leur rang', async () => {
    const content = await load('avec', {projects});
    expect(slugs(content.getProjects())).toEqual(['a', 'b', 'c', 'd']);
    expect(slugs(content.getFeaturedProjects())).toEqual(['b', 'a', 'd']);
    expect(content.getProject('b')?.slug).toBe('b');
    expect(content.getCategories()).toEqual(['finance', 'platforms', 'software']);
  });

  it('enchaîne les projets visibles en boucle', async () => {
    const {getNextProject} = await load('sans', {projects});
    expect(getNextProject('a')?.slug).toBe('c');
    expect(getNextProject('d')?.slug).toBe('a');
    expect(getNextProject('b')).toBeUndefined();
    expect(getNextProject('inconnu')).toBeUndefined();
  });

  it('ne propose pas un projet à la suite de lui-même', async () => {
    const {getNextProject} = await load('sans', {projects: projects.slice(0, 2)});
    expect(getNextProject('a')).toBeUndefined();
  });
});

describe('lecture du parcours', () => {
  const jobs: Job[] = [
    {...job, company: 'Alpha', from: '2025-12', to: '2026-11'},
    // Une mission de deux mois, pendant le poste précédent : elle ne passe pas devant lui.
    {...job, company: 'Beta', from: '2026-07', to: '2026-08'},
    {...job, company: 'Gamma', from: '2024-05', to: '2024-11', status: 'draft'},
    {...job, company: 'Delta', from: '2021-06'},
  ];

  it('suit l’ordre du fichier, sans les brouillons', async () => {
    const companies = (await load('sans', {jobs})).getCareer().map(({company}) => company);
    expect(companies).toEqual(['Alpha', 'Beta', 'Delta']);
  });

  it('montre les brouillons quand ils sont demandés', async () => {
    const companies = (await load('avec', {jobs})).getCareer().map(({company}) => company);
    expect(companies).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta']);
  });
});

describe('lecture des domaines', () => {
  const content: Content = {
    projects: [
      {...valid, slug: 'ouvert', name: 'Ouvert'},
      {...valid, slug: 'secret', name: 'Secret', status: 'draft'},
    ],
    jobs: [
      {...job, company: 'Alpha'},
      {...job, company: 'Beta', status: 'draft'},
    ],
    domains: [
      {
        ...domain,
        seen: [
          {project: 'ouvert'},
          {project: 'secret'},
          {company: 'Alpha', text: text('Reports')},
          // Le nom n'est pas dans la phrase : seule la clé compte.
          {company: 'Beta', text: text('Reports')},
          {project: 'ouvert', company: 'Beta'},
        ],
      },
    ],
  };

  it('retire un exemple qui cite un projet ou un poste en brouillon', async () => {
    const [first] = (await load('sans', content)).getDomains();
    expect(first?.seen).toEqual([{project: 'ouvert'}, {company: 'Alpha', text: text('Reports')}]);
  });

  it('garde tous les exemples quand les brouillons sont demandés', async () => {
    const [first] = (await load('avec', content)).getDomains();
    expect(first?.seen).toHaveLength(5);
  });
});
