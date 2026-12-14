'use client';

import {clsx} from 'cn/lite';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {NAV, SITE} from '@/lib/site';
import {LanguageSwitch} from './language-switch';
import {LomeClock} from './lome-clock';
import {NavLink} from './nav-link';
import {SiteMenu} from './site-menu';
import {useCompact} from './use-compact';

/**
 * Barre posée sur la page : seuls ses éléments prennent les clics.
 *
 * Elle s'adapte à sa largeur comptée en `rem`, donc aussi à la taille de texte du
 * visiteur : sous 58rem les liens laissent la place à Menu, sous 20 la langue part
 * dans le menu, et sous 15, que seul un texte agrandi atteint, le nom passe sur deux
 * lignes et les marges, en px, cessent de grossir.
 */
export function SiteHeader() {
  const t = useTranslations('nav');
  const compact = useCompact();
  // Ce qui s'efface au défilement garde sa place : le nom et Menu ne bougent pas.
  const fold = clsx(
    '[transition:opacity_220ms_ease,visibility_220ms]',
    compact && 'invisible opacity-0',
  );

  return (
    // Sans JavaScript, elle ne peut pas se réduire : elle reste en haut de la page.
    <header
      data-passage="bar"
      className="@container pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center gap-[14px] px-gutter py-[16px] text-sm/[1.6] *:pointer-events-auto md:gap-6 print:absolute noscript:absolute"
    >
      <Link
        href="/"
        className={clsx(
          'inline-flex min-h-11 items-center rounded-full font-display text-base font-semibold tracking-[-0.01em] whitespace-nowrap md:text-[1.125rem] @max-[15rem]:leading-[1.1] @max-[15rem]:whitespace-normal',
          compact &&
            '-mx-3 bg-background px-3 md:-mx-4 md:px-4 @max-[15rem]:-mx-[10px] @max-[15rem]:rounded-[20px] @max-[15rem]:px-[10px]',
        )}
      >
        {SITE.name}
      </Link>

      <nav
        aria-label={t('primaryLabel')}
        className={clsx('mx-auto hidden gap-1 lg:@min-[58rem]:flex', fold)}
      >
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
                data-passage="now"
                className="absolute inset-x-0 -bottom-px hidden h-px bg-primary group-aria-[current]:block"
              />
            </span>
          </NavLink>
        ))}
      </nav>

      <span
        className={clsx(
          'hidden whitespace-nowrap text-muted-foreground tabular-nums lg:@min-[58rem]:block',
          fold,
        )}
      >
        <LomeClock />
      </span>

      <div
        className={clsx(
          'ml-auto @max-[20rem]:hidden lg:@min-[58rem]:ml-0 max-md:[&_a]:px-2.25',
          fold,
        )}
      >
        <LanguageSwitch />
      </div>

      <SiteMenu />
    </header>
  );
}
