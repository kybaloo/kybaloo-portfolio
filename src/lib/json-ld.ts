import {SITE, siteUrl} from './site';

export function getPersonJsonLd(locale: keyof typeof SITE.role = 'en') {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE.name,
    jobTitle: SITE.role[locale],
    url: siteUrl,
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
    name: 'Florentin Tchangai — Portfolio',
    url: siteUrl,
    inLanguage: ['fr', 'en'],
    author: {
      '@type': 'Person',
      name: SITE.name,
    },
  };
}

export function getBreadcrumbJsonLd(items: {name: string; url: string}[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
