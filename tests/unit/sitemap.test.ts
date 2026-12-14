import {afterEach, describe, expect, it, vi} from 'vitest';
import sitemap from '@/app/sitemap';
import {PROJECTS} from '@/content/projects';
import {siteUrl} from '@/lib/site';

// `server-only` lève toujours dans Vitest : voir tests/unit/sanity-env.test.ts.
vi.mock('server-only', () => ({}));

/** Le sitemap d'une construction, avec ou sans brouillons. */
function entries(drafts: 'avec' | 'sans') {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL_ENV', undefined);
  vi.stubEnv('SHOW_DRAFTS', drafts === 'avec' ? '1' : undefined);
  return sitemap();
}

afterEach(() => vi.unstubAllEnvs());

const slugs = (status?: string) =>
  PROJECTS.filter((project) => !status || project.status === status).map(({slug}) => slug);

describe('sitemap', () => {
  it('publie chaque page en /en et /fr avec le même chemin', () => {
    const urls = entries('sans').map(({url}) => url);
    const paths = ['', '/work', '/about', '/expertise', '/contact'].concat(
      slugs('published').map((slug) => `/work/${slug}`),
    );
    expect(urls.sort()).toEqual(
      paths.flatMap((path) => ['en', 'fr'].map((l) => `${siteUrl}/${l}${path}`)).sort(),
    );
  });

  it('suit la règle des pages : un brouillon n’y est que là où il se voit', () => {
    const urls = entries('avec').map(({url}) => url);
    for (const slug of slugs()) expect(urls).toContain(`${siteUrl}/en/work/${slug}`);
  });

  it('déclare les deux langues et x-default vers /en pour chaque entrée', () => {
    for (const {url, alternates} of entries('sans')) {
      const path = url.replace(/^.*?\/(en|fr)(?=\/|$)/, '');
      expect(alternates?.languages).toEqual({
        en: `${siteUrl}/en${path}`,
        fr: `${siteUrl}/fr${path}`,
        'x-default': `${siteUrl}/en${path}`,
      });
    }
  });
});
