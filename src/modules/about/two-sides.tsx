import {cn} from 'cn';
import {useTranslations} from 'next-intl';
import {PHONE_MEDIA} from '@/fil/ribbon';
import styles from './two-sides.module.css';

/** Façon de penser : deux faisceaux, le métier et la technique, finissent en un seul. */
export function TwoSides() {
  const t = useTranslations('about.sides');

  const side = (name: 'business' | 'technical') => (
    <div>
      <h3 className="text-xl">{t(`${name}.title`)}</h3>
      <p>{t(`${name}.text`)}</p>
    </div>
  );

  return (
    <section className={cn(styles.two, 'mx-auto max-w-page px-gutter')}>
      <h2 className="title-section">
        {t.rich('title', {
          line: (chunks) => <span className={styles.line}>{chunks}</span>,
          em: (chunks) => <em>{chunks}</em>,
        })}
      </h2>
      <div className={styles.sides}>
        {side('business')}
        <picture>
          <source media={PHONE_MEDIA} srcSet="/fil/tresse-tel.svg" />
          <img
            src="/fil/tresse.svg"
            alt=""
            width={240}
            height={520}
            loading="lazy"
            decoding="async"
            className={styles.braid}
          />
        </picture>
        {side('technical')}
      </div>
    </section>
  );
}
