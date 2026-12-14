import {expect, test, type Page} from '@playwright/test';
import {sceneReady} from './scene';

/**
 * Ce que l'accueil fait télécharger à un téléphone, en Ko compressés. Une limite dépassée se
 * corrige dans le site : elle ne se relève pas. Les chiffres relevés sont dans docs/mesures.md.
 */
test.use({
  viewport: {width: 375, height: 812},
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});

/** Le poids de chaque fichier de ce type demandé pendant `visit`, quand le réseau s'est tu. */
async function weigh(page: Page, type: 'font' | 'script', visit: () => Promise<unknown>) {
  const files = new Map<string, number>();
  const pending: Promise<void>[] = [];
  page.on('requestfinished', (request) => {
    if (request.resourceType() !== type) return;
    pending.push(
      request.sizes().then(({responseBodySize}) => {
        files.set(request.url(), responseBodySize / 1024);
      }),
    );
  });
  await visit();
  await page.waitForLoadState('networkidle');
  await Promise.all(pending);
  return files;
}

const sum = (sizes: Iterable<number>) => [...sizes].reduce((total, size) => total + size, 0);

test('polices : 180 Ko au plus', async ({page}) => {
  const fonts = await weigh(page, 'font', async () => {
    await page.goto('/en');
    await sceneReady(page);
    // Celles que seul le bas de la page demande comptent aussi.
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  });
  expect(fonts.size).toBeGreaterThan(0);
  expect(sum(fonts.values())).toBeLessThanOrEqual(180);
});

test('scripts : 200 Ko avant la scène, 60 Ko pour elle', async ({browser, page}) => {
  // La même page immobile ne demande jamais la scène : ce qu'elle charge est ce qui la précède.
  const still = await browser.newContext({reducedMotion: 'reduce', viewport: page.viewportSize()});
  const other = await still.newPage();
  const before = await weigh(other, 'script', () => other.goto('/en'));
  await still.close();

  const all = await weigh(page, 'script', async () => {
    await page.goto('/en');
    await sceneReady(page);
  });
  const scene = [...all].filter(([url]) => !before.has(url)).map(([, size]) => size);

  expect(scene.length, 'fichiers de la scène').toBeGreaterThan(0);
  expect(sum(before.values())).toBeLessThanOrEqual(200);
  expect(sum(scene)).toBeLessThanOrEqual(60);
});

test('la page animée ne télécharge pas le ruban de la page immobile', async ({page}) => {
  const ribbons: string[] = [];
  page.on('request', (request) => {
    const {pathname} = new URL(request.url());
    if (pathname.startsWith('/fil/accueil')) ribbons.push(pathname);
  });
  await page.goto('/en', {waitUntil: 'networkidle'});
  await sceneReady(page);
  expect(ribbons).toEqual([]);
});

test('rien ne saute, de l’arrivée au pied de page', async ({page}) => {
  await page.addInitScript(() => {
    Object.assign(window, {cls: 0});
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const {value, hadRecentInput} = entry as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        };
        if (!hadRecentInput) (window as unknown as {cls: number}).cls += value;
      }
    }).observe({type: 'layout-shift', buffered: true});
  });
  await page.goto('/en');
  await sceneReady(page);
  // Écran par écran : les images paresseuses arrivent au passage.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
      scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => (window as unknown as {cls: number}).cls)).toBeLessThan(0.05);
});
