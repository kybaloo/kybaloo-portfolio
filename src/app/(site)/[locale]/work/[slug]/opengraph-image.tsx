import {getProject, getProjects} from '@/content';
import {routing, type Locale} from '@/i18n/routing';
import {shareImage} from '@/lib/share-image';

export {alt, contentType, size} from '@/lib/share-image';

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => getProjects().map(({slug}) => ({locale, slug})));
}

export default async function Image({params}: {params: Promise<{locale: Locale; slug: string}>}) {
  const {locale, slug} = await params;
  const project = getProject(slug);
  // Next.js ignore `dynamicParams` pour ces images : sans ce test, le nom d'un brouillon
  // s'afficherait à qui devine son adresse.
  if (!project) return new Response('Not found', {status: 404});

  return shareImage({
    locale,
    lines: [project.name],
    caption: project.tagline[locale],
    seed: project.name,
    cover: true,
  });
}
