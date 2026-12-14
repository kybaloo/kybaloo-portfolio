import {readFileSync} from 'node:fs';
import {expect} from '@playwright/test';
import {JOBS} from '../../src/content/career';

/**
 * Projets en brouillon. Ils sont lus dans le texte du fichier : Playwright ne sait pas
 * importer les captures dont il dépend.
 */
export function draftProjects(): {slug: string; name: string}[] {
  const source = readFileSync('src/content/projects.ts', 'utf8');
  const drafts = source.matchAll(
    /slug: '([^']+)',\s*name: '([^']+)',(?:\s*\/\/.*)*\s*status: 'draft'/g,
  );
  const projects = [...drafts].map(([, slug, name]) => ({slug: slug!, name: name!}));
  expect(projects, 'brouillons reconnus').toHaveLength(source.split("status: 'draft'").length - 1);
  return projects;
}

/** Les noms de projets et d'entreprises encore en brouillon. */
export const draftNames = (): string[] => [
  ...draftProjects().map(({name}) => name),
  ...JOBS.filter(({status}) => status === 'draft').map(({company}) => company),
];
