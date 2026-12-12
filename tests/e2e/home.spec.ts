import {expect, test, type Locator, type Page} from '@playwright/test';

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

const html = (page: Page) => page.locator('html');
const track = (page: Page) => page.locator('[data-scene="track"]');
const stage = (page: Page) => page.locator('[data-scene="stage"]');
const ribbons = (page: Page) => stage(page).locator('img[src^="/fil/accueil"]');
const projects = (page: Page) => page.locator('#work').locator('a[href*="/work/"]');

/** L'heure n'apparaît qu'après le montage : quand elle est là, React a la main. */
const hydrated = (page: Page) =>
  expect(page.getByRole('banner').getByText(/\d\d:\d\d/)).toBeAttached();

/**
 * L'état où la scène peut démarrer : haute, épinglée, sans ruban fixe. C'est
 * celui que la tâche 9 anime ; `scene-off` ramène la page immobile.
 * React remet les classes en prenant la main : l'attendre, sinon il annule ce choix.
 */
async function armScene(page: Page, on = true) {
  await hydrated(page);
  await html(page).evaluate((element, off) => element.classList.toggle('scene-off', off), !on);
}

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

test.describe('sans JavaScript', () => {
  test.use({javaScriptEnabled: false});

  for (const locale of LOCALES) {
    test(`tout le texte est lisible, ruban compris (${locale})`, async ({page}) => {
      await page.goto(`/${locale}`);
      await expectComplete(page, locale);
      await expect(html(page)).not.toHaveClass(/\bjs\b/);
      await expect(stage(page)).toHaveCSS('position', 'static');
    });
  }
});

test.describe('mouvement réduit', () => {
  test.use({contextOptions: {reducedMotion: 'reduce'}});

  test('rien n’est épinglé ni animé', async ({page}) => {
    await page.goto('/en');
    // Le réglage du visiteur suffit, même si la scène pouvait démarrer.
    await armScene(page);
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
      await page.goto('/en');
      await armScene(page);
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

  test('scene-off ramène la page immobile et complète', async ({page}) => {
    await page.goto('/en');
    await armScene(page);
    await expect(page.getByRole('link', {name: 'Solution architecture'})).toBeHidden();
    await html(page).evaluate((element) => element.classList.add('scene-off'));
    await expectComplete(page, 'en');
    expect(await heightOf(page, 'track')).toBeCloseTo(await heightOf(page, 'stage'), 0);
  });

  test('la barre se réduit toujours après un quart d’écran', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 800});
    await page.goto('/en');
    await armScene(page);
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
      await page.goto('/en');
      await page.evaluate(() => document.fonts.ready);
      for (const scene of [false, true]) {
        await armScene(page, scene);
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
      await page.goto(`/${locale}`);
      await page.evaluate(() => document.fonts.ready);
      for (const width of WIDTHS) {
        await page.setViewportSize({width, height: 900});
        await expectInside(page, `${width} px, immobile`);
      }
      await armScene(page);
      for (const width of WIDTHS) {
        await page.setViewportSize({width, height: 900});
        await expectInside(page, `${width} px, scène`);
      }
    });

    test(`à 320 px, texte agrandi à 200 %, rien n’est coupé (${locale})`, async ({page}) => {
      await page.setViewportSize({width: 320, height: 640});
      await page.goto(`/${locale}`);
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
      await page.goto(`/${locale}`);
      await page.evaluate(() => document.fonts.ready);
      for (const [width, height] of [
        [320, 480],
        [375, 553],
        [568, 320],
        [667, 375],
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
      ] as const) {
        await page.setViewportSize({width, height});
        for (const scene of [false, true]) {
          await armScene(page, scene);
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
      await page.goto(`/${locale}`);
      const region = page.getByRole('region', {name: 'Expertise'});
      await expect(region.getByRole('link')).toHaveCount(5);
      for (const [id, name] of Object.entries(DOMAINS)) {
        await expect(region.getByRole('link', {name: name[locale]})).toHaveAttribute(
          'href',
          `/${locale}/expertise#${id}`,
        );
      }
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
    ).toEqual(['smartloan', 'univ-check', 'issuesync', 'expo-mit'].map((s) => `/en/work/${s}`));
    const all = page.getByRole('link', {name: 'See all projects'});
    await expect(all).toHaveAttribute('href', '/en/work');

    // Aucune de ces adresses n'est demandée à l'avance. Le lien qui les suit sert de témoin :
    // sa page arrive, donc Next.js a fini de regarder les liens montrés avant lui.
    await hydrated(page);
    expect(asked).not.toContain('/en/work');
    const witness = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/en/work',
    );
    for (const row of await projects(page).all()) {
      await row.scrollIntoViewIfNeeded();
      await expect(row).toBeInViewport();
    }
    await all.scrollIntoViewIfNeeded();
    await (await witness).finished();
    expect(asked.filter((path) => path.startsWith('/en/work/'))).toEqual([]);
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
    await expect(jobs).toHaveCount(6);
    await expect(jobs.nth(0)).toContainText('Ecobank Transnational');
    await expect(jobs.nth(0)).toContainText('Depuis novembre 2024');
    await expect(jobs.nth(1)).toContainText('Mai à novembre 2024');
    await expect(jobs.nth(2)).toContainText('Mai 2023 à février 2024');
    // Nœud plein du fil : les postes en cours (tâche 10).
    await expect(page.locator('[data-thread="job"][data-current]')).toHaveCount(2);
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
      ['job', 6],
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
    await expect(captures).toHaveCount(2);
    for (const capture of await captures.all()) {
      const file = await capture.evaluate((el: HTMLImageElement) => el.currentSrc);
      expect(file).toMatch(/[?&]w=384\b/);
    }
  });

  test('avec une souris, aucune image n’est affichée ni téléchargée', async ({page}) => {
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

    // Sans souris, l'image qui suit le curseur (tâche 10) n'existera pas.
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

test.describe('clavier', () => {
  test('l’ordre suit la lecture, et chaque focus se voit', async ({page}) => {
    await page.goto('/en');
    await hydrated(page);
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
    // Aucun script n'arrivera : la page reste complète.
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
  for (const [locale, titles, since] of [
    [
      'en',
      ['Beyond writing code.', 'Selected work', 'My approach', 'Have a challenge in mind?'],
      /since 20\d\d/i,
    ],
    [
      'fr',
      ['Au-delà du code.', 'Projets choisis', 'Ma méthode', 'Vous avez un défi en tête ?'],
      /depuis 20\d\d/i,
    ],
  ] as const) {
    test(`un seul projet, aucun poste : la page tient (${locale})`, async ({page}) => {
      const errors = watchErrors(page);
      await page.goto(`/${locale}`);
      await expect(page.getByRole('heading', {level: 2})).toHaveText([...titles]);

      await expect(projects(page)).toHaveCount(1);
      await expect(projects(page)).toHaveAttribute('href', `/${locale}/work/issuesync`);
      await expect(projects(page)).toContainText('IssueSync');

      // La section Parcours part entière : son titre, son lien, ses nœuds.
      await expect(page.locator('[data-thread="job"]')).toHaveCount(0);
      await expect(page.locator('main a[href*="#career"]')).toHaveCount(0);
      await expect(page.locator('main')).not.toContainText(since);
      // Le fil garde ce qu'il relie.
      await expect(page.locator('[data-thread="step"]')).toHaveCount(5);
      await expect(page.locator('[data-thread="mail"]')).toHaveCount(1);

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
