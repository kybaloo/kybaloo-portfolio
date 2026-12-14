import type {Locale} from '@/i18n/routing';
import {shareImage} from '@/lib/share-image';
import {SITE} from '@/lib/site';

export {alt, contentType, generateStaticParams, size} from '@/lib/share-image';

export default async function Image({params}: {params: Promise<{locale: Locale}>}) {
  const {locale} = await params;

  // Le nom en affiche, comme en tête de la page.
  return shareImage({locale, lines: SITE.name.split(' '), seed: SITE.name, named: true});
}
