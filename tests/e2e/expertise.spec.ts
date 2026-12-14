import {expect, test, type Page} from '@playwright/test';
import {JOBS} from '../../src/content/career';
import {DOMAINS} from '../../src/content/domains';
import {muteObservers, progressOf} from './drawings';
import {anyPanel, closeButton, hydrated, settled} from './preview';

const IDS = DOMAINS.map(({id}) => id);
const WHERE = {en: 'Where', fr: 'Où'};

const section = (page: Page, id: string) => page.locator(`main section[aria-labelledby="${id}"]`);
const rows = (page: Page, id: string) => section(page, id).locator('dt');
const drawing = (id: string) => `main section[aria-labelledby="${id}"] > div:first-child`;

/** Le titre juste sous la barre, et non derrière elle ni au milieu de l'écran. */
async function expectUnderBar(page: Page, id: string) {
  const bar = (await page.getByRole('banner').boundingBox())!;
  const under = async () => {
    const {y} = (await page.locator(`h2#${id}`).boundingBox())!;
    return y >= bar.height - 1 && y <= bar.height + 48;
  };
  await expect.poll(under, id).toBe(true);
}

for (const [width, height] of [
  [1440, 900],
  [375, 812],
] as const) {
  test.describe(`ancres à ${width} px`, () => {
    test.use({viewport: {width, height}});

    test('arrivée directe', async ({page}) => {
      for (const id of IDS) {
        await page.goto('about:blank');
        await page.goto(`/en/expertise#${id}`);
        await hydrated(page);
        await expectUnderBar(page, id);
      }
    });

    test('clic, puis Retour', async ({page}) => {
      await page.goto('/fr/expertise');
      await hydrated(page);
      const links = page.getByRole('navigation', {name: 'Domaines'}).getByRole('link');
      await expect(links).toHaveText(DOMAINS.map(({name}) => name.fr));
      for (const [index, id] of IDS.entries()) {
        await links.nth(index).click();
        await expect(page).toHaveURL(new RegExp(`/fr/expertise#${id}$`));
        await expectUnderBar(page, id);
        await page.goBack();
        await expect(page).toHaveURL(/\/fr\/expertise$/);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(200);
      }
    });

    test('depuis l’accueil, puis Retour', async ({page}) => {
      await page.emulateMedia({reducedMotion: 'reduce'});
      await page.goto('/en');
      await hydrated(page);
      for (const id of ['strategy', 'data', 'infrastructure']) {
        await page.locator(`main a[href$="/expertise#${id}"]`).click();
        await expect(page).toHaveURL(new RegExp(`/en/expertise#${id}$`));
        await expectUnderBar(page, id);
        await page.goBack();
        await expect(page).toHaveURL(/\/en$/);
        await expect(page.locator(`main a[href$="/expertise#${id}"]`)).toBeInViewport();
      }
    });
  });
}

for (const locale of ['en', 'fr'] as const) {
  test(`un domaine sans exemple n’a pas de ligne « Where », et aucun pourcentage (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/expertise`);
    for (const {id, seen, tools} of DOMAINS) {
      const labels = await rows(page, id).allTextContents();
      expect(labels, id).toHaveLength(2 + (tools[locale].length ? 1 : 0) + (seen.length ? 1 : 0));
      expect(labels.includes(WHERE[locale]), id).toBe(seen.length > 0);
    }
    expect(await page.locator('main').innerText()).not.toContain('%');
  });

  test(`un projet ou un poste à confirmer n’est jamais cité (${locale}) @public`, async ({
    page,
  }) => {
    // Les projets publiés sont ceux de la page Work : leur fichier ne s'importe pas ici.
    await page.goto(`/${locale}/work`);
    const slugs = () =>
      page
        .locator('main [data-preview]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('data-preview')!));
    const published = new Set(await slugs());
    expect(published).toContain('issuesync');
    const confirmed = new Set(JOBS.filter((j) => j.status === 'published').map((j) => j.company));

    await page.goto(`/${locale}/expertise`);
    expect((await slugs()).filter((slug) => !published.has(slug))).toEqual([]);
    for (const {id, seen} of DOMAINS) {
      const shown = seen.filter(
        ({project, company}) =>
          (!project || published.has(project)) && (!company || confirmed.has(company)),
      );
      await expect(section(page, id).locator('dd li'), id).toHaveCount(shown.length);
      expect((await rows(page, id).allTextContents()).includes(WHERE[locale]), id).toBe(
        shown.length > 0,
      );
    }
    const text = await page.locator('main').innerText();
    for (const {company} of JOBS.filter(({status}) => status === 'draft')) {
      expect(text).not.toContain(company);
    }
    expect(text).not.toContain('%');
  });
}

test('fermer l’aperçu rend le focus au lien suivi, pas au premier qui cite ce projet', async ({
  page,
}) => {
  await page.goto('/en/expertise');
  await hydrated(page);
  const link = section(page, 'software').getByRole('link', {name: 'SmartLoan'});
  await link.click();
  await expect(anyPanel(page)).toBeVisible();
  await settled(page);
  await closeButton(page).click();
  await expect(anyPanel(page)).toHaveCount(0);
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
});

test.describe('dessins', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('les cinq s’affichent', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/en/expertise');
    for (const id of IDS) {
      const image = section(page, id).locator('img');
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveAttribute('src', `/fil/domaine-${id}.svg`);
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
        .toBeGreaterThan(0);
      expect(await progressOf(page, drawing(id))).toEqual([]);
      await expect(image).toHaveCSS('clip-path', 'none');
    }
  });

  test('chacun se découvre une fois, quand on le voit', async ({page}) => {
    await page.goto('/en/expertise');
    await page.waitForTimeout(4000); // plus long que le délai de secours
    expect(await progressOf(page, drawing('strategy'))).toEqual([]);
    expect(await progressOf(page, drawing('data'))).toEqual([0]);
    await section(page, 'data').locator('img').scrollIntoViewIfNeeded();
    await expect.poll(async () => (await progressOf(page, drawing('data')))[0]).toBeGreaterThan(0);
    await expect.poll(() => progressOf(page, drawing('data'))).toEqual([]);
    await page.evaluate(() => scrollTo(0, 0));
    await section(page, 'data').locator('img').scrollIntoViewIfNeeded();
    expect(await progressOf(page, drawing('data'))).toEqual([]);
  });

  test('un observateur muet ne cache rien', async ({page}) => {
    await muteObservers(page);
    await page.goto('/en/expertise');
    for (const id of IDS) {
      await expect.poll(() => progressOf(page, drawing(id)), {timeout: 8000}).toEqual([]);
      await expect(section(page, id).locator('img')).toHaveCSS('clip-path', 'none');
    }
  });
});

test.describe('sans JavaScript', () => {
  test.use({javaScriptEnabled: false});

  test('les dessins sont entiers', async ({page}) => {
    await page.goto('/en/expertise');
    for (const id of IDS) {
      await expect(section(page, id).locator('img')).toHaveCSS('clip-path', 'none');
    }
  });
});
