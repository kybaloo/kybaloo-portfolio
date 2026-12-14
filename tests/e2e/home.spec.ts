import {expect, test, type Locator, type Page} from '@playwright/test';
import {JOBS} from '../../src/content/career';
import {
  canvases,
  countCalls,
  countListeners,
  countObservers,
  html,
  openHome,
  ribbons,
  sceneReady,
  scrollStory,
  stage,
  track,
  watchConsole,
} from './scene';

const LOCALES = ['en', 'fr'] as const;
const WIDTHS = [320, 375, 768, 1024, 1440, 1920];

const TITLE = {
  en: 'I build digital systems that matter.',
  fr: 'Je bâtis des systèmes numériques qui comptent.',
};

const DOMAINS = {
  strategy: {en: 'Technology strategy', fr: 'Stratégie technologique'},
  architecture: {en: 'Solution architecture', fr: 'Architecture de solutions'},
  software: {en: 'Software engineering', fr: 'Ingénierie logicielle'},
  data: {en: 'Data and analytics', fr: 'Données et analyse'},
  infrastructure: {en: 'Infrastructure and systems', fr: 'Infrastructure et systèmes'},
};

/** Demandes de Next.js pour préparer une page : son arbre, une seule fois par modèle, et elle. */
const PREFETCHES = 2;

const projects = (page: Page) => page.locator('#work').locator('a[href*="/work/"]');

/** L'heure n'apparaît qu'après le montage : quand elle est là, React a la main. */
const hydrated = (page: Page) =>
  expect(page.getByRole('banner').getByText(/\d\d:\d\d/)).toBeAttached();

const heightOf = (page: Page, name: 'track' | 'stage') =>
  (name === 'track' ? track(page) : stage(page)).evaluate(
    (el) => el.getBoundingClientRect().height,
  );

/** Erreurs de console et exceptions, relevées pendant tout le test. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Tout le contenu de la scène se lit : rien n'est masqué, ni rogné par l'ouverture. */
async function expectComplete(page: Page, locale: 'en' | 'fr') {
  const title = page.getByRole('heading', {level: 1});
  await expect(title).toHaveAccessibleName(TITLE[locale]);
  // Compter d'abord : `.all()` ne parcourt rien, sans erreur, quand rien ne correspond.
  const [lines, inks, fills] = ['line', 'ink', 'fill'].map((name) =>
    title.locator(`[data-${name}]`),
  ) as [Locator, Locator, Locator];
  for (const parts of [lines, inks, fills]) await expect(parts).toHaveCount(4);
  await expect(ribbons(page)).toHaveCount(2);
  for (const ink of await inks.all()) await expect(ink).toBeVisible();
  for (const image of await ribbons(page).all()) await expect(image).toBeVisible();
  for (const name of Object.values(DOMAINS)) {
    await expect(page.getByRole('link', {name: name[locale]})).toBeVisible();
  }
  for (const heading of await page.getByRole('heading', {level: 2}).all()) {
    await expect(heading).toBeVisible();
  }
  // L'ouverture est finie : le plein couvre chaque ligne.
  for (const fill of await fills.all()) {
    await expect(fill).toHaveCSS('clip-path', 'none');
  }
}

/**
 * Boîtes du texte lui-même, ligne par ligne. Les capitales montent à 0,7 cadratin au-dessus
 * de la ligne de base, et les boîtes de ligne des polices vont bien plus haut et plus bas.
 */
const textBoxes = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((roots) =>
    roots.flatMap((root) => {
      const boxes = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const parent = node.parentElement!;
        if (!node.textContent!.trim() || !parent.checkVisibility()) continue;
        const size = parseFloat(getComputedStyle(parent).fontSize);
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const {left, right, top, bottom} of range.getClientRects()) {
          const middle = (top + bottom) / 2;
          boxes.push({
            text: node.textContent!,
            left,
            right,
            top: middle - size * 0.36,
            bottom: middle + size * 0.5,
            baseline: middle + size * 0.36,
          });
        }
      }
      return boxes;
    }),
  );

/** Les tracés du fil, et ses nœuds. */
const threads = (page: Page) => page.locator('[data-thread="run"] > svg path');
const nodes = (page: Page) => page.locator('[data-thread="run"] > svg circle');

/** Amène le haut du fil à `screens` écrans du haut de la fenêtre. */
const scrollToThread = (page: Page, screens: number) =>
  page.locator('[data-thread="run"]').evaluate(
    (el, share) =>
      scrollBy({
        top: el.getBoundingClientRect().top - innerHeight * share,
        behavior: 'instant',
      }),
    screens,
  );

/** Les tracés du fil ajoutés à la page, image par image. `seen` : le fil était à l'écran. */
async function countStrokes(page: Page) {
  type Added = {at: number; count: number; seen: boolean};
  await page.addInitScript(() => {
    const added: Added[] = [];
    Object.assign(window, {added});
    new MutationObserver((records) => {
      let count = 0;
      for (const node of records.flatMap((record) => [...record.addedNodes])) {
        if (!(node instanceof SVGElement) || !node.closest('[data-thread="run"] > svg')) continue;
        count += node.matches('path') ? 1 : node.querySelectorAll('path').length;
      }
      if (!count) return;
      const at = Number(document.timeline.currentTime); // la même pendant toute une image
      const {top, bottom} = document.querySelector('[data-thread="run"]')!.getBoundingClientRect();
      const seen = top < innerHeight && bottom > 0;
      if (added.at(-1)?.at === at) added.at(-1)!.count += count;
      else added.push({at, count, seen});
    }).observe(document, {childList: true, subtree: true});
  });
  /** Ce qui a été ajouté depuis la dernière lecture. */
  return () =>
    page.evaluate(() => (window as unknown as {added: Added[]}).added.splice(0)) as Promise<
      Added[]
    >;
}

/** S'approche du fil à la molette, sans jamais le voir, et attend qu'il soit dessiné. */
async function approachThread(page: Page) {
  await scrollToThread(page, 2.6);
  await page.waitForTimeout(200);
  await expect(threads(page)).toHaveCount(0);
  const {width, height} = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  for (let step = 0; step < 12; step++) {
    await page.mouse.wheel(0, height / 10);
    await page.waitForTimeout(16);
  }
  await expect(nodes(page)).toHaveCount(JOBS.length);
  await page.waitForTimeout(200);
}

type Clip = {x: number; y: number; width: number; height: number};

/**
 * Ce que le fil allume à l'écran dans ce cadre : les lignes et les colonnes, en pixels, où
 * l'on voit au moins un point vert. L'ivoire des lettres ne compte pas.
 */
async function lit(page: Page, clip: Clip) {
  const image = await page.screenshot({clip});
  return page.evaluate(
    async (data) => {
      const bitmap = await createImageBitmap(await (await fetch(data)).blob());
      const {width, height} = bitmap;
      const context = new OffscreenCanvas(width, height).getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, width, height).data;
      const [rows, columns] = [new Set<number>(), new Set<number>()];
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const at = (y * width + x) * 4;
          if (pixels[at + 1]! - pixels[at]! < 24) continue;
          rows.add(y);
          columns.add(x);
        }
      }
      return {rows: [...rows].sort((a, b) => a - b), columns: [...columns].sort((a, b) => a - b)};
    },
    `data:image/png;base64,${image.toString('base64')}`,
  );
}

