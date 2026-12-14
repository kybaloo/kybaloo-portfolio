import {useLocale} from 'next-intl';
import type {CategoryId, Project} from '@/content/types';
import type {Locale} from '@/i18n/routing';
import {PlateBoard} from './plate-board';

/**
 * Les projets en planches, avec un filtre par catégorie dès qu'il y en a deux. Au navigateur ne
 * part que ce que la page montre, dans une seule langue. L'aperçu se pose à côté, une fois par
 * page : voir `ProjectPreview`.
 */
export function ProjectPlates({
  projects,
  categories,
}: {
  projects: Project[];
  categories: CategoryId[];
}) {
  const locale = useLocale() as Locale;

  return (
    <PlateBoard
      categories={categories}
      plates={projects.map(({slug, name, category, tagline, cover}) => ({
        slug,
        name,
        category,
        tagline: tagline[locale],
        cover: cover && {
          src: cover.image[locale].src,
          width: cover.image[locale].width,
          height: cover.image[locale].height,
        },
      }))}
    />
  );
}
