import {cn} from 'cn';
import {useTranslations} from 'next-intl';
import {buttonVariants} from '@/components/ui/button';
import {Link} from '@/i18n/navigation';
import {SITE} from '@/lib/site';
import row from './actions.module.css';
import run from './run.module.css';
import styles from './talk.module.css';

/** Fin de la page : les fils n'en font plus qu'un, qui souligne l'adresse. */
export function Talk() {
  const t = useTranslations('home.talk');
  const [user, domain] = SITE.email.split('@');

  return (
    <section className={styles.talk}>
      <h2 className={cn('title-section', run.title, styles.title)}>
        {t.rich('title', {
          line: (chunks) => <span className={styles.line}>{chunks}</span>,
          em: (chunks) => <em>{chunks}</em>,
        })}
      </h2>
      <p className={styles.text}>{t('text')}</p>

      <a data-thread="mail" href={`mailto:${SITE.email}`} className={styles.mail}>
        {/* Trop longue pour un téléphone, elle se coupe avant l'arobase. */}
        <span>
          {user}
          <wbr />@{domain}
        </span>
      </a>

      <div className={cn(row.actions, styles.actions)}>
        <Link href="/contact" className={buttonVariants()}>
          {t('send')}
        </Link>
        <a
          href={SITE.linkedin}
          target="_blank"
          rel="noopener"
          className={buttonVariants({variant: 'link'})}
        >
          LinkedIn
        </a>
        <a
          href={SITE.github}
          target="_blank"
          rel="noopener"
          className={buttonVariants({variant: 'link'})}
        >
          GitHub
        </a>
      </div>
    </section>
  );
}
