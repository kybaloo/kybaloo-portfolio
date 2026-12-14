import {defineRouting} from 'next-intl/routing';

// Mêmes chemins dans les deux langues : pas de `pathnames`, seul le préfixe change.
export const routing = defineRouting({
  locales: ['en', 'fr'],
  defaultLocale: 'en',
  localePrefix: 'always',
  // Les balises hreflang viennent des métadonnées (avec x-default vers /en) ;
  // l'en-tête Link de next-intl pointerait x-default vers « / ».
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
