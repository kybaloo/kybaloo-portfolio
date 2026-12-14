import type {Metadata} from 'next';
import {getPathname} from '@/i18n/navigation';
import {routing, type Locale} from '@/i18n/routing';
import {SITE, siteUrl} from './site';

const OPEN_GRAPH_LOCALES: Record<Locale, string> = {en: 'en_US', fr: 'fr_FR'};

/** Adresse complète d'une page dans une langue. `path` sans langue : `/work`. */
export const pageUrl = (path: string, locale: Locale) =>
  `${siteUrl}${getPathname({href: path, locale})}`;

/** La même page dans chaque langue, pour les balises `hreflang` et le sitemap. */
export function languageUrls(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(routing.locales.map((locale) => [locale, pageUrl(path, locale)])),
    'x-default': pageUrl(path, routing.defaultLocale),
  };
}

/**
 * Métadonnées d'une page. L'adresse de référence ignore `?preview=` et `?filter=`.
 *
 * Next.js reprend le titre et la description pour les réseaux, et ajoute l'image que dessine
 * l'`opengraph-image.tsx` du même dossier : une page sans ce fichier n'aurait pas d'image.
 */
export function pageMetadata({
  locale,
  path,
  title,
  description,
}: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
}): Metadata {
  const url = pageUrl(path, locale);

  return {
    title,
    description,
    alternates: {canonical: url, languages: languageUrls(path)},
    openGraph: {
      type: 'website',
      url,
      siteName: SITE.name,
      locale: OPEN_GRAPH_LOCALES[locale],
      alternateLocale: routing.locales
        .filter((other) => other !== locale)
        .map((other) => OPEN_GRAPH_LOCALES[other]),
    },
    twitter: {card: 'summary_large_image'},
  };
}
