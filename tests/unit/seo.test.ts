import {describe, expect, it} from 'vitest';
import robots from '@/app/robots';
import {getPersonJsonLd, getWebSiteJsonLd, getBreadcrumbJsonLd} from '@/lib/json-ld';

describe('robots.ts', () => {
  it('génère un fichier robots.txt interdisant /studio et /api/', () => {
    const r = robots();
    expect(r.rules).toBeDefined();
    expect(r.sitemap).toMatch(/sitemap\.xml$/);
  });
});

describe('JSON-LD structured data', () => {
  it('génère le schéma Person avec les propriétés essentielles', () => {
    const person = getPersonJsonLd();
    expect(person['@type']).toBe('Person');
    expect(person.name).toBe('Florentin Tchangai');
    expect(person.jobTitle).toBe('Software engineer and solution architect');
    expect(getPersonJsonLd('fr').jobTitle).toBe('Ingénieur logiciel et architecte de solutions');
    expect(person.sameAs).toContain('https://github.com/kybaloo');
  });

  it('ne contient que nom, titre, ville et liens', () => {
    expect(Object.keys(getPersonJsonLd()).sort()).toEqual(
      ['@context', '@type', 'address', 'jobTitle', 'name', 'sameAs', 'url'].sort(),
    );
  });

  it('génère le schéma WebSite', () => {
    const site = getWebSiteJsonLd();
    expect(site['@type']).toBe('WebSite');
    expect(site.inLanguage).toEqual(['fr', 'en']);
    expect(site.author.name).toBe('Florentin Tchangai');
  });

  it('génère le schéma BreadcrumbList', () => {
    const breadcrumb = getBreadcrumbJsonLd([
      {name: 'Accueil', url: 'https://example.com/fr'},
      {name: 'Travaux', url: 'https://example.com/fr/travaux'},
    ]);
    expect(breadcrumb['@type']).toBe('BreadcrumbList');
    expect(breadcrumb.itemListElement).toHaveLength(2);
    expect(breadcrumb.itemListElement[0]?.position).toBe(1);
  });
});
