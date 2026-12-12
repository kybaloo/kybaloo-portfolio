import {setRequestLocale} from 'next-intl/server';
import {Approach} from '@/components/home/approach';
import {Beyond} from '@/components/home/beyond';
import {Career} from '@/components/home/career';
import {Domains} from '@/components/home/domains';
import {Hero} from '@/components/home/hero';
import run from '@/components/home/run.module.css';
import {RunThread} from '@/components/home/run-thread';
import {Talk} from '@/components/home/talk';
import {WorkIndex} from '@/components/home/work-index';
import {PageTransition} from '@/components/layout/page-transition';

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <PageTransition>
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
