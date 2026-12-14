import {expect, test, type Page} from '@playwright/test';
import {CAREER_SUMMARY, JOBS} from '../../src/content/career';
import {EDUCATION} from '../../src/content/education';
import {muteObservers, progressOf} from './drawings';

const STAIRS = 'main section:has(#career) > div > div:has(> ol)';
const jobs = (page: Page) => page.locator(`${STAIRS} > ol > li`);

/** Le faisceau affiché de chaque poste, dans l'ordre de la page, et ce qui en est visible. */
const threads = (page: Page) =>
  jobs(page).evaluateAll((items) =>
    items.map((item) => {
      const svg = [...item.querySelectorAll('svg')].find((el) => el.getClientRects().length > 0)!;
      const {x, right, width, height} = svg.getBoundingClientRect();
      const node = svg.querySelector('circle');
      return {
        x,
        right,
        width,
        height,
        hidden: Number(getComputedStyle(svg).clipPath.match(/calc\((\d+)%/)?.[1] ?? 0),
        node: node && Number(getComputedStyle(node).opacity),
      };
    }),
  );

const expectComplete = async (page: Page) => {
  for (const {hidden, node} of await threads(page)) {
    expect(hidden).toBe(0);
    if (node !== null) expect(node).toBe(1);
  }
};

test('le nom d’affiche tient aux six largeurs, sous la barre', async ({page}) => {
  await page.goto('/en/about');
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Florentin Tchangai');
  for (const [width, height] of [
    [320, 640],
    [375, 812],
    [768, 1024],
    [812, 375],
    [1024, 600],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({width, height});
    const bar = (await page.getByRole('banner').boundingBox())!;
    const words = await page.locator('h1 span').evaluateAll((spans) =>
      spans.map((span) => {
        const text = document.createRange();
        text.selectNodeContents(span);
        const {left, right, top} = text.getBoundingClientRect();
        return {left, right, top, fits: span.getClientRects().length === 1};
      }),
    );
    expect(words, `${width} px`).toHaveLength(2);
    for (const {left, right, top} of words) {
      expect(left, `${width} px`).toBeGreaterThanOrEqual(0);
      expect(right, `${width} px`).toBeLessThanOrEqual(width);
      expect(top, `${width} px`).toBeGreaterThanOrEqual(bar.y + bar.height - 16);
    }
  }
});

test('ni bouton de CV, ni portrait, tant que Florentin n’en fournit pas', async ({page}) => {
  await page.goto('/en/about');
  await expect(page.locator('a[download]')).toHaveCount(0);
  await expect(page.locator('a[href="#cv"], a[href=""]')).toHaveCount(0);
  const images = await page
    .locator('main img')
    .evaluateAll((all) => all.map((el) => el.getAttribute('src')));
  expect(images.filter((src) => !src!.startsWith('/fil/'))).toEqual([]);
});

test.describe('parcours', () => {
  test('en escalier sur un grand écran : date de début, durée, poste en cours', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/en/about');
    await expect(page.locator('#career')).toHaveText('Since 2021');
    await expect(jobs(page)).toHaveCount(JOBS.length);

    const shown = await threads(page);
    const starts = shown.map(({x}) => x);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    expect(shown.every(({width, height}) => width > height)).toBe(true);
    // Un poste en cours sort par la droite ; un poste fini se ferme par un nœud, avant le bord.
    for (const {node, right} of shown) {
      if (node === null) expect(right).toBeGreaterThan(1439);
      else expect(right).toBeLessThan(1440);
    }
    expect(shown.filter(({node}) => node === null)).toHaveLength(JOBS.filter((j) => !j.to).length);
  });

  test('vertical sous 820 px, complet en mouvement réduit', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    for (const width of [375, 819]) {
      await page.setViewportSize({width, height: 812});
      await page.goto('/fr/about');
      const shown = await threads(page);
      expect(new Set(shown.map(({x}) => x)).size).toBe(1);
      const tallest = Math.max(...shown.map(({height}) => height));
      expect(tallest).toBeGreaterThan(shown[0]!.width);
      expect(await progressOf(page, STAIRS)).toEqual([]);
      await expectComplete(page);
    }
  });

  test('se trace une fois, quand on le voit', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/en/about');
    await page.waitForTimeout(4000); // plus long que le délai de secours
    expect(await progressOf(page, STAIRS)).toEqual([0]);
    await page.locator('#career').evaluate((el) => el.scrollIntoView());
    await expect.poll(async () => (await progressOf(page, STAIRS))[0]).toBeGreaterThan(0.1);
    await expect.poll(() => progressOf(page, STAIRS)).toEqual([]);
    await expectComplete(page);
  });

  test('un observateur muet ne cache rien', async ({page}) => {
    await muteObservers(page);
    await page.goto('/en/about');
    await expect.poll(() => progressOf(page, STAIRS), {timeout: 8000}).toEqual([]);
    await expectComplete(page);
  });

  test('le lien de l’accueil amène le titre sous la barre', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/en');
    await page.getByRole('link', {name: 'See the full career'}).click();
    await expect(page).toHaveURL(/\/en\/about#career$/);
    await expect
      .poll(async () => (await page.locator('#career').boundingBox())?.y)
      .toBeGreaterThan(60);
    expect((await page.locator('#career').boundingBox())!.y).toBeLessThan(140);
  });
});

test.describe('sans JavaScript', () => {
  test.use({javaScriptEnabled: false});

  test('le parcours est complet', async ({page}) => {
    await page.goto('/en/about');
    await expect(jobs(page)).toHaveCount(JOBS.length);
    await expect(page.locator(`${STAIRS} svg circle`).first()).toHaveCSS('opacity', '1');
  });
});

for (const locale of ['en', 'fr'] as const) {
  test(`aucun poste ni diplôme à confirmer, et une page entière (${locale}) @public`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/about`);
    const text = await page.locator('main').innerText();
    const drafts = <T extends {status: string}>(all: T[]) =>
      all.filter((e) => e.status === 'draft');
    for (const {company} of drafts(JOBS)) expect(text).not.toContain(company);
    for (const {title} of drafts(EDUCATION)) expect(text).not.toContain(title[locale]);
    for (const summary of drafts([CAREER_SUMMARY])) {
      expect(text).not.toContain(summary.text[locale]);
    }
    if (drafts(JOBS).length === JOBS.length) await expect(page.locator('#career')).toHaveCount(0);

    const heading = locale === 'en' ? 'Two sides, one system' : 'Deux côtés, un système';
    await expect(page.getByRole('heading', {level: 2, name: heading})).toBeVisible();
    await expect(page.locator('main dl')).toBeVisible();
  });
}
