import {useLocale, useTranslations} from 'next-intl';
import type {ReactNode} from 'react';
import {buttonVariants} from '@/components/ui/button';
import type {Locale} from '@/i18n/routing';
import {NAV, SITE} from '@/lib/site';
import {LanguageSwitch} from './language-switch';
import {NavLink} from './nav-link';

const linkClassName =
  'inline-flex min-h-11 items-center [transition:color_180ms_ease] hover:text-foreground';

function ExternalLink({href, children}: {href: string; children: ReactNode}) {
  return (
    <a href={href} target="_blank" rel="noopener" className={linkClassName}>
      {children}
    </a>
  );
}

export function SiteFooter() {
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const tLinks = useTranslations('links');
  const locale = useLocale() as Locale;

  return (
    <footer className="relative bg-background pt-12 pb-8 text-sm/[1.6] text-muted-foreground">
      <div className="mx-auto grid max-w-page grid-cols-2 items-start gap-8 px-gutter md:grid-cols-[2fr_1fr_1fr] lg:grid-cols-[5fr_3fr_3fr_auto]">
        <div className="col-span-full md:col-span-1">
          <p className="font-display text-[1.125rem]/[1.6] font-semibold tracking-[-0.01em] text-foreground">
            {SITE.name}
          </p>
          <p>
            {SITE.role[locale]}
            <br />
            {SITE.location}
          </p>
        </div>

        <nav aria-label={t('navLabel')} className="grid justify-items-start">
          {NAV.map(({href, key}) => (
            <NavLink key={href} href={href} className={linkClassName}>
              {tNav(key)}
            </NavLink>
          ))}
        </nav>

        <nav aria-label={t('elsewhereLabel')} className="grid justify-items-start">
          <a href={`mailto:${SITE.email}`} className={linkClassName}>
            {tLinks('email')}
          </a>
          <ExternalLink href={SITE.linkedin}>LinkedIn</ExternalLink>
          <ExternalLink href={SITE.github}>GitHub</ExternalLink>
          {SITE.cv && (
            <a href={SITE.cv[locale]} download className={linkClassName}>
              {tLinks('cv')}
            </a>
          )}
        </nav>

        <div className="md:max-lg:col-span-full">
          <LanguageSwitch />
        </div>

        <div className="col-span-full flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-border pt-6">
          <span>
            © {new Date().getFullYear()} {SITE.name}
          </span>
          <a
            href="#top"
            className={buttonVariants({variant: 'link', size: 'sm', className: 'md:ml-auto'})}
          >
            {t('backToTop')}
          </a>
        </div>
      </div>
    </footer>
  );
}
