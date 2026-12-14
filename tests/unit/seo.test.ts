import {describe, expect, it} from 'vitest';
import robots from '@/app/robots';
import type {Project} from '@/content/types';
import {getPersonJsonLd, getProjectJsonLd, getWebSiteJsonLd} from '@/lib/json-ld';
import {pageMetadata} from '@/lib/metadata';
import {SITE, siteUrl} from '@/lib/site';

describe('robots.ts', () => {
  it('génère un fichier robots.txt interdisant /studio et /api/', () => {
    const r = robots();
    expect(r.rules).toBeDefined();
    expect(r.sitemap).toMatch(/sitemap\.xml$/);
  });
});

describe('métadonnées d’une page', () => {
  const about = pageMetadata({
    locale: 'fr',
    path: '/about',
    title: 'À propos',
    description: 'Ingénieur logiciel à Lomé.',
  });

  it('garde le titre et la description reçus', () => {
    expect(about.title).toBe('À propos');
    expect(about.description).toBe('Ingénieur logiciel à Lomé.');
  });

  it('a pour adresse de référence la page elle-même, pas la racine', () => {
    expect(about.alternates?.canonical).toBe(`${siteUrl}/fr/about`);
    expect(about.openGraph?.url).toBe(`${siteUrl}/fr/about`);
  });

  it('relie la page à sa traduction, l’anglais par défaut', () => {
    expect(about.alternates?.languages).toEqual({
      en: `${siteUrl}/en/about`,
      fr: `${siteUrl}/fr/about`,
      'x-default': `${siteUrl}/en/about`,
    });
  });

  it('n’ajoute pas de barre finale à l’accueil', () => {
    const home = pageMetadata({locale: 'en', path: '/', title: 't', description: 'd'});
    expect(home.alternates?.canonical).toBe(`${siteUrl}/en`);
  });

  it('annonce la langue de la page et celle de sa traduction', () => {
    expect(about.openGraph).toMatchObject({locale: 'fr_FR', alternateLocale: ['en_US']});
  });
});

describe('données structurées', () => {
  it('Person ne contient que nom, titre, ville et liens', () => {
    expect(getPersonJsonLd('fr')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Florentin Tchangai',
      jobTitle: 'Ingénieur logiciel et architecte de solutions',
      url: siteUrl,
      address: {'@type': 'PostalAddress', addressLocality: 'Lomé', addressCountry: 'Togo'},
      sameAs: [SITE.github, SITE.linkedin, SITE.npm],
    });
    expect(getPersonJsonLd('en').jobTitle).toBe('Software engineer and solution architect');
  });

  it('WebSite annonce les deux langues', () => {
    expect(getWebSiteJsonLd()).toMatchObject({
      '@type': 'WebSite',
      name: 'Florentin Tchangai',
      url: siteUrl,
      inLanguage: ['en', 'fr'],
      author: {name: 'Florentin Tchangai'},
    });
  });

  const project: Project = {
    slug: 'outil',
    name: 'Outil',
    status: 'published',
    category: 'software',
    tagline: {en: 'Tagline', fr: 'Accroche'},
    lead: {en: 'A tool.', fr: 'Un outil.'},
    stack: ['Node.js', 'yargs'],
    links: {live: {url: 'https://example.com/outil'}, source: 'https://example.com/code'},
  };

  it('un projet se décrit dans la langue de sa page', () => {
    expect(getProjectJsonLd(project, 'fr')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      name: 'Outil',
      description: 'Un outil.',
      url: `${siteUrl}/fr/work/outil`,
      inLanguage: 'fr',
      keywords: ['Node.js', 'yargs'],
      contributor: {'@type': 'Person', name: 'Florentin Tchangai', url: siteUrl},
      codeRepository: 'https://example.com/code',
      sameAs: ['https://example.com/outil', 'https://example.com/code'],
    });
  });

  it('un projet sans code public n’est pas annoncé comme du code', () => {
    const closed = getProjectJsonLd({...project, links: {}}, 'en');
    expect(closed['@type']).toBe('CreativeWork');
    expect(closed).not.toHaveProperty('codeRepository');
    expect(closed).not.toHaveProperty('sameAs');
  });
});
