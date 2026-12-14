import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Approach} from '@/components/home/approach';
import {Beyond} from '@/components/home/beyond';
import {Career} from '@/components/home/career';
import {Domains} from '@/components/home/domains';
import {Hero} from '@/components/home/hero';
import run from '@/components/home/run.module.css';
import {RunThread} from '@/components/home/run-thread';
import {Talk} from '@/components/home/talk';
import {WorkIndex} from '@/components/home/work-index';
import {JsonLd} from '@/components/layout/json-ld';
import {PageTransition} from '@/components/layout/page-transition';
import type {Locale} from '@/i18n/routing';
import {getPersonJsonLd, getWebSiteJsonLd} from '@/lib/json-ld';
import {pageMetadata} from '@/lib/metadata';

type Props = {params: Promise<{locale: Locale}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'meta'});

  return pageMetadata({locale, path: '/', title: t('title'), description: t('description')});
}

export default async function HomePage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <PageTransition>
      <JsonLd data={getPersonJsonLd(locale)} />
      <JsonLd data={getWebSiteJsonLd()} />
      <Hero>
        <Beyond />
        <Domains />
      </Hero>
      <WorkIndex />
      {/* Un seul fil relie ces trois sections. */}
      <div data-thread="run" className={run.run}>
        <RunThread />
        <div className="relative mx-auto max-w-page px-gutter">
          <Approach />
          <Career />
          <Talk />
        </div>
      </div>
    </PageTransition>
  );
}
