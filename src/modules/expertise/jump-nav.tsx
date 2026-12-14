import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import {buttonVariants} from '@/components/ui/button';
import type {Domain} from '@/content/types';
import type {Locale} from '@/i18n/routing';

/** Un lien par domaine. De simples ancres : elles marchent sans script, et Retour ramène ici. */
export function JumpNav({domains}: {domains: Domain[]}) {
  const t = useTranslations('expertise');
  const locale = useLocale() as Locale;

  return (
    <nav aria-label={t('domains')}>
      <ul className="flex flex-col items-start gap-x-8 md:flex-row md:flex-wrap">
        {domains.map(({id, name}) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className={cn(buttonVariants({variant: 'link'}), 'whitespace-normal')}
            >
              {name[locale]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