/** L'adresse est soulignée sur toute sa longueur, au bas de son propre cadre. */
async function expectUnderlined(page: Page, label: string) {
  const mail = page.locator('[data-thread="mail"]');
  await mail.evaluate((el) =>
    scrollBy({top: el.getBoundingClientRect().top - innerHeight / 4, behavior: 'instant'}),
  );
  const box = (await mail.boundingBox())!;
  const text = await textBoxes(page, '[data-thread="mail"]');
  const left = Math.min(...text.map((line) => line.left));
  const right = Math.max(...text.map((line) => line.right));
  expect(left, label).toBeCloseTo(box.x, 0);
  // Sur une ligne, le texte et le cadre du lien ont la même largeur.
  if (box.height < 100 && new Set(text.map(({top}) => Math.round(top))).size === 1) {
    expect(right, label).toBeCloseTo(box.x + box.width, 0);
  }
  const clip = {
    x: Math.ceil(left),
    y: Math.round(box.y + box.height) - 5,
    width: Math.floor(right) - Math.ceil(left),
    height: 5,
  };
  await expect
    .poll(async () => (await lit(page, clip)).columns.length / clip.width, {message: label})
    .toBeGreaterThan(0.99);
}

test.describe('sans JavaScript', () => {
  test.use({javaScriptEnabled: false});

  for (const locale of LOCALES) {
    test(`tout le texte est lisible, ruban compris (${locale})`, async ({page}) => {
      await page.goto(`/${locale}`);
      await expectComplete(page, locale);
      await expect(html(page)).not.toHaveClass(/\bjs\b/);
      await expect(stage(page)).toHaveCSS('position', 'static');
      await expect(threads(page)).toHaveCount(0);
    });
  }
});

test.describe('mouvement réduit', () => {
  test.use({contextOptions: {reducedMotion: 'reduce'}});

  test('rien n’est épinglé ni animé', async ({page}) => {
    await page.goto('/en');
    await hydrated(page);
    // Le réglage du visiteur suffit au CSS, avant même que le script n'ait compris.
    await html(page).evaluate((element) => element.classList.remove('scene-off'));
    await expectComplete(page, 'en');
    await expect(stage(page)).toHaveCSS('position', 'static');
    expect(await heightOf(page, 'track')).toBeCloseTo(await heightOf(page, 'stage'), 0);
    const pinned = await page
      .locator('main')
      .evaluate((main) =>
        [...main.querySelectorAll('*')]
          .filter((el) => ['sticky', 'fixed'].includes(getComputedStyle(el).position))
          .map((el) => el.outerHTML.slice(0, 80)),
      );
    expect(pinned).toEqual([]);
    // C'est la règle globale `animation: none` de globals.css qui arrête l'ouverture du titre,
    // aucun style de l'accueil. Si ce test échoue, regarder d'abord si elle a changé.
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});

test.describe('ouverture, en CSS seul', () => {
  /** Début et fin de l'animation de chaque élément, en ms. */
  const timings = (page: Page, selector: string) =>
    page.locator(selector).evaluateAll((elements) =>
      elements.map((el) => {
        const {animationDelay, animationDuration, animationName} = getComputedStyle(el);
        const start = Math.round(parseFloat(animationDelay) * 1000);
        return {
          start,
          end: start + Math.round(parseFloat(animationDuration) * 1000),
          animated: animationName !== 'none',
        };
      }),
    );

  test('contours, puis plein, puis phrase et boutons', async ({page}) => {
    await page.goto('/en');
    for (const [selector, count, from, to] of [
      ['h1 [data-outline]', 4, 0, 400],
      ['h1 [data-fill]', 4, 250, 1600],
      ['[data-scene="pocket"] > *', 2, 300, 800],
    ] as const) {
      const steps = await timings(page, selector);
      expect(steps, selector).toHaveLength(count);
      expect(
        steps.every(({animated}) => animated),
        selector,
      ).toBe(true);
      expect(Math.min(...steps.map(({start}) => start)), selector).toBe(from);
      expect(Math.max(...steps.map(({end}) => end)), selector).toBe(to);
    }
  });

  test('les boutons répondent dès le départ', async ({page}) => {
    await page.goto('/en', {waitUntil: 'commit'});
    const button = page.getByRole('link', {name: 'Explore my work'});
    await expect(button).toHaveCSS('pointer-events', 'auto');
    await button.click({force: true}); // sans attendre la fin du fondu
    await expect(page).toHaveURL(/\/en#work$/);
    await expect(page.locator('#work')).toBeInViewport();
  });
});

test.describe('hauteur de la scène', () => {
  for (const [width, height, screens] of [
    [1440, 900, 4.8],
    [820, 1180, 4.8],
    [819, 1180, 3.8],
    [375, 812, 3.8],
  ] as const) {
    test(`${width} px : ${screens} écrans, épinglée`, async ({page}) => {
      await page.setViewportSize({width, height});
      await openHome(page, '/en');
      expect(await heightOf(page, 'track')).toBeCloseTo(height * screens, 0);
      expect(await heightOf(page, 'stage')).toBeCloseTo(height, 0);
      await expect(ribbons(page).first()).toBeHidden();

      // À mi-chemin, elle n'a pas bougé ; après elle, les projets suivent.
      await page.evaluate((y) => scrollTo(0, y), height * 2);
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(height * 2);
      expect(await stage(page).evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
      const gap = await page.evaluate(() => {
        const bottom = document.querySelector('[data-scene="track"]')!.getBoundingClientRect();
        return document.querySelector('#work')!.getBoundingClientRect().top - bottom.bottom;
      });
      expect(gap).toBeCloseTo(0, 0);
    });
  }

  test('sans sa scène, la page est immobile et complète', async ({page}) => {
    await openHome(page, '/en', {scene: false});
    await expectComplete(page, 'en');
    expect(await heightOf(page, 'track')).toBeCloseTo(await heightOf(page, 'stage'), 0);
  });

  test('la barre se réduit toujours après un quart d’écran', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 800});
    await openHome(page, '/en');
    const links = page.getByRole('banner').getByRole('navigation').getByRole('link');
    for (const [y, count] of [
      [190, 5],
      [210, 0],
      [2400, 0],
      [0, 5],
    ] as const) {
      await page.evaluate((top) => scrollTo(0, top), y);
      await expect(links, `à ${y} px`).toHaveCount(count);
    }
  });
});

test.describe('titre', () => {
  /** Bords de tout ce qui est dessiné dans le titre, contours du mot tissé compris. */
  const edges = (page: Page) =>
    page.locator('h1 [data-line]').evaluateAll((lines) =>
      lines.map((line) => {
        const boxes = [line, ...line.querySelectorAll('*')].map((el) => el.getBoundingClientRect());
        return {
          left: Math.min(...boxes.map(({left}) => left)),
          right: Math.max(...boxes.map(({right}) => right)),
        };
      }),
    );

  async function expectInside(page: Page, label: string) {
    const width = await page.evaluate(() => innerWidth);
    const lines = await edges(page);
    expect(lines, label).toHaveLength(4);
    for (const {left, right} of lines) {
      expect.soft(left, label).toBeGreaterThanOrEqual(0);
      expect.soft(right, label).toBeLessThanOrEqual(width);
    }
  }

  // Places de la maquette : le titre au milieu de l'écran, la phrase et les boutons en bas.
  for (const [width, height, middle, bottom] of [
    [1440, 900, 472, 54],
    [1024, 768, 406, 46],
    [375, 812, undefined, 72],
  ] as const) {
    test(`à ${width} px, le titre et les boutons sont à leur place`, async ({page}) => {
      await page.setViewportSize({width, height});
      for (const scene of [true, false]) {
        await openHome(page, '/en', {scene});
        await page.evaluate(() => document.fonts.ready);
        const label = scene ? 'scène' : 'immobile';
        const title = (await page.locator('h1').boundingBox())!;
        const button = (await page.getByRole('link', {name: 'Explore my work'}).boundingBox())!;
        if (middle) {
          expect(Math.abs(title.y + title.height / 2 - middle), label).toBeLessThan(6);
        } else {
          expect(title.y, label).toBeCloseTo(height * 0.17, 0);
        }
        expect(height - button.y - button.height, label).toBeCloseTo(bottom, 0);
      }
    });
  }

  // À petite taille, l'italique est plus large que sur la maquette.
  test('à 320 px, « Projets choisis » tient sur une ligne', async ({page}) => {
    await page.setViewportSize({width: 320, height: 640});
    await page.goto('/fr');
    await page.evaluate(() => document.fonts.ready);
    const title = page.locator('#work h2');
    const {height, size} = await title.evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      size: parseFloat(getComputedStyle(el).fontSize),
    }));
    expect(height).toBeLessThan(size * 1.5);
  });

  for (const locale of LOCALES) {
    test(`il tient aux six largeurs (${locale})`, async ({page}) => {
      for (const scene of [true, false]) {
        await openHome(page, `/${locale}`, {scene});
        await page.evaluate(() => document.fonts.ready);
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: 900});
          if (scene) await sceneReady(page);
          await expectInside(page, `${width} px, ${scene ? 'scène' : 'immobile'}`);
        }
      }
    });

    test(`à 320 px, texte agrandi à 200 %, rien n’est coupé (${locale})`, async ({page}) => {
      await page.setViewportSize({width: 320, height: 640});
      // À cette taille, la scène s'efface d'elle-même (home-scene.spec.ts).
      await openHome(page, `/${locale}`, {scene: false});
      await page.addStyleTag({content: 'html { font-size: 200%; }'});
      await page.evaluate(() => document.fonts.ready);
      await expectInside(page, 'titre');

      // La phrase et les boutons passent sous le titre, jamais dessus ni dehors.
      const title = (await page.locator('h1').boundingBox())!;
      const pocket = page.locator('[data-scene="pocket"]');
      expect((await pocket.boundingBox())!.y).toBeGreaterThanOrEqual(title.y + title.height);
      const beyond = (await page.locator('[data-scene="beyond"]').boundingBox())!;
      for (const item of await pocket.locator('p, a').all()) {
        const box = (await item.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320);
        expect(box.y + box.height).toBeLessThanOrEqual(beyond.y);
      }
      // Toute la page suit. Le texte lui-même est mesuré : sa boîte peut tenir, et lui déborder.
      const texts = await textBoxes(page, 'main');
      const cut = texts.filter(({left, right}) => left < 0 || right > 320);
      expect(cut.map(({text}) => text)).toEqual([]);

      // L'adresse se coupe une fois au plus, avant l'arobase.
      const mail = await textBoxes(page, '[data-thread="mail"]');
      expect(mail.map(({text}) => text).join('')).toContain('@');
      expect(new Set(mail.map(({top}) => Math.round(top))).size).toBeLessThanOrEqual(2);

      // Un libellé sur deux lignes reste dans son bouton.
      for (const button of await page.locator('main a.rounded-full').all()) {
        const margins = await button.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const [label, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
          return [label.top - box.top, box.bottom - label.bottom];
        });
        expect(Math.min(...margins)).toBeGreaterThanOrEqual(8);
      }
    });

    // Téléphone couché, tablette dont le navigateur prend un bandeau, petit portable : la
    // phrase n'a plus toujours la place sous un titre à sa taille normale.
    test(`le titre ne touche jamais la phrase ni les boutons (${locale})`, async ({page}) => {
      const sizes: [width: number, height: number, tooLow?: true][] = [
        [320, 480],
        [375, 553],
        // Les cinq domaines n'y tiennent pas : épinglés, les derniers seraient coupés.
        [568, 320, true],
        [667, 375, true],
        [740, 600],
        [844, 390],
        [932, 430],
        [820, 700],
        [1024, 500],
        [1024, 690],
        [1180, 735],
        [1280, 600],
        [1280, 720],
        [1366, 657],
        [1440, 900],
        [1920, 950],
      ];
      for (const wanted of [true, false]) {
        await openHome(page, `/${locale}`, {scene: wanted});
        await page.evaluate(() => document.fonts.ready);
        for (const [width, height, tooLow] of sizes) {
          await page.setViewportSize({width, height});
          const scene = wanted && !tooLow;
          if (scene) await sceneReady(page);
          else await expect(canvases(page)).toHaveCount(0);
          const label = `${width} x ${height}, ${scene ? 'scène' : 'immobile'}`;
          await expectInside(page, label);
          const lines = await textBoxes(page, 'h1 [data-outline]');
          const pocket = await textBoxes(page, '[data-scene="pocket"]');
          const touching = pocket.filter((item) =>
            lines.some(
              (line) =>
                item.left < line.right &&
                item.right > line.left &&
                item.top < line.baseline &&
                item.bottom > line.top,
            ),
          );
          expect
            .soft(
              touching.map(({text}) => text),
              label,
            )
            .toEqual([]);
          const header = (await page.getByRole('banner').boundingBox())!;
          expect
            .soft(Math.min(...lines.map(({top}) => top)), label)
            .toBeGreaterThanOrEqual(header.y + header.height - 16);
          if (scene) {
            const bottom = Math.max(...pocket.map((item) => item.bottom));
            expect.soft(bottom, label).toBeLessThanOrEqual(height - 16);
          }
        }
      }
    });
  }
});

