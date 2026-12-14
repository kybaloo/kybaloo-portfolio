import type {MetadataRoute} from 'next';
import {getProjects} from '@/content';
import {routing} from '@/i18n/routing';
import {languageUrls, pageUrl} from '@/lib/metadata';
import {NAV} from '@/lib/site';

/** Chaque page dans chaque langue. Les projets suivent la règle des pages : aucun brouillon. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...NAV.map(({href}) => href), ...getProjects().map(({slug}) => `/work/${slug}`)];

  return paths.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: pageUrl(path, locale),
      alternates: {languages: languageUrls(path)},
    })),
  );
}
