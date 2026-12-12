import {NextIntlClientProvider} from 'next-intl';
import type {ReactNode} from 'react';
import {SiteFooter} from './site-footer';
import {SiteHeader} from './site-header';
import {SkipLink} from './skip-link';

/** Ce qui entoure chaque page du site, page 404 comprise. */
export function SiteFrame({children}: {children: ReactNode}) {
  return (
    <NextIntlClientProvider>
      <SkipLink />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </NextIntlClientProvider>
  );
}
