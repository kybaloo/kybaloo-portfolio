import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Suspense} from 'react';
import {PageEnd} from '@/components/layout/page-end';
import {PageHeader} from '@/components/layout/page-header';
import {PageTransition} from '@/components/layout/page-transition';
import {getDomains, getProjects} from '@/content';
import type {Locale} from '@/i18n/routing';
import {pageMetadata} from '@/lib/metadata';
import {DomainSection} from '@/modules/expertise/domain-section';
import {JumpNav} from '@/modules/expertise/jump-nav';
import {ProjectPreview} from '@/modules/projects/project-preview';

type Props = {params: Promise<{locale: Locale}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale});

  return pageMetadata({
    locale,
    path: '/expertise',
    title: t('pages.expertise'),
    description: t('expertise.intro'),
  });
}

export default async function Page({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  const t = await getTranslations({locale});
  const domains = getDomains();
  const cited = new Set(domains.flatMap(({seen}) => seen.map(({project}) => project)));

  return (
    <PageTransition>
      <PageHeader title={t('pages.expertise')} intro={t('expertise.intro')}>
        <JumpNav domains={domains} />
      </PageHeader>
      <div className="pb-section">
        {domains.map((domain) => (
          <DomainSection key={domain.id} domain={domain} />
        ))}
      </div>
      <PageEnd page="expertise" />

      <Suspense>
        <ProjectPreview projects={getProjects().filter(({slug}) => cited.has(slug))} />
      </Suspense>
    </PageTransition>
  );
}
