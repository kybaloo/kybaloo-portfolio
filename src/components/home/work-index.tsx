import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import Image from 'next/image';
import {buttonVariants} from '@/components/ui/button';
import {getFeaturedProjects} from '@/content';
import type {Project} from '@/content/types';
import {RibbonImage} from '@/fil/ribbon-image';
import {Link} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import styles from './work-index.module.css';

/** Image décorative : le nom et la phrase disent déjà tout. Sans capture, le motif du projet. */
function Shot({slug, cover}: Pick<Project, 'slug' | 'cover'>) {
  if (!cover) {
    return (
      <span className={styles.shot}>
        <RibbonImage name={`${slug}-motif`} />
      </span>
    );
  }
  return (
    <span className={cn(styles.shot, styles.duotone)}>
      <Image src={cover.image} alt="" sizes="(max-width: 819px) calc(100vw - 40px), 34vw" />
    </span>
  );
}

/** Index des projets choisis : le nom d'abord. */
export function WorkIndex() {
  const t = useTranslations('home.work');
  const locale = useLocale() as Locale;

  return (
    <section id="work" className={cn(styles.work, 'on-forest')}>
      <div className="mx-auto max-w-page px-gutter">
        <h2 className={cn('title-section', styles.title)}>
          {t.rich('title', {em: (chunks) => <em>{chunks}</em>})}
        </h2>

        <ul className={styles.list}>
          {getFeaturedProjects().map(({slug, name, tagline, cover}) => (
            <li key={slug}>
              {/* Tâche 11 : retirer `prefetch` quand /work/<slug> existe. D'ici là,
                  chaque ligne vue demanderait une page 404 et l'écrirait en console. */}
              <Link href={`/work/${slug}`} prefetch={false} className={styles.project}>
                <h3>{name}</h3>
                <p>{tagline[locale]}</p>
                <Shot slug={slug} cover={cover} />
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/work"
          className={cn(
            buttonVariants({variant: 'link'}),
            'mt-12 pt-2.75 pb-4.25 whitespace-normal',
          )}
        >
          {t('all')}
        </Link>
      </div>
    </section>
  );
}
