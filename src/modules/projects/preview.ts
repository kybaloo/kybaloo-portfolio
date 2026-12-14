import type {CategoryId, Localized, Project} from '@/content/types';
import type {Locale} from '@/i18n/routing';

/** Ce que l'aperçu montre d'un projet, dans une seule langue. Rien d'autre ne va au navigateur. */
export interface Preview {
  slug: string;
  name: string;
  category: CategoryId;
  lead: string;
  /** Les rubriques rédigées, dans l'ordre de la conception. */
  facts: {key: FactKey; text: string | string[]}[];
  /** Absente : le motif du projet. */
  cover?: {src: string; width: number; height: number; alt: string; illustration?: true};
  /** Une étude de cas est rédigée. */
  study: boolean;
  live?: {url: string; label?: string};
  source?: string;
}

type FactKey = 'context' | 'problem' | 'solution' | 'role' | 'contributions' | 'stack';

export function previewOf(project: Project, locale: Locale, study: boolean): Preview {
  const {slug, name, category, lead, cover, links} = project;
  const local = <T>(text?: Localized<T>) => text?.[locale];
  const facts: {key: FactKey; text?: string | string[]}[] = [
    {key: 'context', text: local(project.context)},
    {key: 'problem', text: local(project.problem)},
    {key: 'solution', text: local(project.solution)},
    {key: 'role', text: local(project.role)},
    {key: 'contributions', text: local(project.contributions)},
    {key: 'stack', text: project.stack.join(', ')},
  ];

  return {
    slug,
    name,
    category,
    lead: lead[locale],
    facts: facts.filter((fact): fact is Preview['facts'][number] =>
      Boolean(fact.text && [fact.text].flat().some((part) => part.trim())),
    ),
    cover: cover && {
      src: cover.image[locale].src,
      width: cover.image[locale].width,
      height: cover.image[locale].height,
      alt: cover.alt[locale],
      ...(cover.illustration && {illustration: true}),
    },
    study,
    live: links.live && {url: links.live.url, label: local(links.live.label)},
    source: links.source,
  };
}
