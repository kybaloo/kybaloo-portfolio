import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import type {CSSProperties} from 'react';
import type {Project} from '@/content/types';
import {RibbonImage} from '@/fil/ribbon-image';
import {Link} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import styles from './next-project.module.css';
import {Part} from './part';
import {posterEms} from './poster';

/** Fin de l'étude : tout le bandeau mène au projet qui suit. */
export function NextProject({project: {slug, name, tagline}}: {project: Project}) {
  const t = useTranslations('study');
  const locale = useLocale() as Locale;

  return (
    <Part id="related">
      <Link href={`/work/${slug}`} className={cn(styles.next, 'on-forest')}>
        <RibbonImage name={`${slug}-suite`} tone="forest" className={styles.ribbon} />
        <p className={styles.intro}>
          {t('next')}
          <br />
          {tagline[locale]}
        </p>
        <h2 className={styles.name} style={{'--ems': posterEms(name)} as CSSProperties}>
          {name}
        </h2>
      </Link>
    </Part>
  );
}
