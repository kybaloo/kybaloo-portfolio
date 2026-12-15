import {expect, test, type Page} from '@playwright/test';
import {draftProjects} from './drafts';
import {passages, watchPassages, type Passage} from './passages';
import {anyPanel, closeButton, expectFree, hydrated, panel, scrollTop, settled} from './preview';
import {html, watchConsole} from './scene';

const group = (page: Page) =>
  page.getByRole('group', {name: /^(Filter projects|Filtrer les projets)$/});
const filter = (page: Page, name: string) => group(page).getByRole('button', {name, exact: true});
const list = (page: Page) => page.locator('main ul').filter({has: page.locator('[data-preview]')});
const plates = (page: Page) => list(page).getByRole('link');
const plate = (page: Page, slug: string) => list(page).locator(`a[data-preview="${slug}"]`);
const slugs = (page: Page) =>
  plates(page).evaluateAll((all) => all.map((el) => el.getAttribute('data-preview')));

/** Les filtres et ce que chacun montre, avec les brouillons. */
const PUBLISHED = [
  'synergy',
  'facam-collaboration',
  'smartloan',
  'facam-conseil',
  'carlos-attivi',
  'djaiflow',
  'raroc',
  'hybrid-cloud',
  'va-hire',
  'issuesync',
];
const ALL = [...PUBLISHED, 'expo-mit', 'univ-check', 'sapientia', 'codarena'];
const PLATFORMS = [
  ...['facam-collaboration', 'facam-conseil', 'carlos-attivi', 'va-hire'],
  ...['expo-mit', 'univ-check', 'sapientia', 'codarena'],
];
const FILTERS = {
  en: [
    ['All', ALL],
    ['Fintech and finance', ['smartloan', 'djaiflow']],
    ['Platforms', PLATFORMS],
    ['Software engineering', ['issuesync']],
    ['Architecture and infrastructure', ['hybrid-cloud']],
    ['Data and analytics', ['raroc']],
    ['Digital transformation', ['synergy']],
  ],
  fr: [
    ['Tous', ALL],
    ['Fintech et finance', ['smartloan', 'djaiflow']],
    ['Plateformes', PLATFORMS],
    ['Ingénierie logicielle', ['issuesync']],
    ['Architecture et infrastructure', ['hybrid-cloud']],
    ['Données et analyse', ['raroc']],
    ['Transformation numérique', ['synergy']],
  ],
} as const;

async function openWork(page: Page, path = '/en/work') {
  await page.goto(path);
  await hydrated(page);
}

/** Un seul filtre est actif, et c'est lui que l'aperçu retrouverait. */
async function expectActive(page: Page, name: string) {
  await expect(group(page).locator('[aria-pressed="true"]')).toHaveText([name]);
  await expect(page.locator('[data-preview-fallback]')).toHaveText([name]);
}

