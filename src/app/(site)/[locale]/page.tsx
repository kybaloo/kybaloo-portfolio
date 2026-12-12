import {setRequestLocale} from 'next-intl/server';
import {PendingPage} from '@/components/layout/pending-page';
import {SITE} from '@/lib/site';

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);

  return <PendingPage title={SITE.name} />;
}
