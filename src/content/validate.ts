import {routing} from '@/i18n/routing';
import type {Localized, Project} from './types';

const FEATURED_NEEDS = ['problem', 'solution', 'role'] as const;

const isBlank = (value: string | string[]) =>
  value.length === 0 || [value].flat().some((part) => !part.trim());

/** Ce qui empêche de publier ces projets. Un brouillon peut rester incomplet. */
export function contentErrors(projects: Project[]): string[] {
  return projects.flatMap((project) => {
    const {slug, status, featured, cover, links} = project;
    const errors: string[] = [];

    for (const [name, url] of Object.entries({live: links.live?.url, source: links.source})) {
      if (url !== undefined && ['', '#'].includes(url.trim())) {
        errors.push(`lien « ${name} » vide ou « # »`);
      }
    }

    if (status === 'published') {
      const texts: Record<string, Localized<string | string[]> | undefined> = {
        tagline: project.tagline,
        lead: project.lead,
        context: project.context,
        problem: project.problem,
        solution: project.solution,
        role: project.role,
        contributions: project.contributions,
        'cover.alt': cover?.alt,
        'links.live.label': links.live?.label,
      };
      for (const [field, text] of Object.entries(texts)) {
        for (const locale of routing.locales) {
          if (text && isBlank(text[locale])) errors.push(`« ${field} » manque en ${locale}`);
        }
      }
      for (const field of FEATURED_NEEDS) {
        if (featured !== undefined && !project[field]) {
          errors.push(`mis en avant sans « ${field} »`);
        }
      }
    }

    return errors.map((error) => `${slug} : ${error}`);
  });
}
