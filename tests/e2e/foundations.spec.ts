import {expect, test} from '@playwright/test';

test.describe('visiteur avec un navigateur en fr-FR', () => {
  test.use({locale: 'fr-FR'});

  test('la racine redirige vers /fr pour un navigateur francophone', async ({page}) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/fr$/);
  });
});

test.describe('visiteur avec un navigateur en en-US', () => {
  test.use({locale: 'en-US'});

  test('la racine redirige vers /en pour un navigateur anglophone', async ({page}) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/en$/);
  });
});

test.describe('visiteur avec une langue non gérée', () => {
  test.use({locale: 'de-DE'});

  test('la racine mène à /en', async ({page}) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/en$/);
  });
});

test('les deux langues répondent et déclarent la bonne locale', async ({page}) => {
  await page.goto('/fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('les pages portent le même chemin dans les deux langues', async ({request}) => {
  for (const path of ['/about', '/work', '/contact', '/expertise']) {
    for (const locale of ['en', 'fr']) {
      const res = await request.get(`/${locale}${path}`);
      expect(res.status(), `/${locale}${path}`).toBe(200);
    }
  }
});

test('les anciens chemins localisés répondent 404', async ({request}) => {
  for (const path of ['/fr/travaux', '/fr/parcours', '/en/writing', '/fr/ecrits']) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
  }
});

test('le sélecteur de langue garde la page courante', async ({page}) => {
  await page.goto('/fr/about');
  await page.getByRole('banner').getByRole('link', {name: 'English'}).click();
  await expect(page).toHaveURL(/\/en\/about$/);
});

test('le sélecteur de langue garde aussi la chaîne de requête', async ({page}) => {
  await page.goto('/fr/about?ref=test');
  const english = page.getByRole('banner').getByRole('link', {name: 'English'});
  // La page est statique : la chaîne de requête n'arrive qu'avec React, sur un lien neuf.
  await expect(english).toHaveAttribute('href', '/en/about?ref=test');
  await english.click();
  await expect(page).toHaveURL(/\/en\/about\?ref=test$/);
});

test('hreflang : /en et /fr avec le même chemin, x-default vers /en', async ({request}) => {
  const res = await request.get('/fr');
  const html = await res.text();
  expect(res.headers()['link']).toBeUndefined();
  const links = [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)];
  expect(links).toHaveLength(3);
  const byLang = Object.fromEntries(links.map((m) => [m[1], new URL(m[2]!).pathname]));
  expect(byLang).toMatchObject({en: '/en', fr: '/fr', 'x-default': '/en'});
});

test('le lien d’évitement mène au contenu principal', async ({page}) => {
  await page.goto('/fr');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', {name: 'Aller au contenu'});
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await expect(page.locator('#main')).toBeVisible();
});

test('les anciennes URLs redirigent vers la bonne page, qui répond 200', async ({request}) => {
  for (const [from, to, status] of [
    ['/about', '/en/about', 308],
    ['/resume', '/en/about', 308],
    ['/projects', '/en/work', 308],
    ['/contact', '/en/contact', 308],
    // Provisoire : deviendra /en/insights quand la section existera.
    ['/blog', '/en', 307],
    ['/blog/mon-article', '/en', 307],
  ] as const) {
    const res = await request.get(from, {maxRedirects: 0});
    expect(res.status(), `${from} doit répondre ${status}`).toBe(status);
    expect(res.headers()['location']).toBe(to);
    expect((await request.get(to)).status(), `${to} doit répondre 200`).toBe(200);
  }
});

test('une ancienne URL garde sa chaîne de requête', async ({request}) => {
  const res = await request.get('/about?utm_source=cv&ref=x', {maxRedirects: 0});
  expect(res.headers()['location']).toBe('/en/about?utm_source=cv&ref=x');
  const blog = await request.get('/blog/mon-article?utm_source=cv', {maxRedirects: 0});
  expect(blog.headers()['location']).toBe('/en?utm_source=cv');
});

test('les en-têtes de sécurité sont envoyés, y compris sur /admin', async ({request}) => {
  for (const path of ['/en', '/admin']) {
    const headers = (await request.get(path, {maxRedirects: 0})).headers();
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['x-frame-options'], path).toBe('SAMEORIGIN');
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
  }
});

test('/admin renvoie 410 Gone pour toutes les méthodes', async ({request}) => {
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const) {
    const res = await request.fetch('/admin', {method, maxRedirects: 0});
    expect(res.status(), `${method} /admin doit renvoyer 410`).toBe(410);
  }
});

// Sans JavaScript : la page 404 doit arriver entière du serveur.
test.describe('404', () => {
  test.use({javaScriptEnabled: false});

  for (const [path, locale, title, home] of [
    ['/fr/page-inexistante', 'fr', 'Page introuvable', 'Accueil'],
    ['/en/zzz', 'en', 'Page not found', 'Home'],
    ['/fr/work/zzz/zzz', 'fr', 'Page introuvable', 'Accueil'],
    ['/fr/absent.pdf', 'fr', 'Page introuvable', 'Accueil'],
    // Adresses que le proxy laisse passer : la langue est inconnue.
    ['/foo.txt', 'en', 'Page not found', 'Home'],
    ['/foo/bar.txt', 'en', 'Page not found', 'Home'],
    ['/api/nope', 'en', 'Page not found', 'Home'],
  ] as const) {
    test(`${path} affiche la page du site en « ${locale} »`, async ({page}) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', {level: 1, name: title})).toBeVisible();
      await expect(page.getByRole('main').getByRole('link', {name: home})).toHaveAttribute(
        'href',
        `/${locale}`,
      );
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page).toHaveTitle(`${title} — Florentin Tchangai`);
    });
  }
});

test('une adresse inconnue sans langue mène à la page 404 traduite', async ({page}) => {
  const response = await page.goto('/chemin-au-hasard');
  expect(response?.status()).toBe(404);
  await expect(page).toHaveURL(/\/fr\/chemin-au-hasard$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', {name: 'Page introuvable'})).toBeVisible();
});

test('le fil est servi en SVG, avec les en-têtes de sécurité, et un nom inconnu répond 404', async ({
  request,
}) => {
  const ok = await request.get('/fil/accueil-avant.svg');
  expect(ok.status()).toBe(200);
  expect(ok.headers()['content-type']).toBe('image/svg+xml');
  expect(ok.headers()['x-content-type-options']).toBe('nosniff');
  expect((await ok.text()).startsWith('<svg ')).toBe(true);
  expect((await request.get('/fil/inconnu.svg')).status()).toBe(404);
});
