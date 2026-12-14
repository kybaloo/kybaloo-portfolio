import {useLocale} from 'next-intl';
import type {Project} from '@/content/types';
import type {Locale} from '@/i18n/routing';
import {hasStudy} from '@/modules/case-study/has-study';
import {previewOf} from './preview';
import {PreviewPanel} from './preview-panel';

/**
 * L'aperçu que désigne `?preview=<projet>`. À poser une fois par page, dans un `<Suspense>`,
 * avec les projets de ses `PreviewLink`. Au navigateur ne part que ce que le panneau montre.
 */
export function ProjectPreview({projects}: {projects: Project[]}) {
  const locale = useLocale() as Locale;
  return (
    <PreviewPanel
      previews={projects.map((project) => previewOf(project, locale, hasStudy(project.slug)))}
    />
  );
}
