import {expect, test, type APIRequestContext} from '@playwright/test';
import {draftNames, draftProjects} from './drafts';

/** Poids demandé par WhatsApp : https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews */
const HEAVIEST = 600_000;

const LANGUAGES = ['en', 'fr', 'x-default'];

/** Les adresses annoncées aux moteurs, complètes. */
async function sitemap(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get('/sitemap.xml')).text();
  const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url!);
  expect(pages).not.toEqual([]);
  return pages;
}

/** Le serveur testé, quelle que soit l'adresse publique du site. */
const local = (url: string) => new URL(url).pathname;

/** Le serveur ferme une connexion restée sans rien dire, parfois juste quand elle resservait. */
const RETRY = {maxRetries: 2};

async function html(request: APIRequestContext, path: string): Promise<string> {
  const response = await request.get(path, RETRY);
  expect(response.status(), path).toBe(200);
  return response.text();
}

/** La seule valeur d'une balise ; un doublon ou un oubli fait échouer le test. */
function only(source: string, pattern: RegExp, what: string): string {
  const found = [...source.matchAll(pattern)].map(([, value]) => value!);
  expect(found, what).toHaveLength(1);
  return found[0]!;
}
const meta = (source: string, name: string) =>
  only(source, new RegExp(`<meta (?:name|property)="${name}" content="([^"]+)"`, 'g'), name);
const canonical = (source: string) =>
  only(source, /<link rel="canonical" href="([^"]+)"/g, 'canonical');

const structuredData = (source: string): Record<string, unknown>[] =>
  [...source.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(([, json]) =>
    JSON.parse(json!),
  );

// Dans la passe publique, ce sont les pages que verront les moteurs.
for (const pass of ['', ' @public']) {
  test(`chaque page a son titre, sa description, ses adresses et son image${pass}`, async ({
    request,
  }) => {
    const pages = await sitemap(request);
    const seen = {titles: new Set(), descriptions: new Set(), images: new Set()};

    for (const url of pages) {
      const source = await html(request, local(url));
      const [, locale, path] = local(url).match(/^\/(en|fr)(.*)$/)!;
      const origin = new URL(url).origin;

      const title = only(source, /<head>.*?<title>([^<]+)<\/title>.*?<\/head>/gs, 'title');
      const description = meta(source, 'description');
      seen.titles.add(title);
      seen.descriptions.add(description);
      expect.soft(title, url).toContain('Florentin Tchangai');
      for (const network of ['og', 'twitter']) {
        expect.soft(meta(source, `${network}:title`), url).toBe(title);
        expect.soft(meta(source, `${network}:description`), url).toBe(description);
      }

      expect.soft(canonical(source)).toBe(url);
      expect.soft(meta(source, 'og:url')).toBe(url);
      expect.soft(meta(source, 'og:locale')).toBe(locale === 'fr' ? 'fr_FR' : 'en_US');
      const alternates = [
        ...source.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g),
      ].map(([, language, href]) => [language, href]);
      expect
        .soft(alternates, url)
        .toEqual(LANGUAGES.map((l) => [l, `${origin}/${l === 'x-default' ? 'en' : l}${path}`]));

      expect.soft(meta(source, 'twitter:card')).toBe('summary_large_image');
      const image = meta(source, 'og:image');
      seen.images.add(image);
      expect.soft(meta(source, 'og:image:alt')).toBe('Florentin Tchangai');
      const response = await request.get(local(image), RETRY);
      expect(response.status(), image).toBe(200);
      expect.soft(response.headers()['content-type']).toBe('image/png');
      const png = await response.body();
      // Largeur et hauteur d'un PNG : deux entiers, au seizième octet.
      expect.soft([png.readUInt32BE(16), png.readUInt32BE(20)], image).toEqual([1200, 630]);
      expect.soft(png.length, image).toBeLessThan(HEAVIEST);
    }

    for (const [what, values] of Object.entries(seen)) {
      expect.soft(values.size, `${what} différents`).toBe(pages.length);
    }
  });
}

test('un aperçu ou un filtre ouvert ne change pas l’adresse de référence', async ({request}) => {
  for (const path of ['/en/work', '/fr/work', '/en/expertise']) {
    const source = await html(request, `${path}?preview=issuesync&filter=software`);
    expect(new URL(canonical(source)).pathname).toBe(path);
    expect(canonical(source)).not.toContain('?');
  }
});

test('une langue inventée n’a pas d’image de partage', async ({request}) => {
  for (const page of ['/en', '/en/about', '/en/work/issuesync']) {
    const image = local(meta(await html(request, page), 'og:image'));
    const invented = image.replace(/^\/en/, '/a.b');
    expect((await request.get(invented)).status(), invented).toBe(404);
  }
});

const ROBOTS = /<meta name="robots" content="([^"]+)"/g;

test('un site qui montre ses brouillons refuse les moteurs', async ({request}) => {
  for (const page of ['/en', '/fr/work', '/en/work/issuesync']) {
    expect(only(await html(request, page), ROBOTS, 'robots'), page).toBe('noindex, nofollow');
  }
});

test('le site public accepte les moteurs @public', async ({request}) => {
  for (const url of await sitemap(request)) {
    expect([...(await html(request, local(url))).matchAll(ROBOTS)], url).toEqual([]);
  }
});

test('un brouillon n’a ni entrée dans le sitemap, ni page, ni image @public', async ({request}) => {
  const pages = (await sitemap(request)).map(local);
  const image = local(meta(await html(request, '/en/work/issuesync'), 'og:image'));

  for (const {slug} of draftProjects()) {
    expect(pages.filter((page) => page.endsWith(`/${slug}`))).toEqual([]);
    for (const path of [`/en/work/${slug}`, image.replace('issuesync', slug)]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  }
});

test('les données structurées ne disent que des faits publiés @public', async ({request}) => {
  const names = draftNames().map((name) => name.toLowerCase());
  const unconfirmed = ['worksFor', 'alumniOf', 'hasOccupation', 'affiliation', 'image', 'email'];

  for (const url of await sitemap(request)) {
    const path = local(url);
    const data = structuredData(await html(request, path));
    const types = data.map((item) => item['@type']);
    if (/^\/(en|fr)$/.test(path)) expect(types, path).toEqual(['Person', 'WebSite']);
    else if (path.includes('/work/')) {
      // Un projet sans code public n'est pas du code source.
      const source = JSON.stringify(data).includes('"codeRepository"');
      expect(types, path).toEqual([source ? 'SoftwareSourceCode' : 'CreativeWork']);
    } else expect(types, path).toEqual([]);

    const text = JSON.stringify(data);
    expect(names.filter((name) => text.toLowerCase().includes(name))).toEqual([]);
    expect(unconfirmed.filter((key) => text.includes(`"${key}"`))).toEqual([]);
  }
});
