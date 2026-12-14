import {readdirSync, readFileSync} from 'node:fs';
import {join, sep} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {PALETTE} from '@/fil/palette';
import {SHARE_COLORS} from '@/lib/share-image';

// `server-only` lève toujours dans Vitest : voir tests/unit/sanity-env.test.ts.
vi.mock('server-only', () => ({}));

const root = new URL('../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

const css = read('src/styles/globals.css');
const roots = [...css.matchAll(/^:root\s*\{([\s\S]*?)^\}/gm)].map((m) => m[1]!);

/** Valeur d'une variable de `:root`, en suivant les renvois `var(--…)`. */
function token(name: string): string {
  const value = roots[0]?.match(new RegExp(`^\\s*--${name}:\\s*([^;]+);`, 'm'))?.[1]?.trim();
  if (!value) throw new Error(`--${name} n’est pas déclarée dans :root`);
  const alias = value.match(/^var\(--([\w-]+)\)$/)?.[1];
  return alias ? token(alias) : value;
}

type Rgba = [r: number, g: number, b: number, a: number];

function rgba(color: string): Rgba {
  const hex = color.match(/^#([0-9a-f]{6})$/i)?.[1];
  if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(1) as Rgba;
  const parts = color.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/);
  if (parts) return parts.slice(1).map(Number) as Rgba;
  throw new Error(`Couleur illisible : ${color}`);
}

function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG. Un texte translucide est d'abord fondu avec son support. */
function contrast(text: string, surface: string): number {
  const below = rgba(surface);
  const [r, g, b, alpha] = rgba(text);
  const seen = [r, g, b].map((v, i) => v * alpha + below[i]! * (1 - alpha));
  const [light, dark] = [luminance(seen), luminance(below.slice(0, 3))].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

const sources = readdirSync(new URL('src/', root), {recursive: true})
  .map((file) => join('src', String(file)).split(sep).join('/'))
  .filter((file) => /\.(tsx?|css)$/.test(file));

const filesMatching = (pattern: RegExp, files = sources) =>
  files.filter((file) => pattern.test(read(file)));

describe('palette', () => {
  it.each([
    ['background', '#101512'],
    ['card', '#171F1A'],
    ['popover', '#202B24'],
    ['muted', '#202B24'],
    ['accent', '#202B24'],
    ['secondary', '#1F5140'],
    ['primary', '#6CC3A2'],
    ['mint-light', '#9FE3C8'],
    ['foreground', '#E9E8E0'],
    ['muted-foreground', '#A2ADA5'],
    ['border', '#29352D'],
    ['input', '#6B7B71'],
    ['ring', '#D6FF58'],
    ['destructive', '#FF9C82'],
  ])('%s vaut %s', (name, value) => {
    // Prettier écrit les hexadécimaux en minuscules.
    expect(token(name).toLowerCase()).toBe(value.toLowerCase());
  });

  it.each([
    ['foreground', 'background', 4.5],
    ['muted-foreground', 'background', 4.5],
    ['muted-foreground', 'muted', 4.5],
    ['primary-foreground', 'primary', 4.5],
    ['background', 'foreground', 4.5],
    ['foreground', 'secondary', 4.5],
    ['on-forest', 'secondary', 4.5],
    ['mint-light', 'secondary', 4.5],
    ['destructive', 'card', 4.5],
    ['ring', 'secondary', 3],
    ['input', 'background', 3],
  ])('%s sur %s atteint %d', (text, surface, min) =>
    expect(contrast(token(text), token(surface))).toBeGreaterThanOrEqual(min),
  );

  it('est déclarée une seule fois, en sombre', () => {
    expect(roots).toHaveLength(1);
    expect(css).toMatch(/color-scheme:\s*dark/);
    expect(css).not.toMatch(/\.dark\b|@custom-variant\s+dark|prefers-color-scheme/);
  });

  it('relie chaque couleur à un utilitaire', () => {
    const colors = [...roots[0]!.matchAll(/^\s*--([\w-]+):\s*(?:#|rgb|var)/gm)].map((m) => m[1]!);
    expect(colors.length).toBeGreaterThan(14);
    for (const name of colors) expect(css).toContain(`--color-${name}: var(--${name});`);
  });

  it('donne son fond à la barre du navigateur', () => {
    expect(PALETTE.background.toLowerCase()).toBe(token('background').toLowerCase());
  });

  it.each([
    ['mint', 'primary'],
    ['mintLight', 'mint-light'],
    ['ribbonCore', 'thread'],
    ['threadBright', 'thread-bright'],
    ['ivory', 'foreground'],
    ['acid', 'ring'],
  ] as const)('donne au ruban la couleur %s de globals.css', (key, name) => {
    expect(PALETTE[key].toLowerCase()).toBe(token(name).toLowerCase());
  });

  it.each([
    ['forest', 'secondary'],
    ['muted', 'muted-foreground'],
    ['threadDeep', 'thread-deep'],
  ] as const)('donne aux images de partage la couleur %s de globals.css', (key, name) => {
    expect(SHARE_COLORS[key].toLowerCase()).toBe(token(name).toLowerCase());
  });

  it('le cœur du ruban reste une menthe lisible sur le fond', () => {
    expect(contrast(PALETTE.ribbonCore, token('background'))).toBeGreaterThanOrEqual(3);
  });
});

describe('interdits de la conception', () => {
  it('parcourt bien des fichiers', () => {
    expect(sources).toContain('src/components/ui/button.tsx');
  });

  it('aucune couleur en dur hors des fichiers autorisés', () => {
    const allowed =
      /^src\/(styles\/globals\.css|fil\/palette\.ts|lib\/share-image\.tsx|sanity\/.*)$/;
    const checked = sources.filter((file) => !allowed.test(file));
    expect(filesMatching(/#[0-9a-f]{6}\b/i, checked)).toEqual([]);
  });

  it('aucune variante dark: dans les composants', () =>
    expect(filesMatching(/\bdark:/)).toEqual([]));

  it('aucun dégradé, aucune ombre portée', () =>
    expect(filesMatching(/(linear|radial|conic)-gradient|\bshadow-(?!\*)|box-shadow/)).toEqual([]));

  it('aucun effet d’origine de shadcn dans les composants', () => {
    const components = sources.filter((file) => file.startsWith('src/components/ui/'));
    expect(
      filesMatching(/zoom-in|backdrop-blur|animate-in|rounded-x|space-[xy]-/, components),
    ).toEqual([]);
  });

  it('un seul arrondi de champ, 4 px', () => {
    expect(css).toMatch(/--radius:\s*4px;/);
    expect(css).toContain('--radius-md: var(--radius);');
  });
});
