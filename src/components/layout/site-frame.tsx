import {NextIntlClientProvider} from 'next-intl';
import type {ReactNode} from 'react';
import {AnchorHistory} from './anchor-history';
import {PassageClicks} from './passage-clicks';
import {SiteFooter} from './site-footer';
import {SiteHeader} from './site-header';
import {SkipLink} from './skip-link';

/** Ce qui entoure chaque page du site, page 404 comprise. */
export function SiteFrame({children}: {children: ReactNode}) {
  return (
    <NextIntlClientProvider>
      <SkipLink />
      <SiteHeader />
      {/* Reçoit le focus après un lien du menu ou d'évitement. */}
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter />
      <PassageClicks />
      <AnchorHistory />
    </NextIntlClientProvider>
  );
}