test.describe('Work : les filtres', () => {
  test.use({viewport: {width: 1440, height: 900}});

  for (const locale of ['en', 'fr'] as const) {
    test(`un filtre par catégorie, un seul actif (${locale})`, async ({page}) => {
      await openWork(page, `/${locale}/work`);
      const names = FILTERS[locale].map(([name]) => name);
      await expect(group(page).getByRole('button')).toHaveText(names);
      await expectActive(page, names[0]!);
      for (const name of [...names].reverse()) {
        await filter(page, name).click();
        await expectActive(page, name);
        // Le composant rend une valeur vide à ce second clic : il y a toujours un filtre.
        await filter(page, name).click();
        await expectActive(page, name);
      }
    });

    test(`filtrer garde les bons projets (${locale})`, async ({page}) => {
      await openWork(page, `/${locale}/work`);
      expect(await slugs(page)).toEqual(ALL);
      for (const [name, expected] of [...FILTERS[locale]].reverse()) {
        await filter(page, name).click();
        await expect.poll(() => slugs(page), name).toEqual(expected);
      }
    });
  }

  test('clics rapides sur trois filtres', async ({page}) => {
    test.slow();
    const messages = watchConsole(page);
    await openWork(page);
    const at: {x: number; y: number}[] = [];
    for (const button of await group(page).getByRole('button').all()) {
      const box = (await button.boundingBox())!;
      at.push({x: box.x + box.width / 2, y: box.y + box.height / 2});
    }
    // Une vraie souris : pendant la prise de vue d'un tri, ses clics tombent sur <html> et sont
    // rendus ensuite, sans passer devant un clic plus récent. Chaque pause vise une autre étape.
    for (const pause of [0, 8, 16, 30, 60, 120, 300]) {
      for (const i of [3, 1, 2]) {
        await page.mouse.click(at[i]!.x, at[i]!.y);
        await page.waitForTimeout(pause);
      }
      await page.waitForTimeout(700);
      expect(await slugs(page), `${pause} ms`).toEqual(FILTERS.en[2][1]);
      await expectActive(page, 'Platforms');
      await filter(page, 'All').click();
      await expect.poll(() => slugs(page)).toEqual(ALL);
      await page.waitForTimeout(500);
    }
    expect(messages).toEqual([]);
  });

  test('un clic sur une planche pendant le tri ouvre son aperçu', async ({page}) => {
    await openWork(page);
    await filter(page, 'Platforms').click();
    await expect.poll(() => slugs(page)).toEqual(FILTERS.en[2][1]);
    await page.mouse.click(400, 600);
    await expect(panel(page, 'FACAM Collaboration')).toBeVisible();
  });

  test('au clavier : flèches, Espace, Entrée, puis les planches', async ({page}) => {
    await openWork(page);
    await page.getByRole('banner').getByRole('button', {name: 'Menu'}).focus();
    await page.keyboard.press('Tab');
    await expect(filter(page, 'All')).toBeFocused();
    await expect(filter(page, 'All')).toHaveCSS('outline-style', 'solid');

    // Se déplacer ne filtre pas : c'est la touche d'activation qui choisit.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(filter(page, 'Platforms')).toBeFocused();
    await expectActive(page, 'All');
    await page.keyboard.press('Space');
    await expectActive(page, 'Platforms');
    await expect.poll(() => slugs(page)).toEqual(FILTERS.en[2][1]);
    await expect(filter(page, 'Platforms')).toBeFocused();

    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expectActive(page, 'Digital transformation');
    await expect.poll(() => slugs(page)).toEqual(['synergy']);

    // Un seul arrêt pour tout le groupe, puis la première planche ; et retour au filtre actif.
    await page.keyboard.press('Tab');
    await expect(plate(page, 'synergy')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(filter(page, 'Digital transformation')).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(panel(page, 'SYNERGY')).toBeVisible();
  });

  for (const [locale, start, ...results] of [
    ['en', 'All: 14 projects', 'Platforms: 8 projects', 'Software engineering: 1 project'],
    ['fr', 'Tous : 14 projets', 'Plateformes : 8 projets', 'Ingénierie logicielle : 1 projet'],
  ] as const) {
    test(`le résultat est annoncé en une phrase (${locale})`, async ({page}) => {
      await openWork(page, `/${locale}/work`);
      const status = page.locator('main').getByRole('status');
      // À l'arrivée, rien à dire : la page se lit d'elle-même.
      await expect(status).toBeAttached();
      await expect(status).toHaveText('');
      const names = FILTERS[locale].map(([name]) => name);
      for (const [name, text] of [
        [names[2]!, results[0]],
        [names[3]!, results[1]],
        [names[0]!, start],
      ] as const) {
        await filter(page, name).click();
        await expect(status).toHaveText(text);
      }
      // Discrète : elle ne prend pas de place. Et les planches ne sont pas relues.
      expect((await status.boundingBox())!.width).toBeLessThanOrEqual(1);
      await expect(page.locator('[aria-live]').filter({has: plates(page)})).toHaveCount(0);
    });
  }
});

test.describe('Work : le tri', () => {
  test.use({viewport: {width: 1440, height: 900}});

  /** Le passage que lance un filtre, une fois qu'il est démarré. */
  async function sort(page: Page, name: string): Promise<Passage> {
    const before = (await passages(page)).length;
    await filter(page, name).click();
    await expect.poll(async () => (await passages(page)).length).toBe(before + 1);
    return (await passages(page)).at(-1)!;
  }
  const moving = ({moves}: Passage, name: string) =>
    Object.entries(moves).filter(([key]) => key.includes(name));

  test('420 ms pour glisser, 160 pour partir, 260 pour arriver', async ({page}) => {
    await watchPassages(page);
    await openWork(page);
    const kept = await sort(page, 'Platforms');

    expect(kept.end).toBe(420);
    // FACAM Collaboration, en second, glisse jusqu'à la première place.
    expect(kept.named).toContain('planche-facam-collaboration');
    const [glide] = moving(kept, 'group(planche-facam-collaboration)');
    expect(glide![1]).toMatchObject({delay: 0, end: 420});
    expect(glide![1].properties).toContain('transform');
    // SYNERGY s'efface sur place.
    const leaving = moving(kept, '(planche-synergy)').filter(([key]) => !key.includes('group'));
    expect(leaving).toEqual([
      ['::view-transition-old(planche-synergy)', {delay: 0, end: 160, properties: ['opacity']}],
    ]);

    await page.waitForTimeout(500);
    const back = await sort(page, 'All');
    const entering = moving(back, '(planche-synergy)').filter(([key]) => !key.includes('group'));
    expect(entering).toEqual([
      ['::view-transition-new(planche-synergy)', {delay: 140, end: 400, properties: ['opacity']}],
    ]);
    expect(back.end).toBe(420);
  });

  test('la page ne se fond pas : ni morceau « page », ni creux', async ({page}) => {
    await watchPassages(page);
    /** Arrête le tri à cet instant. */
    const stopAt = (ms: number) =>
      page.evaluate((time) => {
        for (const animation of document.getAnimations()) {
          const {effect} = animation;
          if (!(effect instanceof KeyframeEffect)) continue;
          if (!effect.pseudoElement?.startsWith('::view-transition')) continue;
          animation.pause();
          animation.currentTime = time;
        }
      }, ms);
    await page.addInitScript(() => {
      const start = Document.prototype.startViewTransition;
      Document.prototype.startViewTransition = function (...args) {
        const transition = start.apply(this, args);
        void transition.ready.then(() => {
          document.getAnimations().forEach((animation) => animation.pause());
          document.documentElement.dataset.stopped = '';
        });
        return transition;
      };
    });
    await openWork(page);
    await filter(page, 'Platforms').click();
    await expect(html(page)).toHaveAttribute('data-stopped');

    // Le titre et l'introduction, qui ne changent pas. La première image du tri sert de repère :
    // le navigateur n'y lisse pas les lettres comme dans la page.
    const still = {x: 0, y: 120, width: 1440, height: 160};
    const shots: string[] = [];
    for (const ms of [0, 50, 100, 150, 250]) {
      await stopAt(ms);
      shots.push((await page.screenshot({clip: still})).toString('base64'));
    }
    const reader = await page.context().newPage();
    const gaps = await reader.evaluate(async (all) => {
      const [first, ...others] = await Promise.all(
        all.map(async (shot) => {
          const blob = await (await fetch(`data:image/png;base64,${shot}`)).blob();
          const image = await createImageBitmap(blob);
          const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
          canvas.drawImage(image, 0, 0);
          return canvas.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      return others.map((other) =>
        other.reduce((most, value, i) => Math.max(most, Math.abs(value - first![i]!)), 0),
      );
    }, shots);
    expect(Math.max(...gaps), `écarts de couleur, sur 255 : ${gaps}`).toBeLessThanOrEqual(3);
    const [passage] = await passages(page);
    expect(passage!.named).not.toContain('page');
  });

  test('ni le menu ni l’aperçu ne font bouger les planches', async ({page}) => {
    await watchPassages(page);
    await openWork(page);
    await plate(page, 'synergy').click();
    await expect(anyPanel(page)).toBeVisible();
    await settled(page);
    await page.keyboard.press('Escape');
    await expectFree(page);

    await page.getByRole('banner').getByRole('button', {name: 'Menu'}).click();
    await expect(page.getByRole('dialog', {name: 'Menu'})).toBeVisible();
    await settled(page);
    await page.keyboard.press('Escape');
    await expectFree(page);
    expect(await passages(page)).toEqual([]);
  });

  test('quitter la page la fond d’un bloc, planches comprises', async ({page}) => {
    await watchPassages(page);
    await openWork(page);
    await page.getByRole('banner').getByRole('link', {name: 'About'}).click();
    await expect(page.locator('h1')).toHaveText('Florentin Tchangai');
    await expect.poll(async () => (await passages(page)).length).toBe(1);
    const [passage] = await passages(page);
    expect(Object.keys(passage!.moves).filter((key) => key.includes('planche'))).toEqual([]);
    expect(passage!.named.sort()).toEqual(['bar', 'now', 'page']);

    await page.waitForTimeout(500);
    await page.getByRole('banner').getByRole('link', {name: 'Work'}).click();
    await expect(page.locator('h1')).toHaveText('Work');
    await expect.poll(async () => (await passages(page)).length).toBe(2);
    expect((await passages(page))[1]!.named.sort()).toEqual(['bar', 'now', 'page']);
  });

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    test('fondu de 160 ms, rien ne se déplace', async ({page}) => {
      await watchPassages(page);
      await openWork(page);
      for (const name of ['Platforms', 'All', 'Fintech and finance']) {
        const passage = await sort(page, name);
        expect(passage.end, name).toBe(160);
        const moves = Object.values(passage.moves);
        expect(new Set(moves.flatMap(({properties}) => properties)), name).toEqual(
          new Set(['opacity']),
        );
        expect(new Set(moves.map(({delay}) => delay)), name).toEqual(new Set([0]));
        await page.waitForTimeout(250);
      }
    });
  });

  test('un navigateur sans View Transitions filtre simplement', async ({page}) => {
    const messages = watchConsole(page);
    await page.addInitScript(() => {
      Reflect.deleteProperty(Document.prototype, 'startViewTransition');
    });
    await openWork(page);
    await filter(page, 'Software engineering').click();
    await expect.poll(() => slugs(page)).toEqual(['issuesync']);
    expect(messages).toEqual([]);
  });
});

test.describe('Work : l’aperçu', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('?preview=issuesync l’ouvre, Fermer laisse sur /work, focus sur la planche', async ({
    page,
  }) => {
    const messages = watchConsole(page);
    await page.goto('/en/work?preview=issuesync');
    await expect(panel(page)).toBeVisible();
    await expect(closeButton(page)).toBeFocused();
    await closeButton(page).click();
    await expectFree(page);
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(plate(page, 'issuesync')).toBeFocused();
    expect(messages).toEqual([]);
  });

  test('ouvert d’une planche, il garde le filtre et la place', async ({page}) => {
    await openWork(page);
    await filter(page, 'Platforms').click();
    await expect.poll(() => slugs(page)).toEqual(FILTERS.en[2][1]);
    await plate(page, 'sapientia').scrollIntoViewIfNeeded();
    const place = await scrollTop(page);
    await plate(page, 'sapientia').click();
    await expect(panel(page, 'Sapientia')).toBeVisible();
    await expect(page).toHaveURL(/\/en\/work\?preview=sapientia$/);
    await page.goBack();
    await expectFree(page);
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(plate(page, 'sapientia')).toBeFocused();
    expect(await scrollTop(page)).toBe(place);
    await expectActive(page, 'Platforms');
    expect(await slugs(page)).toEqual(FILTERS.en[2][1]);
  });

  test('sa planche masquée par le filtre, le focus va au filtre actif', async ({page}) => {
    const messages = watchConsole(page);
    await openWork(page);
    await plate(page, 'issuesync').click();
    await expect(panel(page)).toBeVisible();
    await page.goBack();
    await expectFree(page);
    await filter(page, 'Platforms').click();
    await expect(plate(page, 'issuesync')).toHaveCount(0);

    // Suivant rouvre l'aperçu d'IssueSync, qui n'est plus sur la page.
    await page.goForward();
    await expect(panel(page)).toBeVisible();
    await settled(page);
    await closeButton(page).click();
    await expectFree(page);
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(filter(page, 'Platforms')).toBeFocused();
    expect(await slugs(page)).toEqual(FILTERS.en[2][1]);
    expect(messages).toEqual([]);
  });
});

test.describe('Work : ce qui est dans la page', () => {
  test('les planches sont dans le HTML construit d’avance', async ({request}) => {
    for (const locale of ['en', 'fr']) {
      const plain = await (await request.get(`/${locale}/work`)).text();
      const shared = await request.get(`/${locale}/work?preview=issuesync`);
      expect(shared.headers()['x-nextjs-prerender'], locale).toContain('1');
      expect(await shared.text(), locale).toBe(plain);
      const links = [...plain.matchAll(/<a [^>]*href="\/(?:en|fr)\/work\/([\w-]+)"/g)];
      expect(links.map(([, slug]) => slug)).toEqual(ALL);
    }
  });

  test('le navigateur ne reçoit que ce que la page montre', async ({request}) => {
    const page = await (await request.get('/en/work')).text();
    expect(page).toContain('Moving issues between repositories by hand');
    for (const hidden of ['Déplacer des issues', 'Outil en ligne', '"featured', 'blurDataURL']) {
      expect(page, hidden).not.toContain(hidden);
    }
  });

  test('titres : la page, ses projets, puis la fin', async ({page}) => {
    await page.goto('/en/work');
    await expect(page.locator('main').getByRole('heading', {level: 1})).toHaveText('Work');
    await expect(page.locator('main').getByRole('heading', {level: 2})).toHaveText([
      ...['SYNERGY', 'FACAM Collaboration', 'SmartLoan', 'FACAM Conseil', 'Carlos Attivi'],
      ...['DjaiFlow', 'RAROC', 'Hybrid Cloud AI', 'VA-Hire', 'IssueSync'],
      ...['Expo MIT 2023', 'Univ-Check', 'Sapientia', 'CodArena'],
      'Have a challenge in mind?',
    ]);
    await expect(plate(page, 'issuesync')).toHaveAccessibleName(
      'IssueSync Command line tool that syncs GitHub issues',
    );
  });

  test('sans JavaScript : toutes les planches, et pas de filtre inutile', async ({browser}) => {
    const context = await browser.newContext({javaScriptEnabled: false});
    const page = await context.newPage();
    await page.goto(`${test.info().project.use.baseURL}/en/work`);
    await expect(plates(page)).toHaveCount(ALL.length);
    await expect(group(page)).toBeHidden();
    const asked = page.waitForRequest((request) => request.isNavigationRequest());
    await plate(page, 'issuesync').click();
    expect(new URL((await asked).url()).pathname).toBe('/en/work/issuesync');
    await context.close();
  });
});

test.describe('Work : les images', () => {
  test('la première est demandée tout de suite, les autres à leur approche', async ({page}) => {
    await openWork(page);
    const images = list(page).locator('img');
    await expect(images).toHaveCount(ALL.length);
    const loading = await images.evaluateAll((all) =>
      all.map((el) => [(el as HTMLImageElement).loading, el.getAttribute('fetchpriority')]),
    );
    expect(loading[0]).toEqual(['eager', 'high']);
    expect(new Set(loading.slice(1).map(String))).toEqual(new Set(['lazy,']));
  });

  test('sans capture, le motif du projet', async ({page}) => {
    await openWork(page);
    for (const slug of ALL) {
      const image = plate(page, slug).locator('img');
      await expect(image).toHaveAttribute('alt', '');
      const motif = ['va-hire', 'univ-check', 'sapientia'].includes(slug);
      await expect(image).toHaveAttribute(
        'src',
        motif ? `/fil/${slug}-motif.svg` : /^\/_next\/image\?/,
      );
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
        .toBeGreaterThan(0);
    }
  });

  test('la largeur annoncée est celle affichée, pour chaque filtre', async ({page}) => {
    await openWork(page);
    for (const width of [375, 820, 1024, 1440, 1920]) {
      await page.setViewportSize({width, height: 900});
      for (const [name, expected] of FILTERS.en) {
        await filter(page, name).click();
        await expect.poll(() => slugs(page)).toEqual(expected);
        const gaps = await list(page)
          .locator('img[sizes]')
          .evaluateAll((all) =>
            all.map((el) => {
              const image = el as HTMLImageElement;
              const box = image.getBoundingClientRect();
              // Recadrée, l'image est plus large que son cadre.
              const ratio =
                Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
              const drawn = Math.max(box.width, box.height * ratio);
              const probe = document.body.appendChild(document.createElement('div'));
              probe.style.position = 'absolute';
              const rule = image.sizes.split(', ').find((part) => {
                const media = part.match(/^\(.+?\)/)?.[0];
                return !media || matchMedia(media).matches;
              })!;
              probe.style.width = rule.replace(/^\(.+?\) /, '');
              const told = probe.getBoundingClientRect().width;
              probe.remove();
              return told / drawn;
            }),
          );
        for (const gap of gaps) {
          expect.soft(gap, `${width} px, ${name}`).toBeGreaterThan(0.97);
          expect.soft(gap, `${width} px, ${name}`).toBeLessThan(1.06);
        }
      }
    }
  });
});

test.describe('Work : tout tient à l’écran', () => {
  for (const locale of ['en', 'fr'] as const) {
    for (const size of [100, 200]) {
      test(`de 320 à 1920 px, texte à ${size} % (${locale})`, async ({page}) => {
        await page.setViewportSize({width: 1440, height: 900});
        await openWork(page, `/${locale}/work`);
        await html(page).evaluate((el, value) => (el.style.fontSize = value), `${size}%`);
        await page.addStyleTag({content: 'html, body { overflow-x: visible !important; }'});

        for (const [name, expected] of FILTERS[locale]) {
          await filter(page, name).click();
          await expect.poll(() => slugs(page)).toEqual(expected);
          for (const width of [320, 375, 768, 819, 820, 1024, 1199, 1440, 1920]) {
            await page.setViewportSize({width, height: 900});
            const label = `${width} px, ${name}`;
            const found = await page.evaluate(() => {
              const {scrollWidth} = document.documentElement;
              const cut: string[] = [];
              const range = document.createRange();
              const main = document.querySelector('main')!;
              const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
              while (walker.nextNode()) {
                const parent = walker.currentNode.parentElement!;
                if (!parent.checkVisibility() || parent.closest('[role="status"]')) continue;
                const frame = (parent.closest('li') ?? main).getBoundingClientRect();
                range.selectNodeContents(walker.currentNode);
                for (const box of range.getClientRects()) {
                  if (box.left < frame.left - 1 || box.right > frame.right + 1) {
                    cut.push(walker.currentNode.textContent!);
                  }
                }
              }
              // Deux planches ne se touchent jamais.
              const boxes = [...document.querySelectorAll('main li')].map((el) =>
                el.getBoundingClientRect(),
              );
              const touching = boxes.filter((a, i) =>
                boxes.some(
                  (b, j) =>
                    j > i &&
                    a.left < b.right &&
                    b.left < a.right &&
                    a.top < b.bottom &&
                    b.top < a.bottom,
                ),
              ).length;
              const heights = [...document.querySelectorAll('main button, main a')].map(
                (el) => el.getBoundingClientRect().height,
              );
              return {over: scrollWidth - innerWidth, cut, touching, small: Math.min(...heights)};
            });
            expect.soft(found.over, label).toBeLessThanOrEqual(0);
            expect.soft(found.cut, label).toEqual([]);
            expect.soft(found.touching, label).toBe(0);
            expect.soft(found.small, label).toBeGreaterThanOrEqual(44);
          }
        }
      });
    }
  }
});

test.describe('Work, version publique @public', () => {
  test('les projets publiés, et leurs filtres', async ({page}) => {
    const messages = watchConsole(page);
    for (const locale of ['en', 'fr'] as const) {
      await openWork(page, `/${locale}/work`);
      expect(await slugs(page)).toEqual(PUBLISHED);
      for (const [name, all] of FILTERS[locale]) {
        await filter(page, name).click();
        const shown = all.filter((slug) => PUBLISHED.includes(slug));
        await expect.poll(() => slugs(page), name).toEqual(shown);
      }
      await filter(page, FILTERS[locale][0][0]).click();
      await expect.poll(() => slugs(page)).toEqual(PUBLISHED);
    }
    await plate(page, 'issuesync').click();
    await expect(panel(page)).toBeVisible();
    await closeButton(page).click();
    await expectFree(page);
    await expect(plate(page, 'issuesync')).toBeFocused();
    expect(messages).toEqual([]);
  });

  test('rien d’un brouillon, ni dans la page, ni dans ses données', async ({page, request}) => {
    for (const locale of ['en', 'fr']) {
      const response = await request.get(`/${locale}/work`);
      expect(response.status()).toBe(200);
      // Le HTML contient aussi les données passées aux composants du navigateur.
      const sent = (await response.text()).toLowerCase();
      expect(sent).toContain('issuesync');
      for (const trace of [
        ...draftProjects().flatMap(({slug, name}) => [slug, name.toLowerCase()]),
        ...['togopride', 'attendance-management', 'draft'],
      ]) {
        expect(sent, `${locale}, ${trace}`).not.toContain(trace);
      }
      await openWork(page, `/${locale}/work?preview=univ-check`);
      await page.waitForTimeout(300);
      await expectFree(page);
      await expect(plates(page)).toHaveCount(PUBLISHED.length);
    }
  });
});
