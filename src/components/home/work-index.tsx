import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import Image from 'next/image';
import {Suspense} from 'react';
import {buttonVariants} from '@/components/ui/button';
import {getFeaturedProjects} from '@/content';
import type {Project} from '@/content/types';
import {RibbonImage} from '@/fil/ribbon-image';
import {Link} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import {CursorPeek} from '@/modules/projects/cursor-peek';
import {ProjectPreview} from '@/modules/projects/project-preview';
import {PreviewLink} from '@/modules/projects/use-preview';
import styles from './work-index.module.css';

/**
 * Image décorative : le nom et la phrase disent déjà tout. Sans capture, le motif du projet.
 * `row` : dans sa ligne, sans souris. `peek` : près du curseur. Paresseuse dans les deux cas :
 * sinon React la demande dès l'arrivée de la page, même si rien ne la montre.
 */
function Shot({slug, cover, place}: Pick<Project, 'slug' | 'cover'> & {place: 'row' | 'peek'}) {
  const locale = useLocale() as Locale;
  const className = cn(styles.shot, place === 'row' && styles.inRow);
  if (!cover) {
    return (
      <span className={className}>
        <RibbonImage name={`${slug}-motif`} />
      </span>
    );
  }
  return (
    <span className={className}>
      <Image
        src={cover.image[locale]}
        alt=""
        sizes={
          place === 'row'
            ? '(max-width: 819px) calc(100vw - 40px), 34vw'
            : '(min-width: 1467px) 440px, 30vw'
        }
      />
    </span>
  );
}

/** Index des projets choisis : le nom d'abord. */
export function WorkIndex() {
  const t = useTranslations('home.work');
  const locale = useLocale() as Locale;
  const projects = getFeaturedProjects();

  return (
    <section id="work" className={cn(styles.work, 'on-forest')}>
      <div className="mx-auto max-w-page px-gutter">
        <h2 className={cn('title-section', styles.title)}>
          {t.rich('title', {em: (chunks) => <em>{chunks}</em>})}
        </h2>

        <CursorPeek
          shots={projects.map(({slug, cover}) => (
            <Shot key={slug} slug={slug} cover={cover} place="peek" />
          ))}
        >
          <ul className={styles.list}>
            {projects.map(({slug, name, tagline, cover}) => (
              <li key={slug}>
                <PreviewLink slug={slug} className={styles.project}>
                  <h3>{name}</h3>
                  <p>{tagline[locale]}</p>
                  <Shot slug={slug} cover={cover} place="row" />
                </PreviewLink>
              </li>
            ))}
          </ul>
        </CursorPeek>

        <Link
          href="/work"
          className={cn(buttonVariants({variant: 'link'}), 'mt-12 whitespace-normal')}
        >
          {t('all')}
        </Link>
      </div>

      <Suspense>
        <ProjectPreview projects={projects} />
      </Suspense>
    </section>
  );
}
