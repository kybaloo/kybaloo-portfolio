import {getTranslations} from 'next-intl/server';
import type {Locale} from '@/i18n/routing';
import {shareImage} from '@/lib/share-image';

export {alt, contentType, generateStaticParams, size} from '@/lib/share-image';

/** L'escalier du titre, tel que la page le dessine (`hero.module.css`). */
const STEPS: Record<Locale, number[]> = {en: [0, 0.96, 2.63, 2.28], fr: [0, 0.57, 2.38, 1.9]};

export default async function Image({params}: {params: Promise<{locale: Locale}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'home.hero'});

  return shareImage({
    locale,
    lines: [t('line1'), t('line2'), t('line3'), `${t('line4')} <em>${t('accent')}</em>`],
    steps: STEPS[locale],
    seed: 'accueil',
    woven: true,
  });
}
