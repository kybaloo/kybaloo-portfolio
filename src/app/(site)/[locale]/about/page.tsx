import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {PageEnd} from '@/components/layout/page-end';
import {PageTransition} from '@/components/layout/page-transition';
import type {Locale} from '@/i18n/routing';
import {pageMetadata} from '@/lib/metadata';
import {CareerStairs} from '@/modules/about/career-stairs';
import {Education} from '@/modules/about/education';
import {NamePoster} from '@/modules/about/name-poster';
import {TwoSides} from '@/modules/about/two-sides';

/** L'échelle du parcours finit aujourd'hui : la page se refait une fois par jour. */
export const revalidate = 86400;

type Props = {params: Promise<{locale: Locale}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale});

  return pageMetadata({
    locale,
    path: '/about',
    title: t('pages.about'),
    description: t('about.intro'),
  });
}

export default async function Page({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <PageTransition>
      <NamePoster />
      <CareerStairs now={new Date()} />
      <TwoSides />
      <Education />
      <PageEnd page="about" />
    </PageTransition>
  );
}
