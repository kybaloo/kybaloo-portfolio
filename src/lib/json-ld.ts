import type {Project} from '@/content/types';
import {routing, type Locale} from '@/i18n/routing';
import {pageUrl} from './metadata';
import {SITE, siteUrl} from './site';

// Rien ici que la page ne dise déjà : ni employeur, ni diplôme, ni portrait tant qu'ils ne
// sont pas confirmés.

const PERSON = {'@type': 'Person', name: SITE.name, url: siteUrl};

export function getPersonJsonLd(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    ...PERSON,
    jobTitle: SITE.role[locale],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Lomé',
      addressCountry: 'Togo',
    },
    sameAs: [SITE.github, SITE.linkedin, SITE.npm],
  };
}

export function getWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    url: siteUrl,
    inLanguage: [...routing.locales],
    author: PERSON,
  };
}

/** `contributor`, et non `author` : c'est vrai de chaque projet, mené seul ou en équipe. */
export function getProjectJsonLd(project: Project, locale: Locale) {
  const {slug, name, lead, stack, links} = project;
  const elsewhere = [links.live?.url, links.source].filter((url) => url !== undefined);

  return {
    '@context': 'https://schema.org',
    '@type': links.source ? 'SoftwareSourceCode' : 'CreativeWork',
    name,
    description: lead[locale],
    url: pageUrl(`/work/${slug}`, locale),
    inLanguage: locale,
    keywords: stack,
    contributor: PERSON,
    ...(links.source && {codeRepository: links.source}),
    ...(elsewhere.length > 0 && {sameAs: elsewhere}),
  };
}
