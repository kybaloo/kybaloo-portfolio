import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Suspense} from 'react';
import {PageEnd} from '@/components/layout/page-end';
import {PageHeader} from '@/components/layout/page-header';
import {PageTransition} from '@/components/layout/page-transition';
import {getCategories, getProjects} from '@/content';
import type {Locale} from '@/i18n/routing';
import {pageMetadata} from '@/lib/metadata';
import {ProjectPlates} from '@/modules/projects/project-plates';
import {ProjectPreview} from '@/modules/projects/project-preview';

type Props = {params: Promise<{locale: Locale}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale});

  return pageMetadata({
    locale,
    path: '/work',
    title: t('pages.work'),
    description: t('work.intro'),
  });
}

export default async function Page({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  const t = await getTranslations({locale});
  const projects = getProjects();

  return (
    <PageTransition>
      <PageHeader title={t('pages.work')} intro={t('work.intro')} />
      <ProjectPlates projects={projects} categories={getCategories()} />
      <PageEnd page="work" />

      <Suspense>
        <ProjectPreview projects={projects} />
      </Suspense>
    </PageTransition>
  );
}