test.describe('contenu', () => {
  for (const [locale, titles] of [
    [
      'en',
      [
        'Beyond writing code.',
        'Selected work',
        'My approach',
        'Experience since 2021',
        'Have a challenge in mind?',
      ],
    ],
    [
      'fr',
      [
        'Au-delà du code.',
        'Projets choisis',
        'Ma méthode',
        'Expérience depuis 2021',
        'Vous avez un défi en tête ?',
      ],
    ],
  ] as const) {
    test(`l’ordre de lecture (${locale})`, async ({page}) => {
      await page.goto(`/${locale}`);
      await expect(page.getByRole('heading', {level: 2})).toHaveText([...titles]);
    });
  }

  for (const locale of LOCALES) {
    test(`chaque domaine mène à sa partie (${locale})`, async ({page}) => {
      await openHome(page, `/${locale}`);
      const region = page.getByRole('region', {name: 'Expertise'});
      await expect(region.getByRole('link')).toHaveCount(5);
      for (const [id, name] of Object.entries(DOMAINS)) {
        await expect(region.getByRole('link', {name: name[locale]})).toHaveAttribute(
          'href',
          `/${locale}/expertise#${id}`,
        );
      }
      await scrollStory(page, 92);
      await region.getByRole('link', {name: DOMAINS.architecture[locale]}).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/expertise#architecture$`));
    });
  }

  test('l’index mène à chaque projet, puis à la page Work', async ({page}) => {
    const errors = watchErrors(page);
    const asked: string[] = [];
    page.on('request', (request) => asked.push(new URL(request.url()).pathname));
    // Sans les liens de la barre : seul « See all projects » mène alors à /en/work.
    await page.setViewportSize({width: 1000, height: 900});
    await page.goto('/en');
    expect(
      await projects(page).evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
    ).toEqual(['synergy', 'smartloan', 'djaiflow', 'issuesync'].map((s) => `/en/work/${s}`));
    const all = page.getByRole('link', {name: 'See all projects'});
    await expect(all).toHaveAttribute('href', '/en/work');

    // Chaque étude est préparée à l'approche de sa ligne, une seule fois, et toutes existent.
    await hydrated(page);
    expect(asked.filter((path) => path.startsWith('/en/work'))).toEqual([]);
    for (const row of await projects(page).all()) {
      await row.scrollIntoViewIfNeeded();
      await expect(row).toBeInViewport();
    }
    await all.scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    for (const slug of ['synergy', 'smartloan', 'djaiflow', 'issuesync']) {
      const count = asked.filter((path) => path === `/en/work/${slug}`).length;
      expect(count, slug).toBeGreaterThan(0);
      expect(count, slug).toBeLessThanOrEqual(PREFETCHES);
    }
    expect(errors).toEqual([]);
  });

  test('la méthode est une liste ordonnée, sans numéro visible', async ({page}) => {
    await page.goto('/fr');
    const steps = page.locator('ol > [data-thread="step"]');
    await expect(steps.getByRole('heading', {level: 3})).toHaveText([
      'Comprendre',
      'Définir',
      'Concevoir',
      'Construire et valider',
      'Améliorer et élargir',
    ]);
    await expect(steps.first()).toHaveCSS('list-style-type', 'none');
  });

  test('le parcours : un poste par ligne, sa période et son lien', async ({page}) => {
    await page.goto('/fr');
    const jobs = page.locator('ol > [data-thread="job"]');
    await expect(jobs).toHaveCount(JOBS.length);
    await expect(jobs.nth(0)).toContainText('FACAM Stairway Togo');
    await expect(jobs.nth(0)).toContainText('Décembre 2025 à novembre 2026');
    await expect(jobs.nth(1)).toContainText('Juillet à août 2026');
    await expect(jobs.nth(3)).toContainText('Mai à novembre 2024');
    await expect(jobs.last()).toContainText('Depuis juin 2021');
    // Nœud plein du fil : les postes en cours.
    await expect(page.locator('[data-thread="job"][data-current]')).toHaveCount(1);
    await expect(page.getByRole('link', {name: 'Voir tout le parcours'})).toHaveAttribute(
      'href',
      '/fr/about#career',
    );
  });

  test('le contact : une adresse, un bouton, deux réseaux', async ({page}) => {
    await page.goto('/fr');
    const mail = page.locator('[data-thread="mail"]');
    await expect(mail).toHaveAttribute('href', /^mailto:\S+@\S+$/);
    expect(await mail.getAttribute('href')).toBe(`mailto:${await mail.textContent()}`);
    await expect(
      page.getByRole('main').getByRole('link', {name: 'Envoyer un message'}),
    ).toHaveAttribute('href', '/fr/contact');
    for (const name of ['LinkedIn', 'GitHub']) {
      await expect(page.getByRole('main').getByRole('link', {name, exact: true})).toHaveAttribute(
        'target',
        '_blank',
      );
    }
  });

  test('les repères du fil sont tous là', async ({page}) => {
    await page.goto('/en');
    const run = page.locator('[data-thread="run"]');
    for (const [name, count] of [
      ['heading', 1],
      ['step', 5],
      ['job', JOBS.length],
      ['mail', 1],
    ] as const) {
      await expect(run.locator(`[data-thread="${name}"]`), name).toHaveCount(count);
    }
  });
});

