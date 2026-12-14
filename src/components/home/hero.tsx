import {cn} from 'cn';
import {useTranslations} from 'next-intl';
import type {CSSProperties, ReactNode} from 'react';
import {buttonVariants} from '@/components/ui/button';
import {RibbonImage} from '@/fil/ribbon-image';
import {Link} from '@/i18n/navigation';
import row from './actions.module.css';
import styles from './hero.module.css';
import {HomeScene} from './home-scene';
import {WovenWord} from './woven-word';

const LINES = ['line1', 'line2', 'line3', 'line4'] as const;

/**
 * Haut de l'accueil : le titre, puis les autres temps de la scène, passés en
 * `children`. Les attributs `data-*` sont les prises de l'animation (`src/fil/scene`).
 */
export function Hero({children}: {children: ReactNode}) {
  const t = useTranslations('home.hero');

  return (
    <HomeScene className={styles.track}>
      <div data-scene="stage" className={styles.stage}>
        <div className={styles.opening}>
          {/* Paresseux : caché tant que la scène peut démarrer, il n'est alors jamais demandé. */}
          <RibbonImage
            name="accueil"
            layer="back"
            fetchPriority="high"
            className={cn(styles.ribbon, styles.back)}
          />

          <section data-scene="hero" className={styles.hero}>
            <h1 aria-label={t('title')} className={styles.title}>
              {LINES.map((line, index) => {
                const last = index === LINES.length - 1;
                return (
                  <span
                    key={line}
                    data-line
                    aria-hidden
                    className={styles.line}
                    style={{'--index': index} as CSSProperties}
                  >
                    <span data-outline className={styles.outline}>
                      {t(line)}
                      {/* Le mot tissé a ses propres contours : ici, il n'a que sa place. */}
                      {last && (
                        <>
                          {' '}
                          <em>{t('accent')}</em>
                        </>
                      )}
                    </span>
                    <span data-fill className={styles.fill}>
                      <span data-ink className={styles.ink}>
                        {t(line)}
                        {last && (
                          <>
                            {' '}
                            <WovenWord>{t('accent')}</WovenWord>
                          </>
                        )}
                      </span>
                    </span>
                  </span>
                );
              })}
            </h1>
          </section>

          <RibbonImage
            name="accueil"
            layer="front"
            fetchPriority="high"
            className={cn(styles.ribbon, styles.front)}
          />

          <div data-scene="pocket" className={styles.pocket}>
            <p>{t('intro')}</p>
            <div className={cn(row.actions, styles.actions)}>
              <a href="#work" className={buttonVariants()}>
                {t('work')}
              </a>
              <Link href="/contact" className={buttonVariants({variant: 'link'})}>
                {t('contact')}
              </Link>
            </div>
          </div>
        </div>

        {children}
      </div>
    </HomeScene>
  );
}
