import {getTranslations} from 'next-intl/server';
import type {Locale} from '@/i18n/routing';
import {shareImage} from '@/lib/share-image';

export {alt, contentType, generateStaticParams, size} from '@/lib/share-image';

export default async function Image({params}: {params: Promise<{locale: Locale}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'home.talk'});
  // Une ligne du titre par ligne de texte ; l'italique garde sa balise.
  const title = t.markup('title', {
    line: (text) => `${text}\n`,
    em: (text) => `<em>${text}</em>`,
  });

  return shareImage({
    locale,
    lines: title.trim().split(/\s*\n\s*/),
    seed: 'contact',
  });
}