test.describe('images des projets', () => {
  const images = (page: Page) => page.locator('#work img');

  test('sur téléphone, une image sous chaque nom, à sa taille', async ({page}) => {
    await page.setViewportSize({width: 375, height: 812});
    await page.goto('/en');
    await expect(images(page)).toHaveCount(4);
    for (const image of await images(page).all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
        .toBeGreaterThan(0);
    }
    // Ni floue ni démesurée : 335 px à l'écran, un fichier de 384.
    const captures = images(page).and(page.locator('[src*="_next/image"]'));
    await expect(captures).toHaveCount(4);
    for (const capture of await captures.all()) {
      const file = await capture.evaluate((el: HTMLImageElement) => el.currentSrc);
      expect(file).toMatch(/[?&]w=384\b/);
    }
  });

  test('avec une souris, aucune image n’est affichée ni téléchargée d’avance', async ({page}) => {
    const loaded: string[] = [];
    page.on('request', (request) => {
      if (/_next\/image|-motif/.test(request.url())) loaded.push(request.url());
    });
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/en');
    await page.locator('#work').scrollIntoViewIfNeeded();
    await expect(images(page)).toHaveCount(4);
    for (const image of await images(page).all()) await expect(image).toBeHidden();
    // Une image témoin, paresseuse elle aussi mais visible : quand elle est là, le navigateur
    // a fait son choix pour toutes celles de l'index.
    await page.locator('#work ul').evaluate(
      (list) =>
        new Promise((resolve, reject) => {
          const witness = new Image(40, 40);
          witness.loading = 'lazy';
          witness.onload = resolve;
          witness.onerror = reject;
          witness.src = '/fil/about.svg?temoin';
          list.append(witness);
          witness.scrollIntoView({block: 'center'});
        }),
    );
    expect(loaded).toEqual([]);
  });

  test.describe('tablette tactile', () => {
    test.use({hasTouch: true, isMobile: true, viewport: {width: 1180, height: 820}});

    test('l’image est là aussi', async ({page}) => {
      await page.goto('/en');
      await expect(images(page)).toHaveCount(4);
      for (const image of await images(page).all()) {
        await image.scrollIntoViewIfNeeded();
        await expect(image).toBeVisible();
      }
    });
  });
});

