import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test} from '@playwright/test';
import {draftNames} from './drafts';

/** Les noms en brouillon écrits dans un texte, quelle que soit leur casse. */
function draftsIn(text: string, names = draftNames()): string[] {
  const lower = text.toLowerCase();
  return names.filter((name) => lower.includes(name.toLowerCase()));
}

test('aucun brouillon dans les pages servies @public', async ({request}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url!));
  expect(pages).not.toEqual([]);

  for (const {pathname} of pages) {
    const response = await request.get(pathname);
    expect(response.status(), pathname).toBe(200);
    // Le HTML contient aussi les données passées aux composants clients.
    expect.soft(draftsIn(await response.text()), pathname).toEqual([]);
  }
});

// Un composant client qui importerait `@/content/projects` enverrait tous les projets au
// navigateur, sans que le HTML en montre rien.
test('aucun brouillon dans les scripts ni les styles envoyés au navigateur @public', () => {
  const root = '.next/static';
  const files = readdirSync(root, {recursive: true})
    .map(String)
    .filter((file) => /\.(js|css)$/.test(file) && !/^media[\\/]/.test(file));
  for (const type of ['.js', '.css']) {
    expect(files.filter((file) => file.endsWith(type)).length, type).toBeGreaterThan(0);
  }

  const names = draftNames();
  for (const file of files) {
    // Le nom du fichier d'une capture est accepté, et lui seul : « static/media/codarena.0a1b.webp ».
    const text = readFileSync(join(root, file), 'utf8').replace(/static\/media\/[\w.~-]+/g, '');
    expect.soft(draftsIn(text, names), file).toEqual([]);
  }
});
