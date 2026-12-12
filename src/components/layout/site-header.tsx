'use client';

import {cn} from 'cn';
import {useTranslations} from 'next-intl';
import {Button} from '@/components/ui/button';
import {Link} from '@/i18n/navigation';
import {NAV, SITE} from '@/lib/site';
import {LanguageSwitch} from './language-switch';
import {LomeClock} from './lome-clock';
import {NavLink} from './nav-link';
import {useCompact} from './use-compact';

/** Barre posée sur la page : seuls ses éléments prennent les clics. */
export function SiteHeader() {
  const t = useTranslations('nav');
  const compact = useCompact();
  // Ce qui s'efface au défilement garde sa place : le nom et Menu ne bougent pas.
  const fold = cn(
    '[transition:opacity_220ms_ease,visibility_220ms]',
    compact && 'invisible opacity-0',
  );

  return (
    // Sans JavaScript, elle ne peut pas se réduire : elle reste en haut de la page.
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center gap-3.5 px-gutter py-4 text-sm/[1.6] *:pointer-events-auto md:gap-6 noscript:absolute">
      <Link
        href="/"
        className={cn(
          'inline-flex min-h-11 items-center rounded-full font-display text-base font-semibold tracking-[-0.01em] whitespace-nowrap md:text-[1.125rem]',
          compact && '-mx-3 bg-background px-3 md:-mx-4 md:px-4',
        )}
      >
        {SITE.name}
      </Link>

      <nav aria-label={t('primaryLabel')} className={cn('mx-auto hidden gap-1 lg:flex', fold)}>
        {NAV.map(({href, key}) => (
          <NavLink
            key={href}
            href={href}
            className="group inline-flex min-h-11 items-center px-3.25 text-muted-foreground [transition:color_180ms_ease] hover:text-foreground aria-[current]:text-foreground"
          >
            <span className="relative pb-0.75">
              {t(key)}
              <span
                aria-hidden
                className="absolute inset-x-0 -bottom-px hidden h-px bg-primary group-aria-[current]:block"
              />
            </span>
          </NavLink>
        ))}
      </nav>

      <span
        className={cn('hidden whitespace-nowrap text-muted-foreground tabular-nums lg:block', fold)}
      >
        <LomeClock />
      </span>

      <div className={cn('ml-auto max-[360px]:hidden lg:ml-0 max-md:[&_a]:px-2.25', fold)}>
        <LanguageSwitch />
      </div>

      {/* Le panneau arrive en tâche 5. */}
      <Button variant="ivory" size="sm" className="max-[360px]:ml-auto">
        {t('menu')}
      </Button>
    </header>
  );
}