test.describe('un seul fil, de la méthode au contact', () => {
  /** Amène la pointe 110 px sous le haut de ce poste : assez loin de son nœud. */
  const scrollToJob = (page: Page, index: number) =>
    page
      .locator('[data-thread="job"]')
      .nth(index)
      .evaluate((el) =>
        scrollBy({
          top: el.getBoundingClientRect().top + 110 - innerHeight * 0.74,
          behavior: 'instant',
        }),
      );

  /** Le plus bas point vert du couloir, là où rien d'autre ne passe : la pointe. */
  async function expectTip(page: Page, label: string) {
    const {height} = page.viewportSize()!;
    const x = await nodes(page)
      .first()
      .evaluate((el) => {
        const {left, width} = el.getBoundingClientRect();
        return Math.round(left + width / 2);
      });
    const off = async () => {
      const {rows} = await lit(page, {x: x - 12, y: 0, width: 24, height});
      return Math.abs((rows.at(-1) ?? -Infinity) + 1 - height * 0.74);
    };
    await expect.poll(off, {message: label}).toBeLessThanOrEqual(4);
    await page.waitForTimeout(200);
    expect(await off(), `${label}, puis immobile`).toBeLessThanOrEqual(4);
  }

  for (const [width, height] of [
    [1440, 900],
    [375, 812],
  ] as const) {
    test(`${width} px : la pointe reste à 74 % de l’écran, dans les deux sens`, async ({page}) => {
      const messages = watchConsole(page);
      await page.setViewportSize({width, height});
      await openHome(page, '/en');
      for (const index of [1, 4, 2]) {
        await scrollToJob(page, index);
        await expectTip(page, `poste ${index + 1}`);
        // Les nœuds déjà passés sont allumés, les autres non, dans les deux sens aussi.
        for (const [at, node] of (await nodes(page).all()).entries()) {
          await expect(node).toHaveCSS('opacity', at <= index ? '1' : '0');
        }
      }
      expect(messages).toEqual([]);
    });
  }

  test('un nœud par poste, plein pour un poste en cours', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await openHome(page, '/en');
    await scrollToJob(page, JOBS.length - 1);
    const jobs = page.locator('[data-thread="job"]');
    await expect(nodes(page)).toHaveCount(JOBS.length);
    for (const [index, node] of (await nodes(page).all()).entries()) {
      const current = (await jobs.nth(index).getAttribute('data-current')) !== null;
      await expect(node).toHaveCSS('fill', current ? 'rgb(108, 195, 162)' : 'rgb(16, 21, 18)');
      await expect(node).toHaveCSS('opacity', '1');
      // Un long nom tient sur deux lignes : le nœud est à hauteur de la première.
      const line = await jobs
        .nth(index)
        .getByRole('heading')
        .evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const {top, height} = range.getClientRects()[0]!;
          return top + height / 2;
        });
      const {y, height} = (await node.boundingBox())!;
      expect(Math.abs(y + height / 2 - line)).toBeLessThan(12);
    }
  });

  test('tourner le téléphone : la pointe et le trait restent à leur place', async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await openHome(page, '/fr');
    await scrollToJob(page, 2);
    await expectTip(page, 'debout');
    for (const [width, height] of [
      [844, 390],
      [390, 844],
    ] as const) {
      await page.setViewportSize({width, height});
      const label = `${width} x ${height}`;
      await scrollToJob(page, 2);
      await expectTip(page, label);
      await expectUnderlined(page, label);
    }
  });

  test('il suit la page qui change de taille sans que l’écran ne change', async ({page}) => {
    const messages = watchConsole(page);
    await page.setViewportSize({width: 1440, height: 900});
    await openHome(page, '/en');
    await expectUnderlined(page, 'au départ');
    // Le texte du visiteur grandit : les postes descendent, l'adresse aussi.
    for (const size of ['200%', '']) {
      await html(page).evaluate((el, value) => (el.style.fontSize = value), size);
      await scrollToJob(page, 3);
      await expectTip(page, `texte ${size || 'normal'}`);
      await expectUnderlined(page, `texte ${size || 'normal'}`);
    }
    // L'adresse seule change de largeur : le conteneur, lui, garde sa taille.
    const mail = page.locator('[data-thread="mail"]');
    await mail.evaluate((el) => (el.style.letterSpacing = '-0.09em'));
    await expectUnderlined(page, 'adresse plus étroite');
    // Une autre langue refait toute la page.
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole('banner').getByRole('link', {name: 'Français'}).click();
    await expect(html(page)).toHaveAttribute('lang', 'fr');
    await sceneReady(page);
    await scrollToJob(page, 1);
    await expectTip(page, 'en français');
    await expectUnderlined(page, 'en français');
    expect(messages).toEqual([]);
  });

  for (const width of [375, 1440]) {
    test(`${width} px : dans le nœud non plus, rien n’est dessiné sous la pointe`, async ({
      page,
    }) => {
      const height = 900;
      await page.setViewportSize({width, height});
      await openHome(page, '/en', {scene: false});
      await page
        .locator('[data-thread="step"]')
        .nth(1)
        .evaluate((el) =>
          scrollBy({top: el.getBoundingClientRect().top - innerHeight * 0.5, behavior: 'instant'}),
        );
      await expect.poll(() => threads(page).count()).toBeGreaterThan(400);
      const {x} = (await nodes(page).first().boundingBox())!;
      const reach = width < 820 ? 16 : 110;
      const clip = {x: x + 12 - reach, width: 2 * reach, height: 100};
      const rows = async (at: Clip) => (await lit(page, at)).rows.length;
      await expect.poll(() => rows({...clip, y: 500})).toBe(100);
      // Un fil du nœud descend un peu plus bas que la pointe, de moins de 100 px.
      const below = {...clip, y: height * 0.74 + 100, height: height * 0.26 - 100};
      await expect.poll(() => rows(below)).toBe(0);
    });
  }

  // Passé 2450 px de haut environ, la page finit avant que l'adresse n'atteigne la pointe.
  for (const [width, height] of [
    [1440, 3000],
    [800, 3000],
  ] as const) {
    test(`${width} x ${height} : au bout de la page, le trait est fini`, async ({page}) => {
      await page.setViewportSize({width, height});
      await openHome(page, '/en');
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await expectUnderlined(page, 'bas de page');
    });
  }

  for (const [width, height] of [
    [1440, 900],
    [375, 812],
  ] as const) {
    test(`${width} px : à l’approche, un faisceau par image au plus, avant d’être vu`, async ({
      page,
    }) => {
      const strokes = await countStrokes(page);
      await page.setViewportSize({width, height});
      await openHome(page, '/en', {scene: false});
      await approachThread(page);
      const added = await strokes();
      const total = await threads(page).count();
      expect(total).toBeGreaterThan(400);
      expect(added.reduce((sum, {count}) => sum + count, 0)).toBe(total);
      expect(Math.max(...added.map(({count}) => count))).toBeLessThanOrEqual(total / 5);
      expect(added.filter(({seen}) => seen)).toEqual([]);
    });
  }

  // Une règle comme `html:has(.x)` suffit à tout recalculer au moindre ajout. Le coût de
  // chaque image serait alors celui de la page entière, aussi peu qu'on y ajoute.
  test('l’ajouter ne fait pas recalculer les styles de toute la page', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    // Préparer une étude ajoute un script à <head> : un recalcul entier, une fois, sans rapport.
    await page.route(/\/work\/[a-z-]+\?_rsc/, (route) => route.abort());
    await openHome(page, '/en', {scene: false});
    const whole = await page.evaluate(() => document.body.querySelectorAll('*').length);
    const client = await page.context().newCDPSession(page);
    const styled: number[] = [];
    client.on('Tracing.dataCollected', ({value}) => {
      for (const event of value as unknown as {name: string; args: {elementCount?: number}}[]) {
        if (event.name === 'UpdateLayoutTree') styled.push(event.args.elementCount ?? 0);
      }
    });
    await client.send('Tracing.start', {
      transferMode: 'ReportEvents',
      traceConfig: {includedCategories: ['devtools.timeline']},
    });
    await approachThread(page);
    const ended = new Promise((resolve) => client.once('Tracing.tracingComplete', resolve));
    await client.send('Tracing.end');
    await ended;
    expect(styled.length).toBeGreaterThan(10);
    expect(Math.max(...styled)).toBeLessThan(whole / 2);
  });

  test('arrivé droit dessus, ou l’écran tourné, il est entier dès la première image', async ({
    page,
  }) => {
    const strokes = await countStrokes(page);
    await page.setViewportSize({width: 390, height: 780});
    await openHome(page, '/en', {scene: false});
    await page.evaluate(() => document.fonts.ready);
    expect(await strokes()).toEqual([]);
    await scrollToJob(page, 2);
    await expectTip(page, 'arrivée');
    const total = await threads(page).count();
    expect(await strokes()).toEqual([expect.objectContaining({count: total, seen: true})]);
    // Les deux sens ont la mise en page du téléphone, donc autant de tracés.
    for (const [width, height] of [
      [780, 390],
      [390, 780],
    ] as const) {
      await scrollToJob(page, 2);
      await page.setViewportSize({width, height});
      await expectTip(page, `${width} x ${height}`);
      const added = await strokes();
      expect(added.length).toBeGreaterThan(0);
      for (const {count} of added) expect(count).toBe(total);
    }
  });

  test('partir au milieu du dessin ne laisse aucune image en attente', async ({page}) => {
    const observers = await countObservers(page);
    // Dès le premier tracé, la page n'obtient plus d'image : le dessin reste en suspens.
    await page.addInitScript(() => {
      const waiting = new Map<number, FrameRequestCallback>();
      let held = false;
      let id = 1e9;
      const ask = window.requestAnimationFrame.bind(window);
      const cancel = window.cancelAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        if (!held) return ask(callback);
        waiting.set(++id, callback);
        return id;
      };
      window.cancelAnimationFrame = (handle) => {
        if (!waiting.delete(handle)) cancel(handle);
      };
      new MutationObserver(() => {
        held ||= document.querySelector('[data-thread="run"] > svg path') !== null;
      }).observe(document, {childList: true, subtree: true});
      Object.assign(window, {waiting});
    });
    /** Images demandées, et combien le sont deux fois par la même fonction. */
    const waiting = () =>
      page.evaluate(() => {
        const all = [...(window as unknown as {waiting: Map<number, unknown>}).waiting.values()];
        return {all: all.length, twice: all.length - new Set(all).size};
      });
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/en/work');
    await hydrated(page);
    const alone = await observers();
    await page.getByRole('banner').getByRole('link', {name: 'Home'}).click();
    await expect(page).toHaveURL(/\/en$/);
    await hydrated(page);
    // La page qui arrive se remet en haut, parfois après ce premier défilement.
    await expect(async () => {
      await scrollToThread(page, 1.5);
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
      expect(await threads(page).count()).toBeGreaterThan(0);
    }).toPass();
    const started = await threads(page).count();
    expect(started).toBeLessThan(400);
    expect((await waiting()).all).toBeGreaterThan(0);
    // Redessiné en route, il repart de rien, et l'image qu'il attendait est annulée.
    await page.setViewportSize({width: 1400, height: 900});
    await expect.poll(() => threads(page).count()).toBeLessThan(started);
    expect((await waiting()).twice).toBe(0);
    const all = page.getByRole('link', {name: 'See all projects'});
    await all.evaluate((el: HTMLElement) => el.click());
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(page.locator('[data-thread]')).toHaveCount(0);
    expect((await waiting()).all).toBe(0);
    expect(await observers()).toBe(alone);
  });

  test('arrêté, il ne demande plus aucune image', async ({page}) => {
    const calls = await countCalls(page);
    await page.setViewportSize({width: 1440, height: 900});
    // Sans la scène, dont l'horloge tourne aussi.
    await openHome(page, '/en', {scene: false});
    await scrollToJob(page, 1);
    await expectTip(page, 'poste 2');
    const {frames} = await calls(async () => {
      await scrollToJob(page, 2);
      await expectTip(page, 'poste 3');
    });
    expect(frames).toBeGreaterThan(5);
    expect(await calls(() => page.waitForTimeout(500))).toEqual({scrolls: 0, frames: 0});
  });

  test('il n’est que dessin : ni lu, ni cliquable, ni cause de débordement', async ({page}) => {
    await openHome(page, '/en', {scene: false});
    await scrollToJob(page, 2);
    await expect.poll(() => threads(page).count()).toBeGreaterThan(400);
    const svg = page.locator('[data-thread="run"] > svg');
    await expect(svg).toHaveAttribute('aria-hidden', 'true');
    await expect(svg).toHaveCSS('pointer-events', 'none');
    await page.addStyleTag({content: 'html, body { overflow-x: visible !important; }'});
    for (const width of WIDTHS) {
      await page.setViewportSize({width, height: 900});
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
        .toBeLessThanOrEqual(0);
    }
  });

  test('quitter la page en plein mouvement ne laisse rien derrière', async ({page}) => {
    const listeners = await countListeners(page);
    const observers = await countObservers(page);
    const calls = await countCalls(page);
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/en/work');
    await hydrated(page);
    const alone = await observers();

    const left = [];
    for (let trip = 0; trip < 3; trip++) {
      await page.getByRole('banner').getByRole('link', {name: 'Home'}).click();
      await expect(page).toHaveURL(/\/en$/);
      await sceneReady(page);
      await scrollToJob(page, 4);
      await expectTip(page, 'poste 5');
      expect(await observers()).toBeGreaterThan(alone);
      // La souris est sur un projet, l'image la rejoint encore, et la page change.
      const row = projects(page).nth(trip);
      await row.scrollIntoViewIfNeeded();
      const {x, y} = (await row.boundingBox())!;
      await page.mouse.move(x + 200, y + 20);
      await expect(page.locator('#work [data-peek] img')).toHaveCount(4);
      await page.mouse.move(x + 500, y + 24);
      const all = page.getByRole('link', {name: 'See all projects'});
      await all.evaluate((el: HTMLElement) => el.click());
      await expect(page).toHaveURL(/\/en\/work$/);
      await expect(page.locator('[data-thread]')).toHaveCount(0);
      await page.mouse.move(700, 400);
      await page.waitForLoadState('networkidle');
      expect(await observers()).toBe(alone);
      expect(await calls(() => page.waitForTimeout(400))).toEqual({scrolls: 0, frames: 0});
      left.push(await listeners());
      await page.evaluate(() => scrollTo(0, 0));
    }
    expect(left[2]).toEqual(left[0]);
  });

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    /** Tronçons incomplets ou nœuds éteints. */
    const missing = (page: Page) =>
      page.locator('[data-thread="run"] > svg').evaluate(
        (svg) =>
          [...svg.querySelectorAll('path, circle')].filter((el) => {
            const {strokeDasharray, display, opacity} = getComputedStyle(el);
            return strokeDasharray !== 'none' || display === 'none' || opacity !== '1';
          }).length,
      );

    for (const [width, height] of [
      [1440, 900],
      [375, 812],
    ] as const) {
      test(`${width} px : lui aussi attend d’être proche, et arrive peu à peu`, async ({page}) => {
        const strokes = await countStrokes(page);
        await page.setViewportSize({width, height});
        await page.goto('/en');
        await hydrated(page);
        await approachThread(page);
        const added = await strokes();
        const total = await threads(page).count();
        expect(added.reduce((sum, {count}) => sum + count, 0)).toBe(total);
        expect(Math.max(...added.map(({count}) => count))).toBeLessThanOrEqual(total / 5);
        expect(await missing(page)).toBe(0);
      });
    }

    for (const [width, size] of [
      [1440, '100%'],
      [820, '200%'],
      [375, '200%'],
    ] as const) {
      test(`${width} px, texte ${size} : des lettres arrivées tard, même dessin qu’à neuf`, async ({
        page,
      }) => {
        let release = () => {};
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route('**/*.woff2', async (route) => {
          await held;
          await route.continue();
        });
        await page.setViewportSize({width, height: 900});
        await page.goto('/en', {waitUntil: 'commit'});
        await hydrated(page);
        await html(page).evaluate((el, value) => (el.style.fontSize = value), size);
        await scrollToThread(page, 0);
        const drawing = () =>
          page
            .locator('[data-thread="run"] > svg')
            .evaluate((el) =>
              [...el.querySelectorAll('path')].map((path) => path.getAttribute('d')).join(),
            );
        await expect.poll(async () => (await drawing()).length).toBeGreaterThan(1000);
        await page.waitForTimeout(200);
        const early = await drawing();
        release();
        await page.evaluate(() => document.fonts.ready);
        await expect.poll(drawing).not.toBe(early);
        await page.waitForTimeout(200);
        const late = await drawing();
        // Changer ce réglage deux fois refait tout le dessin.
        await page.emulateMedia({reducedMotion: 'no-preference'});
        await page.emulateMedia({reducedMotion: 'reduce'});
        await page.waitForTimeout(200);
        expect((await drawing()) === late).toBe(true);
      });
    }

    test('tout est dessiné, et rien ne suit le défilement', async ({page}) => {
      const calls = await countCalls(page);
      await page.setViewportSize({width: 1440, height: 900});
      await page.goto('/en');
      await hydrated(page);
      await scrollToThread(page, 0);
      await expect(nodes(page)).toHaveCount(JOBS.length);
      expect(await threads(page).count()).toBeGreaterThan(400);
      expect(await missing(page)).toBe(0);
      const {frames} = await calls(async () => {
        for (const index of [1, 4, 2]) {
          await scrollToJob(page, index);
          await page.waitForTimeout(150);
        }
      });
      expect(frames).toBe(0);
      expect(await missing(page)).toBe(0);
      await expectUnderlined(page, 'complet');

      // Le réglage change en route : il se remet à suivre, puis redevient complet.
      await page.emulateMedia({reducedMotion: 'no-preference'});
      await sceneReady(page);
      await scrollToJob(page, 2);
      await expectTip(page, 'animé');
      await page.emulateMedia({reducedMotion: 'reduce'});
      await expect.poll(() => missing(page)).toBe(0);
    });

    for (const locale of LOCALES) {
      test(`il ne passe sur aucun texte à lire (${locale})`, async ({page}) => {
        test.setTimeout(90_000);
        await page.goto(`/${locale}`);
        await hydrated(page);
        for (const size of ['100%', '200%']) {
          await html(page).evaluate((el, value) => (el.style.fontSize = value), size);
          for (const width of [320, 375, 819, 820, 1024, 1200, 1440, 1920]) {
            await page.setViewportSize({width, height: 900});
            await scrollToThread(page, 0);
            await page.waitForTimeout(100);
            const label = `${width} px, texte ${size}`;
            // Les grands titres, eux, sont tissés : le fil passe derrière leurs lettres.
            const read = async (selector: string, margin: number) =>
              (await textBoxes(page, `[data-thread="run"] ${selector}`)).map((box) => ({
                ...box,
                margin,
              }));
            const texts = [
              ...(await read(':is(h3, p, li li, a:not([data-thread]))', width < 820 ? 3 : 12)),
              ...(await read('[data-thread="mail"]', 3)), // le trait la souligne de près
            ];
            expect(texts.length, label).toBeGreaterThan(30);
            const crossed = await page
              .locator('[data-thread="run"] > svg')
              .evaluate((svg, boxes) => {
                const {left, top} = svg.getBoundingClientRect();
                const found = new Set<string>();
                for (const path of svg.querySelectorAll('path')) {
                  const length = path.getTotalLength();
                  for (let at = 0; at <= length; at += 3) {
                    const point = path.getPointAtLength(at);
                    const [x, y] = [point.x + left, point.y + top];
                    for (const box of boxes) {
                      if (
                        x > box.left - box.margin &&
                        x < box.right + box.margin &&
                        y > box.top - box.margin &&
                        y < box.bottom + box.margin
                      ) {
                        found.add(box.text);
                      }
                    }
                  }
                }
                return [...found];
              }, texts);
            expect.soft(crossed, label).toEqual([]);
          }
        }
      });
    }
  });
});

