'use client';

import {clsx} from 'cn/lite';
import {useTranslations} from 'next-intl';
import Image from 'next/image';
import {startTransition, useState, ViewTransition, type CSSProperties} from 'react';
import type {CategoryId} from '@/content/types';
import {RibbonImage} from '@/fil/ribbon-image';
import {CategoryFilter, type Filter} from './category-filter';
import {placesFor, sizesFor, type Place} from './plate-layout';
import styles from './project-plates.module.css';
import {PreviewLink} from './use-preview';

/** Ce qu'une planche montre d'un projet. */
export interface Plate {
  slug: string;
  name: string;
  category: CategoryId;
  tagline: string;
  /** Absente : le motif du projet. */
  cover?: {src: string; width: number; height: number};
}

const placeStyle = ({from, to, ratio, drop, phoneRatio}: Place) =>
  ({
    '--columns': `${from} / ${to}`,
    '--ratio': ratio,
    '--drop': `${drop}vw`,
    '--phone-ratio': phoneRatio,
  }) as CSSProperties;

export function PlateBoard({plates, categories}: {plates: Plate[]; categories: CategoryId[]}) {
  const t = useTranslations('work');
  const tCategories = useTranslations('categories');
  const [active, setActive] = useState<Filter>('all');
  // Le filtre que montrent les planches. Absent : la page telle qu'elle est arrivée.
  const [sorted, setSorted] = useState<Filter>();

  const choose = (filter: Filter) => {
    // Le bouton répond tout de suite, même si un tri précédent n'a pas fini.
    setActive(filter);
    startTransition(() => setSorted(filter));
  };

  const shown =
    sorted === undefined || sorted === 'all'
      ? plates
      : plates.filter(({category}) => category === sorted);
  const places = placesFor(shown.length);

  return (
    <div className="mx-auto max-w-page px-gutter">
      {categories.length > 1 && (
        <>
          <CategoryFilter categories={categories} active={active} onChoose={choose} />
          <p role="status" className="sr-only">
            {sorted &&
              t('result', {
                filter: sorted === 'all' ? t('all') : tCategories(sorted),
                count: shown.length,
              })}
          </p>
        </>
      )}

      <div className={styles.board}>
        <ul className={styles.plates}>
          {shown.map((plate, i) => (
            <ViewTransition
              key={plate.slug}
              name={`planche-${plate.slug}`}
              default="none"
              update="planche"
              enter="planche-entre"
              exit="planche-sort"
            >
              <li className={styles.place} style={placeStyle(places[i]!)}>
                <PreviewLink slug={plate.slug} className={styles.plate}>
                  <Shot plate={plate} place={places[i]!} first={i === 0 && sorted === undefined} />
                  <h2 className={styles.name}>{plate.name}</h2>
                  <p className={styles.tagline}>{plate.tagline}</p>
                </PreviewLink>
              </li>
            </ViewTransition>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Image décorative : le nom et la phrase disent déjà tout. `first` : la plus grande de l'écran à
 * l'arrivée, demandée sans attendre.
 */
function Shot({plate: {slug, cover}, place, first}: {plate: Plate; place: Place; first: boolean}) {
  const priority = first ? ({loading: 'eager', fetchPriority: 'high'} as const) : undefined;

  return (
    <span className={clsx(styles.shot, cover && styles.duotone)}>
      {cover ? (
        <Image {...cover} {...priority} alt="" sizes={sizesFor(place, cover)} />
      ) : (
        <RibbonImage {...priority} name={`${slug}-motif`} className={styles.motif} />
      )}
    </span>
  );
}
