import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {describe, expect, it, vi} from 'vitest';
import {PALETTE} from '@/fil/palette';
import {ribbonShape, ribbonSvg, ribbonUrl} from '@/fil/ribbon';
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
    expect(ribbonSvg('IssueSync', {...opts, frontOnly: true}).length).toBeLessThan(
      ribbonSvg('IssueSync', opts).length,
    );
  });

  it('devant et derrière refont exactement le ruban, sans doublon', () => {
    const full = segments(ribbonSvg('IssueSync', opts));
    const front = segments(ribbonSvg('IssueSync', {...opts, frontOnly: true}));
    const back = segments(ribbonSvg('IssueSync', {...opts, backOnly: true}));
    expect(front.length).toBeGreaterThan(0);
    expect(back.length).toBeGreaterThan(0);
    expect([...front, ...back].sort()).toEqual([...full].sort());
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
    expect(ribbonSvg('x', {...opts, background: true, frontOnly: true})).not.toContain('<rect');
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
  });

  it('la forme se lit dans le nom', () => {
    expect(ribbonShape('accueil')).toBe('accueil');
    expect(ribbonShape('fin-about')).toBe('fin');
    expect(ribbonShape('issuesync-motif')).toBe('motif');
    expect(ribbonShape('issuesync')).toBe('page');
    expect(ribbonShape('domaine-data')).toBe('page');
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

  it.each(['inconnu.svg', 'accueil', 'accueil-foret-foret.svg', '../secret.svg'])(
    'répond 404 pour %s',
    async (file) => {
      expect((await ask(file)).status).toBe(404);
    },
  );

  it('rend le même dessin que la fonction', async () => {
    const text = await (await ask('accueil-avant.svg')).text();
    expect(text).toBe(
      ribbonSvg('accueil', {
        width: 1600,
        height: 900,
        threads: 66,
        amplitude: 0.2,
        frontOnly: true,
      }),
    );
  });
});
