'use client';

import {useTranslations} from 'next-intl';
import {useSearchParams} from 'next/navigation';
import {Suspense} from 'react';
import {Link, usePathname} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';

function Links({current, search}: {current: string; search: string}) {
  const t = useTranslations('language');
  // Chemin sans préfixe de langue : le même dans l'autre langue.
  const pathname = usePathname();

  return (
    <nav aria-label={t('label')} className="flex items-center gap-1">
      {routing.locales.map((locale, index) => (
        <span key={locale} className="flex items-center gap-1">
          {index > 0 && (
            <span aria-hidden className="text-muted-foreground">
              /
            </span>
          )}
          <Link
            href={`${pathname}${search}`}
            locale={locale}
            hrefLang={locale}
            aria-current={locale === current ? 'true' : undefined}
            className={
              locale === current
                ? 'font-mono text-xs tracking-widest text-primary uppercase'
                : 'font-mono text-xs tracking-widest text-muted-foreground uppercase hover:text-foreground'
            }
          >
            {locale}
          </Link>
        </span>
      ))}
    </nav>
  );
}

function WithSearch({current}: {current: string}) {
  const query = useSearchParams().toString();
  return <Links current={current} search={query ? `?${query}` : ''} />;
}

export function LanguageSwitch({current}: {current: string}) {
  // `useSearchParams` rend la page dynamique sans Suspense : en attendant,
  // le sélecteur sert déjà la page courante, sans la chaîne de requête.
  return (
    <Suspense fallback={<Links current={current} search="" />}>
      <WithSearch current={current} />
    </Suspense>
  );
}
