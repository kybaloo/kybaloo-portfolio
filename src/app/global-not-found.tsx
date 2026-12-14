import type {Metadata, Viewport} from 'next';
import {useTranslations} from 'next-intl';
import {getLocale, getTranslations} from 'next-intl/server';
import {SiteFrame} from '@/components/layout/site-frame';
import {buttonVariants} from '@/components/ui/button';
import {PALETTE} from '@/fil/palette';
import {Link} from '@/i18n/navigation';
import {fontVariables} from '@/lib/fonts';
import {SITE} from '@/lib/site';
import '@/styles/globals.css';

export const viewport: Viewport = {themeColor: PALETTE.background, colorScheme: 'dark'};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notFound');
  return {title: `${t('title')} — ${SITE.name}`};
}

function NotFound() {
  const t = useTranslations();
  return (
    <div className="mx-auto max-w-page px-gutter pt-29 pb-section md:pt-37">
      <h1 className="text-3xl">{t('notFound.title')}</h1>
      <Link href="/" className={buttonVariants({variant: 'link', className: 'mt-6'})}>
        {t('nav.home')}
      </Link>
    </div>
  );
}

// La seule page 404 du site, hors du dossier `[locale]` : Next.js la sert quand
// aucune route ne correspond (`experimental.globalNotFound`, next.config.ts).
// La langue vient du proxy ; sans elle (/foo.txt), c'est celle par défaut.
export default async function GlobalNotFound() {
  const locale = await getLocale();

  return (
    <html lang={locale} className={fontVariables}>
      <body id="top" className="flex min-h-svh flex-col">
        <SiteFrame>
          <NotFound />
        </SiteFrame>
      </body>
    </html>
  );
}
