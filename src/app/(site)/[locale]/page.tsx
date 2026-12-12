import {setRequestLocale} from 'next-intl/server';
import {PageTransition} from '@/components/layout/page-transition';
import {PendingPage} from '@/components/layout/pending-page';
import {SITE} from '@/lib/site';

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <PageTransition>
      <PendingPage title={SITE.name} />
    </PageTransition>
  );
}
