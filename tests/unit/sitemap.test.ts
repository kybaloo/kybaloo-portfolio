import {describe, expect, it} from 'vitest';
import sitemap from '@/app/sitemap';
import {siteUrl} from '@/lib/site';

describe('sitemap', () => {
  const entries = sitemap();

  it('publie chaque page en /en et /fr avec le même chemin', () => {
    const urls = entries.map((e) => e.url);
    expect(urls).toContain(`${siteUrl}/en/about`);
    expect(urls).toContain(`${siteUrl}/fr/about`);
    expect(urls).toContain(`${siteUrl}/en/work`);
    expect(urls).toContain(`${siteUrl}/fr/work`);
  });

  it('déclare les deux langues et x-default vers /en pour chaque entrée', () => {
    for (const entry of entries) {
      const langs = entry.alternates?.languages as Record<string, string>;
      const path = entry.url.replace(/^.*?\/(en|fr)/, '');
      expect(langs).toEqual({
        en: `${siteUrl}/en${path}`,
        fr: `${siteUrl}/fr${path}`,
        'x-default': `${siteUrl}/en${path}`,
      });
    }
  });
});
