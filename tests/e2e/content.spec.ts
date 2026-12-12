import {readFileSync} from 'node:fs';
import {expect, test} from '@playwright/test';
import {JOBS} from '../../src/content/career';

/**
 * Projets et entreprises encore en brouillon. Les projets sont lus dans le texte
 * du fichier : Playwright ne sait pas importer les captures dont il dépend.
 */
function draftNames(): string[] {
  const source = readFileSync('src/content/projects.ts', 'utf8');
  const projects = source.matchAll(/name: '([^']+)',(?:\s*\/\/.*)*\s*status: 'draft'/g);
  const names = [...projects].map(([, name]) => name!);
  expect(names, 'brouillons reconnus').toHaveLength(source.split("status: 'draft'").length - 1);
  return [...names, ...JOBS.filter(({status}) => status === 'draft').map(({company}) => company)];
}

test('aucun brouillon dans les pages servies @public', async ({request}) => {
  const names = draftNames();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url!));
  expect(pages).not.toEqual([]);

  for (const {pathname} of pages) {
    const response = await request.get(pathname);
    expect(response.status(), pathname).toBe(200);
    // Le HTML contient aussi les données passées aux composants clients.
    const html = (await response.text()).toLowerCase();
    expect
      .soft(
        names.filter((name) => html.includes(name.toLowerCase())),
        pathname,
      )
      .toEqual([]);
  }
});
