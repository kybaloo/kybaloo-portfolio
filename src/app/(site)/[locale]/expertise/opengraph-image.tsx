import {getTranslations} from 'next-intl/server';
import type {Locale} from '@/i18n/routing';
import {shareImage} from '@/lib/share-image';
import {SITE} from '@/lib/site';

export {alt, contentType, generateStaticParams, size} from '@/lib/share-image';

export default async function Image({params}: {params: Promise<{locale: Locale}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'pages'});

  return shareImage({
    locale,
    lines: [t('expertise')],
    caption: SITE.name,
    seed: 'fin expertise',
    named: true,
  });
}
