import {useTranslations} from 'next-intl';
import styles from './beyond.module.css';

/** Deuxième temps de la scène : ce que le travail est, au-delà du code. */
export function Beyond() {
  const t = useTranslations('home.beyond');

  return (
    <section data-scene="beyond" className={styles.beyond}>
      <h2 className={styles.title}>
        {t.rich('title', {
          line: (chunks) => <span className={styles.line}>{chunks}</span>,
          // Deux éléments par mot : l'animation le fait monter de derrière sa ligne.
          word: (chunks) => (
            <span className={styles.word}>
              <span data-word>{chunks}</span>
            </span>
          ),
          em: (chunks) => <em>{chunks}</em>,
        })}
      </h2>
      <p>{t('text')}</p>
    </section>
  );
}
