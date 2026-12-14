import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {PALETTE} from '@/fil/palette';
import {ribbonShape, ribbonSvg, ribbonUrl, SHAPES} from '@/fil/ribbon';
import {RibbonImage} from '@/fil/ribbon-image';

vi.mock('server-only', () => ({}));

const opts = {width: 1600, height: 560, threads: 40};

/** Segments d'un tracé, « x y>x y », pour comparer des calques. */
function segments(svg: string): string[] {
  const out: string[] = [];
  for (const [, d] of svg.matchAll(/ d="([^"]+)"/g)) {
    for (const run of d!.split('M').filter(Boolean)) {
      const nums = run
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      for (let i = 2; i + 1 < nums.length; i += 2)
        out.push(`${nums[i - 2]} ${nums[i - 1]}>${nums[i]} ${nums[i + 1]}`);
    }
  }
  return out;
}

describe('ribbonSvg', () => {
  it('dessine toujours le même ruban pour un nom', () => {
    expect(ribbonSvg('IssueSync', opts)).toBe(ribbonSvg('IssueSync', opts));
    expect(ribbonSvg('IssueSync', opts)).not.toBe(ribbonSvg('SmartLoan', opts));
  });

  it('la couche de devant est plus légère que le ruban entier', () => {
    expect(ribbonSvg('IssueSync', {...opts, layer: 'front'}).length).toBeLessThan(
      ribbonSvg('IssueSync', opts).length,
    );
  });

  it('devant et derrière refont exactement le ruban, sans doublon', () => {
    const full = segments(ribbonSvg('IssueSync', opts));
    const front = segments(ribbonSvg('IssueSync', {...opts, layer: 'front'}));
    const back = segments(ribbonSvg('IssueSync', {...opts, layer: 'back'}));
    expect(front.length).toBeGreaterThan(0);
    expect(back.length).toBeGreaterThan(0);
    expect([...front, ...back].sort()).toEqual([...full].sort());
  });

  const opacities = (svg: string) =>
    [...svg.matchAll(/stroke-opacity="([\d.]+)"/g)].map((m) => Number(m[1]));

  it('la couche de devant compose son opacité, comme deux tracés superposés', () => {
    const full = new Set(opacities(ribbonSvg('IssueSync', opts)));
    const front = opacities(ribbonSvg('IssueSync', {...opts, layer: 'front'}));
    const back = opacities(ribbonSvg('IssueSync', {...opts, layer: 'back'}));
    for (const o of front) {
      expect(
        [...full].some((a) => Math.abs(o - (2 * a - a * a)) <= 0.011),
        String(o),
      ).toBe(true);
    }
    for (const o of back) expect(full.has(o), String(o)).toBe(true);
  });

  it('un gain explicite remplace celui du ton', () => {
    const base = Math.max(...opacities(ribbonSvg('x', {...opts, tone: 'forest'})));
    const dim = Math.max(...opacities(ribbonSvg('x', {...opts, tone: 'forest', gain: 0.4})));
    expect(dim).toBeLessThan(base);
  });

  it('ne produit ni NaN ni undefined, même pour des cas limites', () => {
    for (const name of ['x', '', 'Florentin Tchangai', 'é']) {
      expect(ribbonSvg(name, opts)).not.toMatch(/NaN|undefined/);
    }
    expect(ribbonSvg('x', {...opts, threads: 1})).not.toMatch(/NaN|undefined/);
  });

  it('arrondit les coordonnées à l’unité', () => {
    for (const [, d] of ribbonSvg('x', opts).matchAll(/ d="([^"]+)"/g)) {
      expect(d).toMatch(/^[ML\d\s-]+$/);
    }
  });

  it('pèse peu une fois compressé (accueil : 66 fils)', () => {
    const svg = ribbonSvg('accueil', {width: 1600, height: 900, threads: 66});
    expect(gzipSync(svg).length).toBeLessThan(26_000);
  });

  it('prend ses couleurs dans la palette, selon le ton', () => {
    const night = ribbonSvg('x', opts);
    const forest = ribbonSvg('x', {...opts, tone: 'forest'});
    expect(night).toContain(PALETTE.mint);
    expect(night).toContain(PALETTE.ribbonCore);
    expect(forest).toContain(PALETTE.mintLight);
    expect(forest).not.toContain(PALETTE.ribbonCore);
  });

  it('ne pose un fond que si on le demande, et jamais sur la couche de devant', () => {
    expect(ribbonSvg('x', opts)).not.toContain('<rect');
    expect(ribbonSvg('x', {...opts, background: true})).toContain(`<rect`);
    expect(ribbonSvg('x', {...opts, background: true, layer: 'front'})).not.toContain('<rect');
  });

  it('ne contient aucune couleur écrite en dur dans le code du dessin', () => {
    expect(readFileSync('src/fil/ribbon.ts', 'utf8')).not.toMatch(/#[0-9a-f]{6}\b/i);
  });
});

