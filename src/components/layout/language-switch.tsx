'use client';

import {useLocale, useTranslations} from 'next-intl';
import {useSearchParams} from 'next/navigation';
import {Suspense} from 'react';
import {Link, usePathname} from '@/i18n/navigation';
import {routing, type Locale} from '@/i18n/routing';

/** Chaque langue se nomme elle-même : c'est ce que cherche qui ne lit pas l'autre. */
const NAMES: Record<Locale, string> = {en: 'English', fr: 'Français'};

function Links({search}: {search: string}) {
  const t = useTranslations('language');
  const current = useLocale();
  // Chemin sans préfixe de langue : le même dans l'autre langue.
  const pathname = usePathname();

  return (
    <div role="group" aria-label={t('label')} className="flex">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={`${pathname}${search}`}
          locale={locale}
          lang={locale}
          hrefLang={locale}
          aria-label={`${locale.toUpperCase()}, ${NAMES[locale]}`}
          aria-current={locale === current ? 'true' : undefined}
          className="inline-flex min-h-11 min-w-9 items-center justify-center px-2 text-muted-foreground [transition:color_180ms_ease] hover:text-foreground aria-[current]:font-semibold aria-[current]:text-foreground"
        >
          {locale.toUpperCase()}
        </Link>
      ))}
    </div>
  );
}

function WithSearch() {
  const query = useSearchParams().toString();
  return <Links search={query ? `?${query}` : ''} />;
}

export function LanguageSwitch() {
  // `useSearchParams` rend la page dynamique sans Suspense : en attendant,
  // le sélecteur sert déjà la page courante, sans la chaîne de requête.
  return (
    <Suspense fallback={<Links search="" />}>
      <WithSearch />
    </Suspense>
  );
}
