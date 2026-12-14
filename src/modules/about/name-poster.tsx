import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import row from '@/components/home/actions.module.css';
import {buttonVariants} from '@/components/ui/button';
import {getCareerSummary} from '@/content';
import {RibbonImage} from '@/fil/ribbon-image';
import type {Locale} from '@/i18n/routing';
import {SITE} from '@/lib/site';
import styles from './name-poster.module.css';

/** Ouverture de la page : le nom en affiche tient lieu de portrait, traversé par son ruban. */
export function NamePoster() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const summary = getCareerSummary()?.[locale];
  const other = locale === 'en' ? 'fr' : 'en';

  return (
    <>
      <header className={styles.poster}>
        <RibbonImage
          name="about"
          layer="back"
          loading="eager"
          fetchPriority="high"
          className={styles.ribbon}
        />
        <h1 className={styles.name}>
          {SITE.name.split(' ').flatMap((word, index) => [
            index > 0 && ' ', // pour les lecteurs d'écran : chaque mot a sa ligne
            <span key={word}>{word}</span>,
          ])}
        </h1>
        <RibbonImage
          name="about"
          layer="front"
          loading="eager"
          fetchPriority="high"
          className={cn(styles.ribbon, styles.front)}
        />
        <p className={styles.intro}>{t('about.intro')}</p>
      </header>

      {(summary || SITE.cv) && (
        <div className={cn(styles.more, 'mx-auto max-w-page px-gutter')}>
          {summary && <p className={styles.summary}>{summary}</p>}
          {SITE.cv && (
            <div className={row.actions}>
              <a href={SITE.cv[locale]} download className={buttonVariants()}>
                {t('links.cv')}
              </a>
              <a href={SITE.cv[other]} download className={buttonVariants({variant: 'link'})}>
                {t('about.otherCv')}
              </a>
            </div>
          )}
        </div>
      )}
    </>
  );
}
