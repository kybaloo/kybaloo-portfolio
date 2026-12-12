import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {LanguageSwitch} from './language-switch';

const LINKS = [
  {href: '/expertise', key: 'expertise'},
  {href: '/work', key: 'work'},
  {href: '/about', key: 'about'},
  {href: '/contact', key: 'contact'},
] as const;

export function SiteHeader() {
  const t = useTranslations('nav');
  const locale = useLocale();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md transition-colors">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3.5">
        {/* Monogram Brand Mark */}
        <Link
          href="/"
          className="group inline-flex items-center gap-2 font-mono text-sm tracking-tight text-foreground transition-opacity hover:opacity-85"
        >
          <span className="flex h-6 items-center justify-center rounded-md border border-border bg-background px-1.5 text-xs font-bold tracking-wider text-primary transition-colors group-hover:border-primary">
            FT
          </span>
          <span className="font-sans text-sm font-semibold tracking-tight text-foreground">
            Florentin<span className="font-normal text-muted-foreground">.TCHANGAI</span>
          </span>
        </Link>

        {/* Navigation & Controls */}
        <div className="flex items-center gap-3 md:gap-5">
          <nav
            aria-label={t('primaryLabel')}
            className="hidden items-center gap-4 md:flex lg:gap-5"
          >
            {LINKS.map(({href, key}) => (
              <Link
                key={href}
                href={href}
                className="font-mono text-xs tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
              >
                {t(key)}
              </Link>
            ))}
          </nav>

          {/* Book a Call Pill CTA */}
          <Link
            href="/contact"
            className="hidden items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 font-sans text-xs font-medium text-background transition-all hover:bg-ivory-light active:scale-95 md:inline-flex"
          >
            <span>{t('bookCall')}</span>
            <svg
              className="h-3 w-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>

          <div className="flex items-center gap-2 border-l border-border pl-3">
            <LanguageSwitch current={locale} />
          </div>
        </div>
      </div>

      {/* Mobile Navigation bar */}
      <div className="flex overflow-x-auto border-t border-border/40 px-6 py-2 md:hidden">
        <nav aria-label={t('primaryLabel')} className="flex items-center gap-4 whitespace-nowrap">
          {LINKS.map(({href, key}) => (
            <Link
              key={href}
              href={href}
              className="font-mono text-xs tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
            >
              {t(key)}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
