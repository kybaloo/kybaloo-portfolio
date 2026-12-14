import {routing} from '@/i18n/routing';
import type {Domain, Job, Localized, Project} from './types';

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
      if (!project.context) errors.push('publié sans « context »');
      for (const field of FEATURED_NEEDS) {
        if (featured !== undefined && !project[field]) {
          errors.push(`mis en avant sans « ${field} »`);
        }
      }
    }

    return errors.map((error) => `${slug} : ${error}`);
  });
}

/** Les exemples de domaine qui ne désignent rien de connu : un brouillon y passerait inaperçu. */
export function domainErrors(domains: Domain[], projects: Project[], jobs: Job[]): string[] {
  const slugs = new Set(projects.map(({slug}) => slug));
  const companies = new Set(jobs.map(({company}) => company));

  return domains.flatMap(({id, seen}) =>
    seen.flatMap(({project, company}) => {
      const errors: string[] = [];
      if (project === undefined && company === undefined) {
        errors.push('exemple sans « project » ni « company »');
      }
      if (project !== undefined && !slugs.has(project)) {
        errors.push(`projet « ${project} » inconnu`);
      }
      if (company !== undefined && !companies.has(company)) {
        errors.push(`entreprise « ${company} » inconnue`);
      }
      return errors.map((error) => `${id} : ${error}`);
    }),
  );
}