test.describe('image près du curseur', () => {
  const peek = (page: Page) => page.locator('#work [data-peek]');
  const images = (page: Page) => peek(page).locator('img');

  /** L'adresse de l'image du dessus. */
  const shown = (page: Page) =>
    peek(page).evaluate((el) => {
      const layer = (shot: Element) => Number(getComputedStyle(shot).zIndex) || 0;
      const visible = [...el.children].filter(
        (shot) => getComputedStyle(shot).visibility === 'visible',
      );
      const top = visible.sort((a, b) => layer(b) - layer(a))[0];
      return top?.querySelector('img')?.currentSrc ?? '';
    });

  /** Amène cette ligne à l'écran si elle n'y est pas, puis en donne un point. */
  async function pointOn(page: Page, index: number) {
    await projects(page).nth(index).scrollIntoViewIfNeeded();
    const box = (await projects(page).nth(index).boundingBox())!;
    return {x: box.x + 160, y: Math.round(box.y + box.height / 2)};
  }

  async function open(page: Page, path = '/en') {
    await openHome(page, path);
    await page.locator('#work ul').evaluate((el) => el.scrollIntoView({block: 'center'}));
  }

  /** Elle est à droite du curseur, centrée sur lui, sans sortir de l'écran. */
  async function expectBeside(page: Page, {x, y}: {x: number; y: number}) {
    const {width, height} = page.viewportSize()!;
    await expect
      .poll(async () => {
        const box = (await peek(page).boundingBox())!;
        const left = Math.min(x + 36, width - box.width - 20);
        const top = Math.max(20, Math.min(y - box.height / 2, height - box.height - 20));
        return Math.max(Math.abs(box.x - left), Math.abs(box.y - top));
      })
      .toBeLessThan(2);
  }

  test('elle montre le projet survolé, suit la souris, et s’efface en sortant', async ({page}) => {
    const messages = watchConsole(page);
    const asked: string[] = [];
    page.on('request', (request) => {
      if (/_next\/image|-motif/.test(request.url())) asked.push(request.url());
    });
    await page.setViewportSize({width: 1440, height: 900});
    await open(page);
    await expect(peek(page)).toHaveCount(0);
    expect(asked).toEqual([]);

    const first = await pointOn(page, 0);
    await page.mouse.move(first.x, first.y);
    await expect(peek(page)).toHaveAttribute('aria-hidden', 'true');
    await expect(peek(page)).toHaveCSS('opacity', '1');
    await expectBeside(page, first);
    await expect.poll(() => shown(page)).toMatch(/_next\/image\?url=.*synergy/);

    // Elle suit, et le lien reste cliquable dessous.
    await page.mouse.move(first.x + 300, first.y + 6, {steps: 4});
    await expectBeside(page, {x: first.x + 300, y: first.y + 6});
    await expect(peek(page)).toHaveCSS('pointer-events', 'none');

    const third = await pointOn(page, 2);
    await page.mouse.move(third.x, third.y);
    await expect.poll(() => shown(page)).toMatch(/_next\/image\?url=.*djaiflow/);
    await expectBeside(page, third);
    // Seule l'image demandée se découvre ; revenir sur la première la découvrira de nouveau.
    await expect(peek(page).locator('[data-top]')).toHaveCount(1);
    for (const image of await images(page).all()) {
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
        .toBeGreaterThan(0);
    }

    // Au bord droit, elle reste entière à l'écran.
    const {width} = page.viewportSize()!;
    await page.mouse.move(width - 80, third.y);
    await expectBeside(page, {x: width - 80, y: third.y});

    await page.mouse.move(width / 2, 10);
    await expect(peek(page)).toHaveCSS('opacity', '0');
    expect(messages).toEqual([]);
  });

  // Au clic, la souris quitte la ligne pour le voile ; au clavier, elle ne bouge pas.
  for (const [how, act] of [
    ['au clic', (page: Page) => page.mouse.click(160, 450)],
    ['au clavier', (page: Page) => projects(page).nth(1).press('Enter')],
  ] as const) {
    test(`l’aperçu ouvert ${how} l’efface, et elle ne revient qu’après lui`, async ({page}) => {
      await page.setViewportSize({width: 1440, height: 900});
      await open(page);
      await projects(page)
        .nth(1)
        .evaluate((el) => el.scrollIntoView({block: 'center', behavior: 'instant'}));
      await page.mouse.move(160, 450);
      await expect(peek(page)).toHaveCSS('opacity', '1');

      await act(page);
      await expect(page.getByRole('dialog', {name: 'SmartLoan'})).toBeVisible();
      await expect(peek(page)).toHaveCSS('opacity', '0');
      // La souris passe sur les lignes, derrière le voile.
      for (const y of [460, 300, 600, 450]) await page.mouse.move(200, y, {steps: 3});
      await page.waitForTimeout(300);
      await expect(peek(page)).not.toHaveAttribute('data-open');
      await expect(peek(page)).toHaveCSS('opacity', '0');

      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.mouse.move(230, 450);
      await expect(peek(page)).toHaveCSS('opacity', '1');
    });
  }

  test('elle s’efface à l’ouverture même si le navigateur n’annonce rien', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await open(page);
    const point = await pointOn(page, 1);
    await page.mouse.move(point.x, point.y);
    await expect(peek(page)).toHaveCSS('opacity', '1');
    // Chrome dit de lui-même à l'index que le voile couvre la souris ; d'autres attendent
    // qu'elle bouge.
    await page.evaluate(() => {
      for (const type of ['pointerleave', 'pointerover', 'pointermove']) {
        addEventListener(type, (event) => event.stopImmediatePropagation(), true);
      }
    });
    await projects(page).nth(1).press('Enter');
    await expect(page.getByRole('dialog', {name: 'SmartLoan'})).toBeVisible();
    await expect(peek(page)).toHaveCSS('opacity', '0');
  });

  test('effacée puis rouverte, elle ne garde pas l’image d’avant dessous', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await open(page);
    const visible = () =>
      peek(page).evaluate(
        (el) =>
          [...el.children].filter((shot) => getComputedStyle(shot).visibility === 'visible').length,
      );
    for (const index of [0, 1]) {
      const point = await pointOn(page, index);
      await page.mouse.move(point.x, point.y);
      await expect(peek(page)).toHaveCSS('opacity', '1');
      expect(await visible()).toBe(1);
      await page.mouse.move(720, 10);
      await expect(peek(page)).toHaveCSS('opacity', '0');
    }
  });

  test('la page défile sous la souris : l’image change avec la ligne', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await open(page);
    const [second, third] = [await pointOn(page, 1), await pointOn(page, 2)];
    await page.mouse.move(second.x, second.y);
    await expect.poll(() => shown(page)).toMatch(/smartloan/);
    await page.evaluate((top) => scrollBy({top, behavior: 'instant'}), third.y - second.y);
    await expect.poll(() => shown(page)).toMatch(/djaiflow/);
    await page.evaluate(() => scrollBy({top: 900, behavior: 'instant'}));
    await expect(peek(page)).toHaveCSS('opacity', '0');
  });

  test('sous 820 px, l’image est déjà dans la ligne : rien ne suit la souris', async ({page}) => {
    await page.setViewportSize({width: 800, height: 900});
    await open(page);
    const point = await pointOn(page, 0);
    await page.mouse.move(point.x, point.y);
    await page.mouse.move(point.x + 20, point.y);
    await page.waitForTimeout(300);
    expect(
      await projects(page)
        .first()
        .evaluate((el) => el.matches(':hover')),
    ).toBe(true);
    await expect(peek(page)).toHaveCount(0);
  });

  test.describe('tablette tactile', () => {
    test.use({hasTouch: true, isMobile: true, viewport: {width: 1180, height: 820}});

    test('elle n’existe pas, et rien n’est téléchargé deux fois', async ({page}) => {
      const asked: string[] = [];
      page.on('request', (request) => {
        if (/_next\/image|-motif/.test(request.url())) asked.push(request.url());
      });
      await open(page);
      for (const row of await projects(page).all()) {
        await row.scrollIntoViewIfNeeded();
        for (const type of ['pointerover', 'pointermove']) {
          await row.dispatchEvent(type, {bubbles: true, pointerType: 'touch', clientX: 300});
        }
        const image = row.locator('img');
        await expect
          .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
          .toBeGreaterThan(0);
      }
      await expect(peek(page)).toHaveCount(0);
      expect(asked).toHaveLength(4);
    });
  });

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    test('elle se pose près du curseur, et ne le suit pas', async ({page}) => {
      await page.setViewportSize({width: 1440, height: 900});
      await page.goto('/en');
      await hydrated(page);
      await page.locator('#work ul').evaluate((el) => el.scrollIntoView({block: 'center'}));
      const first = await pointOn(page, 0);
      await page.mouse.move(first.x, first.y);
      await expect(peek(page)).toHaveCSS('opacity', '1');
      await expectBeside(page, first);
      await page.mouse.move(first.x + 300, first.y);
      await page.waitForTimeout(300);
      await expectBeside(page, first);
      const second = await pointOn(page, 1);
      await page.mouse.move(second.x + 300, second.y);
      await expectBeside(page, {x: second.x + 300, y: second.y});
      await expect.poll(() => shown(page)).toMatch(/smartloan/);
    });
  });
});