describe('noms de fichiers', () => {
  it('un seul schéma : nom, -foret, puis -arriere ou -avant', () => {
    expect(ribbonUrl('issuesync')).toBe('/fil/issuesync.svg');
    expect(ribbonUrl('issuesync', {tone: 'forest'})).toBe('/fil/issuesync-foret.svg');
    expect(ribbonUrl('accueil', {layer: 'back'})).toBe('/fil/accueil-arriere.svg');
    expect(ribbonUrl('accueil', {layer: 'front'})).toBe('/fil/accueil-avant.svg');
    expect(ribbonUrl('issuesync', {tone: 'forest', layer: 'front'})).toBe(
      '/fil/issuesync-foret-avant.svg',
    );
    expect(ribbonUrl('accueil', {phone: true})).toBe('/fil/accueil-tel.svg');
    expect(ribbonUrl('issuesync', {tone: 'forest', phone: true, layer: 'front'})).toBe(
      '/fil/issuesync-foret-tel-avant.svg',
    );
  });

  it('la forme se lit dans le nom', () => {
    expect(ribbonShape('accueil')).toBe('accueil');
    expect(ribbonShape('fin-about')).toBe('fin');
    expect(ribbonShape('issuesync-motif')).toBe('motif');
    expect(ribbonShape('issuesync-suite')).toBe('suite');
    expect(ribbonShape('issuesync')).toBe('page');
    expect(ribbonShape('domaine-data')).toBe('domaine');
  });
});

describe('formes', () => {
  it('la bande « projet suivant » fait 1600 x 520, amplitude 0,3', () => {
    expect(SHAPES.suite).toMatchObject({width: 1600, height: 520, amplitude: 0.3});
  });

  it('le pied de page garde le gain 0,7 de la maquette', () => {
    expect(SHAPES.fin.gain).toBe(0.7);
  });

  it('40 fils sous 820 px là où la maquette en change', () => {
    for (const shape of ['accueil', 'page', 'suite'] as const) {
      expect(SHAPES[shape].threads).toBe(66);
      expect(SHAPES[shape].phoneThreads).toBe(40);
    }
    expect('phoneThreads' in SHAPES.fin).toBe(false);
    expect('phoneThreads' in SHAPES.motif).toBe(false);
  });
});

describe('<RibbonImage>', () => {
  const html = (props: Parameters<typeof RibbonImage>[0]) =>
    renderToStaticMarkup(createElement(RibbonImage, props));

  it('est une image décorative aux dimensions connues', () => {
    const out = html({name: 'accueil', layer: 'front', className: 'x'});
    expect(out).toContain('src="/fil/accueil-avant.svg"');
    expect(out).toContain('alt=""');
    expect(out).toContain('width="1600"');
    expect(out).toContain('height="900"');
    expect(out).toContain('class="x"');
  });

  it('choisit seule la version téléphone, sans gêner la mise en page', () => {
    const out = html({name: 'issuesync', tone: 'forest', layer: 'front', className: 'x'});
    expect(out).toMatch(/^<picture style="display:contents">/);
    expect(out).toContain('media="(max-width: 819.98px)"');
    expect(out).toContain('srcSet="/fil/issuesync-foret-tel-avant.svg"');
    expect(out).toContain('src="/fil/issuesync-foret-avant.svg"');
    expect(out).toMatch(/<img [^>]*class="x"/);
  });

  it('n’a pas de version téléphone quand la maquette n’en a pas', () => {
    for (const name of ['fin-about', 'issuesync-motif']) {
      expect(html({name})).not.toMatch(/<picture|<source/);
    }
  });

  it('charge en différé par défaut, et suit loading et fetchPriority', () => {
    expect(html({name: 'accueil'})).toContain('loading="lazy"');
    const out = html({name: 'accueil', loading: 'eager', fetchPriority: 'high'});
    expect(out).toContain('loading="eager"');
    expect(out).toContain('fetchPriority="high"');
  });

  it('suit le ton', () => {
    expect(html({name: 'issuesync', tone: 'forest'})).toContain('/fil/issuesync-foret.svg');
  });
});

