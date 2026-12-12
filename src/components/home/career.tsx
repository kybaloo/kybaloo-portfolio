import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import {buttonVariants} from '@/components/ui/button';
import {getCareer} from '@/content';
import {formatPeriod} from '@/content/period';
import {Link} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import styles from './career.module.css';
import run from './run.module.css';

/** Un poste par ligne, donc par nœud du fil. Sans poste publié, pas de section. */
export function Career() {
  const t = useTranslations('home.career');
  const locale = useLocale() as Locale;
  const jobs = getCareer();
  if (jobs.length === 0) return null;

  const since = String(Math.min(...jobs.map(({from}) => Number(from.slice(0, 4)))));

  return (
    <section className={styles.career}>
      <h2 className={cn('title-section', run.title)}>
        {t.rich('title', {
          year: since,
          line: (chunks) => <span className={styles.since}>{chunks}</span>,
          em: (chunks) => <em>{chunks}</em>,
        })}
      </h2>

      <ol className={styles.jobs}>
        {jobs.map(({company, from, to, role, facts}) => (
          <li
            key={`${company} ${from}`}
            data-thread="job"
            data-current={to ? undefined : ''}
            className={cn(run.columns, styles.job)}
          >
            <div>
              <h3>{company}</h3>
              <p className={styles.period}>{formatPeriod({from, to}, locale)}</p>
            </div>
            <div className={run.detail}>
              <p className={styles.role}>{role[locale]}</p>
              <ul className={styles.facts}>
                {facts[locale].map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>

      <div className={run.columns}>
        <Link
          href="/about#career"
          className={cn(
            buttonVariants({variant: 'link'}),
            'justify-self-start pt-2.75 pb-4.25 whitespace-normal',
          )}
        >
          {t('all')}
        </Link>
      </div>
    </section>
  );
}
