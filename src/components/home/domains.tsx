import {useLocale, useTranslations} from 'next-intl';
import {getDomains} from '@/content';
import {Link} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import styles from './domains.module.css';

/** Dernier temps de la scène : cinq lignes, que tiendront cinq faisceaux de fils. */
export function Domains() {
  const t = useTranslations('nav');
  const locale = useLocale() as Locale;

  return (
    <section data-scene="domains" aria-label={t('expertise')} className={styles.domains}>
      <ul className={styles.list}>
        {getDomains().map(({id, name, line}) => (
          <li key={id} data-row className={styles.item}>
            <Link href={`/expertise#${id}`} className={styles.row}>
              <h3>{name[locale]}</h3>
              <p>{line[locale]}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