describe('route /fil/<nom>.svg', () => {
  const ask = async (file: string) => {
    const {GET} = await import('@/app/fil/[name]/route');
    return GET(new Request(`http://localhost/fil/${file}`), {
      params: Promise.resolve({name: file}),
    });
  };

  it('est entièrement statique', async () => {
    const route = await import('@/app/fil/[name]/route');
    expect(route.dynamicParams).toBe(false);
    const params = await route.generateStaticParams();
    const names = params.map((p: {name: string}) => p.name);
    expect(names).toContain('accueil.svg');
    expect(names).toContain('accueil-arriere.svg');
    expect(names).toContain('accueil-avant.svg');
    expect(names).toContain('issuesync.svg');
    expect(names).toContain('issuesync-foret.svg');
    expect(names).toContain('issuesync-foret-tel-avant.svg');
    expect(names).toContain('accueil-tel.svg');
    expect(names).toContain('issuesync-suite.svg');
    expect(names).not.toContain('fin-about-tel.svg');
    expect(names).not.toContain('issuesync-motif-tel.svg');
    expect(names).toContain('issuesync-motif.svg');
    expect(new Set(names).size).toBe(names.length);
  });

  it('sert chaque nom annoncé, en SVG, avec un cache long', async () => {
    const route = await import('@/app/fil/[name]/route');
    for (const {name} of await route.generateStaticParams()) {
      const response = await ask(name);
      expect(response.status, name).toBe(200);
      expect(response.headers.get('content-type'), name).toBe('image/svg+xml');
      expect(response.headers.get('cache-control'), name).toMatch(/max-age=\d{5,}/);
      expect(await response.text(), name).toMatch(/^<svg /);
    }
  });

  it.each([
    'inconnu.svg',
    'fin-about-tel.svg',
    'accueil',
    'accueil-foret-foret.svg',
    '../secret.svg',
  ])('répond 404 pour %s', async (file) => {
    expect((await ask(file)).status).toBe(404);
  });

  it('la version téléphone a 40 fils', async () => {
    const text = await (await ask('accueil-tel.svg')).text();
    expect(text.match(/<path /g)).toHaveLength(40);
  });

  it('sert les dessins de page en une seule version, et sans pourcentage ni valeur perdue', async () => {
    const route = await import('@/app/fil/[name]/route');
    const names = (await route.generateStaticParams()).map(({name}) => name);
    const drawings = names.filter((name) => /^(domaine-|tresse)/.test(name));
    expect(drawings).toEqual([
      'tresse.svg',
      'tresse-tel.svg',
      'domaine-strategy.svg',
      'domaine-architecture.svg',
      'domaine-software.svg',
      'domaine-data.svg',
      'domaine-infrastructure.svg',
    ]);
    for (const name of drawings) {
      const svg = await (await ask(name)).text();
      expect(svg, name).not.toMatch(/NaN|undefined|Infinity/);
      expect(gzipSync(svg).length, name).toBeLessThan(45_000);
    }
  });

  it('rend le même dessin que la fonction', async () => {
    const text = await (await ask('accueil-avant.svg')).text();
    expect(text).toBe(
      ribbonSvg('accueil', {
        width: 1600,
        height: 900,
        threads: 66,
        amplitude: 0.2,
        layer: 'front',
      }),
    );
  });
});

describe('catalogue', () => {
  const real = async () => {
    const {getProjects} = await import('@/content');
    return getProjects().map(({slug, name}) => ({slug, name}));
  };

  it('refuse un identifiant qui entre en collision avec le schéma', async () => {
    const {ribbonNames} = await import('@/fil/catalog');
    const projects = await real();
    expect(() => ribbonNames(projects)).not.toThrow();
    for (const slug of [
      'accueil',
      'about',
      'fin-nouveau',
      'domaine-nouveau',
      'tresse',
      'x-motif',
      'x-suite',
      'x-foret',
      'x-tel',
      'x-avant',
      'x-arriere',
      projects[0]!.slug,
    ]) {
      expect(() => ribbonNames([...projects, {slug, name: 'Fabriqué'}]), slug).toThrow(slug);
    }
  });
});

describe('rubans de brouillons', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const files = async (env: 'production' | 'development') => {
    vi.stubEnv('NODE_ENV', env);
    vi.stubEnv('VERCEL_ENV', env === 'production' ? 'production' : undefined);
    vi.resetModules();
    const {PROJECTS} = await import('@/content/projects');
    const {ribbonFiles} = await import('@/fil/catalog');
    return {PROJECTS, names: [...ribbonFiles().keys()]};
  };

  it('en production, aucun brouillon n’a de ruban, un projet publié si', async () => {
    const {PROJECTS, names} = await files('production');
    const drafts = PROJECTS.filter((p) => p.status === 'draft');
    expect(drafts.length).toBeGreaterThan(0);
    for (const {slug} of drafts) {
      expect(names.filter((n) => n.startsWith(`${slug}.`) || n.startsWith(`${slug}-`))).toEqual([]);
    }
    expect(names).toContain('issuesync.svg');
  });

  it('hors production, ils en ont un', async () => {
    const {PROJECTS, names} = await files('development');
    for (const {slug} of PROJECTS) expect(names).toContain(`${slug}.svg`);
  });
});
