import type {MetadataRoute} from 'next';
import {getPathname} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';
import {siteUrl} from '@/lib/site';

const STATIC_PAGES = ['/', '/expertise', '/work', '/about', '/contact'] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  // Entrées statiques pour chaque page dans chaque langue
  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.flatMap((href) =>
    routing.locales.map((locale) => ({
      url: `${siteUrl}${getPathname({href, locale})}`,
      lastModified: new Date(),
      changeFrequency: href === '/' ? 'weekly' : 'monthly',
      priority: href === '/' ? 1.0 : 0.8,
      alternates: {
        languages: {
          ...Object.fromEntries(
            routing.locales.map((l) => [l, `${siteUrl}${getPathname({href, locale: l})}`]),
          ),
          'x-default': `${siteUrl}${getPathname({href, locale: routing.defaultLocale})}`,
        },
      },
    })),
  );

  return staticEntries;
}