test.describe('clavier', () => {
  test('l’ordre suit la lecture, et chaque focus se voit', async ({page}) => {
    await openHome(page, '/en');
    await page.locator('main').focus();
    const expected = await page
      .locator('main a')
      .evaluateAll((links) => links.map((link) => link.textContent));
    expect(expected.length).toBeGreaterThan(14);

    let previous = 0;
    for (const text of expected) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => {
        const el = document.activeElement!;
        const {outlineColor, outlineStyle, outlineWidth} = getComputedStyle(el);
        return {
          text: el.textContent,
          top: el.getBoundingClientRect().top + scrollY,
          outline: `${outlineWidth} ${outlineStyle} ${outlineColor}`,
        };
      });
      expect(focused.text).toBe(text);
      // Le vert acide, lisible sur la nuit comme sur la forêt (tokens.test.ts).
      expect(focused.outline, text!).toBe('2px solid rgb(214, 255, 88)');
      // Vers le bas de la page, à un bouton voisin près.
      expect(focused.top, text!).toBeGreaterThan(previous - 24);
      previous = focused.top;
    }
  });
});

test.describe('classe js', () => {
  test('posée par la page elle-même, sans attendre aucun fichier', async ({page}) => {
    await page.route(/\.js(\?|$)/, (route) => route.abort());
    await page.goto('/en');
    await expect(html(page)).toHaveClass(/\bjs\b/);
    // Aucun script n'arrivera : au bout de 4 s, la page se montre complète.
    await expect(html(page)).toHaveClass(/\bscene-off\b/, {timeout: 6000});
    await expectComplete(page, 'en');
  });

  test('toujours là après un changement de langue, sans erreur', async ({page}) => {
    const errors = watchErrors(page);
    await page.goto('/en');
    await hydrated(page);
    for (const [name, locale] of [
      ['Français', 'fr'],
      ['English', 'en'],
    ] as const) {
      const before = await html(page).getAttribute('class');
      expect(before).toMatch(/\bjs\b/);
      await page.getByRole('banner').getByRole('link', {name}).click();
      await expect(html(page)).toHaveAttribute('lang', locale);
      // Polices comprises : React recrée la balise, rien ne doit s'y perdre.
      await expect.poll(() => html(page).getAttribute('class')).toBe(before);
      await expect(page.getByRole('heading', {level: 1})).toHaveAccessibleName(TITLE[locale]);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('version publique @public', () => {
  for (const [locale, titles] of [
    [
      'en',
      [
        'Beyond writing code.',
        'Selected work',
        'My approach',
        'Experience since 2021',
        'Have a challenge in mind?',
      ],
    ],
    [
      'fr',
      [
        'Au-delà du code.',
        'Projets choisis',
        'Ma méthode',
        'Expérience depuis 2021',
        'Vous avez un défi en tête ?',
      ],
    ],
  ] as const) {
    test(`les projets mis en avant et les postes confirmés (${locale})`, async ({page}) => {
      const errors = watchErrors(page);
      await page.goto(`/${locale}`);
      await expect(page.getByRole('heading', {level: 2})).toHaveText([...titles]);
      expect(
        await projects(page).evaluateAll((all) => all.map((el) => el.getAttribute('href'))),
      ).toEqual(
        ['synergy', 'smartloan', 'djaiflow', 'issuesync'].map((s) => `/${locale}/work/${s}`),
      );

      const confirmed = JOBS.filter(({status}) => status === 'published');
      await expect(page.locator('[data-thread="job"] h3')).toHaveText(
        confirmed.map(({company}) => company),
      );

      await page.addStyleTag({content: 'html, body { overflow-x: visible !important; }'});
      for (const width of WIDTHS) {
        await page.setViewportSize({width, height: 900});
        expect
          .soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
          .toBeLessThanOrEqual(0);
      }
      expect(errors).toEqual([]);
    });
  }
});
