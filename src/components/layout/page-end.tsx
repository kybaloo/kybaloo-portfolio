import {cn} from 'cn';
import {useTranslations} from 'next-intl';
import row from '@/components/home/actions.module.css';
import {buttonVariants} from '@/components/ui/button';
import {RibbonImage} from '@/fil/ribbon-image';
import {Link} from '@/i18n/navigation';
import {SITE} from '@/lib/site';
import styles from './page-end.module.css';

/**
 * Fin de page : l'invitation de l'accueil, sur la forêt, devant le ruban de la page. À poser en
 * dernier dans `<PageTransition>` ; le pied de page vient juste dessous.
 */
export function PageEnd({page}: {page: 'work' | 'about' | 'expertise'}) {
  const t = useTranslations('home.talk');
  const [user, domain] = SITE.email.split('@');

  return (
    <section className={cn(styles.end, 'on-forest')}>
      <RibbonImage name={`fin-${page}`} tone="forest" className={styles.ribbon} />
      <div className="relative mx-auto max-w-page px-gutter">
        <h2 className="title-section">
          {t.rich('title', {
            line: (chunks) => <span className={styles.line}>{chunks}</span>,
            em: (chunks) => <em>{chunks}</em>,
          })}
        </h2>
        <p className={styles.text}>{t('text')}</p>
        <div className={cn(row.actions, styles.actions)}>
          <Link href="/contact" className={buttonVariants({variant: 'ivory'})}>
            {t('send')}
          </Link>
          <a href={`mailto:${SITE.email}`} className={buttonVariants({variant: 'link'})}>
            {/* Trop longue pour un texte très agrandi, elle se coupe avant l'arobase. */}
            <span className={styles.mail}>
              {user}
              <wbr />@{domain}
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
