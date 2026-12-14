import {expect, test, type Page} from '@playwright/test';
import {
  canvases,
  countCalls,
  countContexts,
  countListeners,
  expectOpacity,
  holdPrograms,
  holdSceneFile,
  html,
  openHome,
  ribbons,
  routeSceneFile,
  sceneReady,
  scrollStory,
  stage,
  switchContexts,
  track,
  watchConsole,
} from './scene';

const LAST_DOMAIN = '[data-row]:last-child p';

const scrollTop = (page: Page) => page.evaluate(() => scrollY);
const topOf = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => el.getBoundingClientRect().top);

/** Le dernier temps : les cinq domaines sont affichés. */
async function showDomains(page: Page) {
  await scrollStory(page, 92);
  await expectOpacity(page, LAST_DOMAIN, 1);
}

/** Par le menu du téléphone : la page change sans que le document ne change. */
async function leaveForAbout(page: Page) {
  await page.getByRole('banner').getByRole('button', {name: 'Menu'}).click();
  await page.getByRole('dialog').getByRole('link', {name: 'About'}).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.waitForLoadState('networkidle');
}

test.describe('la scène ne retient pas la page', () => {
  test('le titre est là dès la première image', async ({page}) => {
    await page.route(/\.js(\?|$)/, (route) => route.abort());
    await page.goto('/en');
    const shares = await page.locator('h1 [data-outline]').evaluateAll((lines) =>
      lines.map((line) => {
        for (const animation of line.getAnimations()) {
          animation.pause();
          animation.currentTime = 0;
        }
        return Number(getComputedStyle(line).opacity);
      }),
    );
    expect(shares).toHaveLength(4);
    // Parti de zéro, il ne compterait comme affiché qu'une fois les scripts passés.
    expect(Math.min(...shares)).toBeGreaterThan(0.2);
  });

  test('elle n’est demandée qu’une fois le titre affiché', async ({page}) => {
    // Le titre met plus de temps à paraître que la page à devenir interactive.
    await page.addInitScript(() => {
      const slow = new CSSStyleSheet();
      slow.replaceSync('[data-outline] { animation-duration: 1s !important }');
      document.adoptedStyleSheets = [slow];
      addEventListener('animationend', ({target}) => {
        if (!(target as Element).matches('[data-line]:nth-child(4) [data-outline]')) return;
        Object.assign(window, {titleShown: performance.now()});
      });
    });
    const file = await holdSceneFile(page);
    await page.goto('/en');
    const url = await file.asked;
    await file.deliver();
    await sceneReady(page);
    const {title, scene} = await page.evaluate((name) => {
      const [entry] = performance.getEntriesByName(name);
      return {
        title: (window as unknown as {titleShown: number}).titleShown,
        scene: entry!.startTime,
      };
    }, url);
    expect(title).toBeGreaterThan(1000);
    expect(scene).toBeGreaterThanOrEqual(title);
  });

  test('elle attend la carte graphique sans bloquer la page', async ({page}) => {
    const contexts = await countContexts(page);
    const programs = await holdPrograms(page);
    await page.goto('/en');
    await expect.poll(async () => (await contexts()).created).toBe(2);
    await page.waitForTimeout(300);
    expect(await programs.early()).toBe(0);
    await expect(canvases(page)).toHaveCount(0);
    await programs.deliver();
    await sceneReady(page);
  });

  test('refusée pendant cette attente, elle ne laisse rien', async ({page}) => {
    const messages = watchConsole(page);
    const contexts = await countContexts(page);
    const programs = await holdPrograms(page);
    await page.goto('/en');
    await expect.poll(async () => (await contexts()).created).toBe(2);
    await page.emulateMedia({reducedMotion: 'reduce'});
    await expect(html(page)).toHaveClass(/scene-off/);
    await programs.deliver();
    await expect.poll(async () => (await contexts()).alive).toBe(0);
    await expect(canvases(page)).toHaveCount(0);
    expect(await programs.drawn()).toBe(0);
    expect(messages).toEqual([]);
  });
});

test.describe('la scène tient pendant toute la visite', () => {
  test('vingt allers-retours : rien ne s’accumule', async ({page}) => {
    test.setTimeout(180_000); // 72 s sans carte graphique
    const messages = watchConsole(page);
    const contexts = await countContexts(page);
    const listeners = await countListeners(page);
    await page.setViewportSize({width: 1440, height: 900});
    await openHome(page, '/en');

    const bar = page.getByRole('banner').getByRole('navigation');
    const left: Record<string, number>[] = [];
    for (let trip = 1; trip <= 20; trip++) {
      await bar.getByRole('link', {name: 'Work'}).click();
      await expect(page).toHaveURL(/\/en\/work$/);
      await expect(page.locator('canvas')).toHaveCount(0);
      expect((await contexts()).alive).toBe(0);
      left[trip] = await listeners();
      await bar.getByRole('link', {name: 'Home'}).click();
      await expect(page).toHaveURL(/\/en$/);
      await sceneReady(page);
    }
    // Le compteur voit bien quelque chose : la page, hors de la scène, écoute la fenêtre.
    expect(Object.keys(left[2]!).length).toBeGreaterThan(3);
    expect(left[20]).toEqual(left[2]);
    expect(await contexts()).toEqual({created: 42, alive: 2});
    await showDomains(page);
    expect(messages).toEqual([]);
  });

  test('après l’accueil, plus rien n’écoute ni ne tourne', async ({page}) => {
    const listeners = await countListeners(page);
    const calls = await countCalls(page);
    await page.setViewportSize({width: 375, height: 812});

    // Ce que la page écoute quand le visiteur y arrive sans être passé par l'accueil.
    await page.goto('/en/work');
    await leaveForAbout(page);
    const before = await listeners();

    await openHome(page, '/en');
    await showDomains(page);
    await leaveForAbout(page);
    expect(await listeners()).toEqual(before);

    // L'horloge de GSAP aussi s'est arrêtée, sans attendre de s'endormir d'elle-même.
    expect(await calls(() => page.waitForTimeout(500))).toEqual({scrolls: 0, frames: 0});
  });

  test('après l’accueil, tourner l’écran ne déplace pas la page', async ({page}) => {
    const calls = await countCalls(page);
    await page.setViewportSize({width: 375, height: 812});
    await openHome(page, '/en');
    await showDomains(page);
    await leaveForAbout(page);
    await page.evaluate(() => scrollTo(0, 700));
    const {scrolls} = await calls(async () => {
      await page.setViewportSize({width: 812, height: 375});
      await page.waitForTimeout(1500);
    });
    expect(scrolls).toBe(0);
  });

  test('changer de langue garde la scène', async ({page}) => {
    const messages = watchConsole(page);
    await openHome(page, '/en');
    for (const [name, locale] of [
      ['Français', 'fr'],
      ['English', 'en'],
    ] as const) {
      await page.getByRole('banner').getByRole('link', {name}).click();
      await expect(html(page)).toHaveAttribute('lang', locale);
      await expect(html(page)).toHaveClass(/\bjs\b/);
      await sceneReady(page);
    }
    // Aucun délai oublié ne l'éteint plus tard.
    await page.waitForTimeout(4500);
    await sceneReady(page);
    await showDomains(page);
    expect(messages).toEqual([]);
  });

  for (const [name, leave] of [
    ['un domaine', (page: Page) => page.getByRole('link', {name: /Solution architecture/}).click()],
    [
      'le menu',
      async (page: Page) => {
        await page.getByRole('banner').getByRole('button', {name: 'Menu'}).click();
        await page.getByRole('dialog').getByRole('link', {name: 'Work'}).click();
      },
    ],
  ] as const) {
    test(`Retour du navigateur, partie par ${name} : même place`, async ({page}) => {
      await openHome(page, '/en');
      await showDomains(page);
      const before = await scrollTop(page);
      await leave(page);
      await expect(page).toHaveURL(/\/(work|expertise)/);
      await page.goBack();
      await expect(page).toHaveURL(/\/en$/);
      await sceneReady(page);
      await expectOpacity(page, LAST_DOMAIN, 1);
      await expectOpacity(page, 'h1', 0);
      expect(Math.abs((await scrollTop(page)) - before)).toBeLessThanOrEqual(2);
    });
  }

  test('Retour du navigateur : jamais une image du début à la place', async ({page}) => {
    await openHome(page, '/en');
    await showDomains(page);
    await page.getByRole('link', {name: /Solution architecture/}).click();
    await expect(page).toHaveURL(/\/expertise/);
    await expect(canvases(page)).toHaveCount(0);
    // À chaque image : la scène est-elle là quand l'accueil est affiché ?
    await page.evaluate(() => {
      const seen: number[] = [];
      Object.assign(window, {seen});
      const look = () => {
        const stage = document.querySelector('[data-scene="stage"]');
        if (stage) seen.push(stage.querySelectorAll('canvas').length);
        requestAnimationFrame(look);
      };
      look();
    });
    await page.goBack();
    await sceneReady(page);
    const seen = await page.evaluate(() => (window as unknown as {seen: number[]}).seen);
    expect(seen.filter((count) => count < 2)).toEqual([]);
  });

  test('partir avant qu’elle n’arrive : rien ne démarre ailleurs, et rien n’est éteint', async ({
    page,
  }) => {
    const contexts = await countContexts(page);
    const file = await holdSceneFile(page);
    await page.goto('/en');
    await file.asked;
    await page.getByRole('banner').getByRole('link', {name: 'About'}).click();
    await expect(page).toHaveURL(/\/about$/);
    // Le délai de 4 s ne court plus : personne n'attend la scène ici.
    await page.waitForTimeout(4500);
    await file.deliver();
    await page.waitForTimeout(500);
    expect(await contexts()).toEqual({created: 0, alive: 0});
    await page.goBack();
    await sceneReady(page);
  });

  test('un contexte WebGL perdu puis rendu redessine le ruban', async ({page}) => {
    const messages = watchConsole(page);
    const contexts = await countContexts(page);
    await openHome(page, '/en');
    // Le plus petit des deux canvas : celui de derrière ne doit pas cacher l'autre.
    const drawn = () =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            // Lu pendant l'image où la scène dessine : ensuite, le navigateur vide le dessin.
            const read = () => {
              const lit = [...document.querySelectorAll('canvas')].map((source) => {
                const copy = new OffscreenCanvas(source.width, source.height).getContext('2d')!;
                copy.drawImage(source, 0, 0);
                const {data} = copy.getImageData(0, 0, source.width, source.height);
                return data.filter((value, i) => i % 4 === 3 && value > 8).length;
              });
              resolve(Math.min(...lit));
            };
            requestAnimationFrame(() => requestAnimationFrame(read));
          }),
      );
    await expect.poll(drawn).toBeGreaterThan(1000);
    await switchContexts(page, 'loseContext');
    await expect.poll(contexts).toEqual({created: 2, alive: 0});
    await switchContexts(page, 'restoreContext');
    // Un contexte rendu est vide : ce qui se voit ensuite a été redessiné.
    await expect.poll(contexts).toEqual({created: 2, alive: 2});
    await expect.poll(drawn).toBeGreaterThan(1000);
    expect(messages.filter((text) => !/context lost/i.test(text))).toEqual([]);
  });

  test('un contexte rendu après le départ est libéré aussitôt', async ({page}) => {
    const contexts = await countContexts(page);
    await openHome(page, '/en');
    await switchContexts(page, 'loseContext');
    await expect.poll(contexts).toEqual({created: 2, alive: 0});
    await page.getByRole('banner').getByRole('link', {name: 'About'}).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator('canvas')).toHaveCount(0);
    const restored = page.evaluate(() => {
      const {contexts: all} = window as unknown as {contexts: Set<WebGL2RenderingContext>};
      const events = [...all].map(
        ({canvas}) => new Promise((done) => canvas.addEventListener('webglcontextrestored', done)),
      );
      return Promise.all(events).then(() => true);
    });
    await switchContexts(page, 'restoreContext');
    expect(await restored).toBe(true);
    await expect.poll(contexts).toEqual({created: 2, alive: 0});
  });
});

test.describe('la scène n’arrive pas', () => {
  /** La page immobile : rien n'est épinglé, tout se lit, le ruban est son dessin. */
  async function expectStill(page: Page) {
    await expect(html(page)).toHaveClass(/\bscene-off\b/);
    await expect(stage(page)).toHaveCSS('position', 'static');
    await expect(canvases(page)).toHaveCount(0);
    await expect(ribbons(page)).toHaveCount(2);
    for (const image of await ribbons(page).all()) {
      await expect(image).toBeVisible();
      // Il n'est demandé qu'à ce moment-là : visible, il doit aussi être arrivé.
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .not.toBe(0);
    }
    await expectOpacity(page, 'h1', 1);
    await expectOpacity(page, '[data-scene="beyond"] p', 1);
    await expectOpacity(page, LAST_DOMAIN, 1);
    await expect(page.getByRole('link', {name: /Solution architecture/})).toBeVisible();
  }

  test('son fichier est refusé : immobile aussitôt, et pour la visite', async ({page}) => {
    await routeSceneFile(page, (route) => route.abort());
    await page.goto('/en');
    await expect(html(page)).toHaveClass(/scene-off/, {timeout: 3500});
    await expectStill(page);

    // Le fichier passe de nouveau : la page, elle, ne change plus sous les yeux du visiteur.
    await page.unrouteAll({behavior: 'ignoreErrors'});
    await page.getByRole('banner').getByRole('link', {name: 'Français'}).click();
    await expect(html(page)).toHaveAttribute('lang', 'fr');
    await page.waitForTimeout(500);
    await expect(html(page)).toHaveClass(/\bjs\b/);
    await expect(html(page)).toHaveClass(/\bscene-off\b/);
    await expect(canvases(page)).toHaveCount(0);
  });

  test('son fichier ne répond jamais : immobile au bout de 4 s', async ({page}) => {
    await routeSceneFile(page, () => {});
    await page.goto('/en', {waitUntil: 'commit'});
    const start = Date.now();
    await expect(page.locator('h1')).toBeAttached();
    await expect(html(page)).not.toHaveClass(/scene-off/);
    await expect(html(page)).toHaveClass(/scene-off/, {timeout: 5000});
    expect(Date.now() - start).toBeGreaterThan(3000);
    await expectStill(page);
  });

  test('un détour par un autre onglet laisse un nouveau délai', async ({page}) => {
    const file = await holdSceneFile(page);
    await page.goto('/en');
    await file.asked;
    await page.evaluate(async () => {
      for (const hidden of [true, false]) {
        Object.defineProperty(document, 'hidden', {configurable: true, value: hidden});
        document.dispatchEvent(new Event('visibilitychange'));
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    });
    await page.waitForTimeout(4200);
    await expect(html(page)).not.toHaveClass(/scene-off/);
    await file.deliver();
    await sceneReady(page);
  });

  test('un fichier qui arrive trop tard ne rallume rien', async ({page}) => {
    const contexts = await countContexts(page);
    const file = await holdSceneFile(page);
    await page.goto('/en');
    await expect(html(page)).toHaveClass(/scene-off/, {timeout: 5000});
    await file.deliver();
    await page.waitForTimeout(500);
    await expectStill(page);
    expect(await contexts()).toEqual({created: 0, alive: 0});
  });

  test('le visiteur déjà plus bas reste devant ce qu’il lisait', async ({page}) => {
    await routeSceneFile(page, () => {});
    await page.goto('/en#work');
    await expect(html(page)).not.toHaveClass(/scene-off/);
    const before = await topOf(page, '#work');
    const height = await track(page).evaluate((el) => el.clientHeight);
    await expect(html(page)).toHaveClass(/scene-off/, {timeout: 5000});
    expect(await track(page).evaluate((el) => el.clientHeight)).toBeLessThan(height);
    await page.waitForTimeout(200);
    expect(Math.abs((await topOf(page, '#work')) - before)).toBeLessThanOrEqual(2);
  });

  test('un ruban impossible à reconstruire rend la page immobile', async ({page}) => {
    const messages = watchConsole(page);
    const contexts = await countContexts(page);
    await openHome(page, '/en');
    await switchContexts(page, 'loseContext');
    await expect.poll(contexts).toEqual({created: 2, alive: 0});
    await page.evaluate(() => {
      const original = WebGL2RenderingContext.prototype.getProgramParameter;
      WebGL2RenderingContext.prototype.getProgramParameter = function (program, name) {
        return name === this.LINK_STATUS ? false : original.call(this, program, name);
      };
    });
    await switchContexts(page, 'restoreContext');
    await expectStill(page);
    expect((await contexts()).alive).toBe(0);
    expect(messages.filter((text) => !/context lost/i.test(text))).toEqual([]);
  });

  test('économie de données : la scène n’est pas demandée, la page est immobile', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', {value: {saveData: true}});
    });
    let asked = 0;
    await routeSceneFile(page, (route) => {
      asked++;
      return route.continue();
    });
    await page.goto('/en', {waitUntil: 'networkidle'});
    await expectStill(page);
    expect(asked).toBe(0);
  });

  test('économie de données : immobile avant même les scripts', async ({page}) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', {value: {saveData: true}});
    });
    await page.route(/\/_next\/static\/.+\.js/, () => {}); // ils n'arrivent jamais
    await page.goto('/en', {waitUntil: 'commit'});
    await expect(ribbons(page).first()).toBeVisible({timeout: 2000});
    await expect(html(page)).toHaveClass(/scene-off/);
  });

  test('sans WebGL2 : deux images, derrière et devant le titre', async ({page}) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string) {
        return type === 'webgl2' ? null : original.call(this, type);
      } as typeof original;
    });
    const messages = watchConsole(page);
    await page.goto('/en');
    await expect(html(page)).toHaveClass(/scene-off/, {timeout: 3500});
    await expectStill(page);
    const layer = (selector: string) =>
      stage(page)
        .locator(selector)
        .evaluate((el) => Number(getComputedStyle(el).zIndex));
    const title = await layer('[data-scene="hero"]');
    expect(await layer('img[src$="-arriere.svg"]')).toBeLessThan(title);
    expect(await layer('img[src$="-avant.svg"]')).toBeGreaterThan(title);
    expect(messages).toEqual([]);
  });
});

test.describe('mouvement réduit', () => {
  test.use({contextOptions: {reducedMotion: 'reduce'}});

  test('la scène n’est pas demandée ; le réglage peut changer en route', async ({page}) => {
    let asked = 0;
    await routeSceneFile(page, (route) => {
      asked++;
      return route.continue();
    });
    await page.goto('/en');
    await expect(page.getByRole('banner').getByText(/\d\d:\d\d/)).toBeAttached();
    await page.waitForTimeout(500);
    expect(asked).toBe(0);

    await page.emulateMedia({reducedMotion: 'no-preference'});
    await sceneReady(page);
    await showDomains(page);
    await expectOpacity(page, 'h1', 0);

    // Rien ne reste de la scène : ni déplacement, ni texte transparent.
    await page.emulateMedia({reducedMotion: 'reduce'});
    await expect(canvases(page)).toHaveCount(0);
    await expect(stage(page)).toHaveCSS('position', 'static');
    for (const selector of ['h1', '[data-scene="pocket"]', '[data-scene="beyond"] p']) {
      await expectOpacity(page, selector, 1);
    }
    const left = await stage(page).evaluate((el) =>
      [...el.querySelectorAll<HTMLElement>('[data-scene], [data-scene] *')]
        .map(({style}) => style.cssText)
        .filter((text) => /opacity|transform|translate|clip-path|pointer-events/.test(text)),
    );
    expect(left).toEqual([]);
  });
});

test.describe('défilement', () => {
  test('les quatre temps se suivent, dans les deux sens', async ({page}) => {
    const messages = watchConsole(page);
    await openHome(page, '/en');
    const beats: [number, title: 0 | 1, beyond: 0 | 1, domains: 0 | 1][] = [
      [0, 1, 0, 0],
      [45, 0, 1, 0],
      [92, 0, 0, 1],
      [45, 0, 1, 0],
      [0, 1, 0, 0],
    ];
    for (const [percent, title, beyond, domains] of beats) {
      await scrollStory(page, percent);
      await expectOpacity(page, 'h1', title);
      await expectOpacity(page, '[data-scene="pocket"]', title);
      await expectOpacity(page, '[data-scene="beyond"] p', beyond);
      await expectOpacity(page, LAST_DOMAIN, domains);
    }
    // Un temps caché ne prend pas les clics de celui qu'on voit.
    await page.getByRole('link', {name: 'Let’s connect'}).click();
    await expect(page).toHaveURL(/\/en\/contact$/);
    expect(messages).toEqual([]);
  });

  test('« Explore my work » mène aux projets', async ({page}) => {
    await openHome(page, '/en');
    await page.getByRole('link', {name: 'Explore my work'}).click();
    await expect(page).toHaveURL(/\/en#work$/);
    await expect.poll(() => topOf(page, '#work')).toBeCloseTo(0, 0);
    // Une adresse avec #work y mène aussi, et la scène hors de l'écran compte comme dessinée.
    await page.goto('/en/work');
    await openHome(page, '/en#work');
    await page.waitForTimeout(4500);
    await sceneReady(page);
    expect(await topOf(page, '#work')).toBeCloseTo(0, 0);
  });

  test('hors écran ou onglet caché, plus rien n’est dessiné', async ({page}) => {
    await page.addInitScript(() => {
      Object.assign(window, {draws: 0});
      const original = WebGL2RenderingContext.prototype.drawElements;
      WebGL2RenderingContext.prototype.drawElements = function (...args) {
        (window as unknown as {draws: number}).draws++;
        return original.apply(this, args);
      };
    });
    const drawsIn = (ms: number) =>
      page.evaluate(async (wait) => {
        const counter = window as unknown as {draws: number};
        const before = counter.draws;
        await new Promise((resolve) => setTimeout(resolve, wait));
        return counter.draws - before;
      }, ms);
    await openHome(page, '/en');
    expect(await drawsIn(500)).toBeGreaterThan(4);

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', {configurable: true, get: () => true});
    });
    await page.waitForTimeout(100);
    expect(await drawsIn(500)).toBe(0);
    await page.evaluate(() => Reflect.deleteProperty(document, 'hidden'));
    expect(await drawsIn(500)).toBeGreaterThan(4);

    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole('contentinfo')).toBeInViewport();
    await page.waitForTimeout(900); // la fin du lissage
    expect(await drawsIn(500)).toBe(0);
  });
});

test.describe('changement de taille', () => {
  /**
   * Centre de chaque faisceau dessiné, en px, et bas de la ligne qu'il doit tenir. Lu sur
   * une capture de la marge gauche, où les fils passent mais aucun texte.
   */
  async function beams(page: Page) {
    const {height} = page.viewportSize()!;
    const image = await page.screenshot({clip: {x: 0, y: 0, width: 16, height}});
    return page.evaluate(
      async (data) => {
        const bitmap = await createImageBitmap(await (await fetch(data)).blob());
        const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
        context.drawImage(bitmap, 0, 0);
        const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const scale = bitmap.height / innerHeight;
        // Médiane de chaque rangée : un point qui passe ne compte pas.
        const light = Array.from({length: bitmap.height}, (_, y) => {
          const greens = Array.from(
            {length: bitmap.width},
            (_, x) => pixels[(y * bitmap.width + x) * 4 + 1]!,
          );
          return Math.max(0, greens.sort((a, b) => a - b)[bitmap.width >> 1]! - 28);
        });
        return [...document.querySelectorAll('[data-row]')].map((row) => {
          const line = row.getBoundingClientRect().bottom;
          let [sum, weight] = [0, 0];
          for (let y = Math.round((line - 16) * scale); y < (line + 16) * scale; y++) {
            sum += (light[y] ?? 0) * (y / scale);
            weight += light[y] ?? 0;
          }
          return {line, beam: sum / weight};
        });
      },
      `data:image/png;base64,${image.toString('base64')}`,
    );
  }

  async function expectBeams(page: Page, label: string) {
    await expect
      .poll(
        async () => {
          const found = await beams(page);
          expect(found).toHaveLength(5);
          return found.filter(({line, beam}) => !(Math.abs(line - beam) <= 3));
        },
        {message: label},
      )
      .toEqual([]);
  }

  test('tourner le téléphone au milieu des domaines', async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await openHome(page, '/en');
    await showDomains(page);
    await expectBeams(page, 'debout');
    for (const [width, height] of [
      [844, 390],
      [390, 844],
    ] as const) {
      await page.setViewportSize({width, height});
      const label = `${width} x ${height}`;
      await expectOpacity(page, LAST_DOMAIN, 1);
      for (const row of await page.locator('[data-row]').all()) {
        await expect(row, label).toBeInViewport({ratio: 1});
      }
      await expectBeams(page, label);
    }
  });

  test('la place dans le récit est gardée, sur ordinateur aussi', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await openHome(page, '/en');
    await scrollStory(page, 45);
    await expectOpacity(page, '[data-scene="beyond"] p', 1);
    for (const [width, height] of [
      [1000, 900],
      [1000, 600],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({width, height});
      const share = () =>
        track(page).evaluate((el) => {
          const {top, height} = el.getBoundingClientRect();
          return Math.round((-top / (height - innerHeight)) * 100);
        });
      await expect.poll(share, {message: `${width} x ${height}`}).toBe(45);
      await expectOpacity(page, '[data-scene="beyond"] p', 1);
      // Le dessin suit la taille de l'écran : il n'est pas étiré.
      const sizes = await canvases(page).evaluateAll((all) =>
        (all as HTMLCanvasElement[]).map((el) => [el.width, el.height]),
      );
      expect(sizes).toEqual([
        [width, height],
        [width, height],
      ]);
    }
  });
});

test.describe('texte agrandi', () => {
  /** Taille de texte du visiteur, là dès le premier affichage. */
  async function enlargeText(page: Page, percent: number) {
    await page.route(/\/(en|fr)$/, async (route) => {
      if (route.request().resourceType() !== 'document') return route.fallback();
      const response = await route.fetch();
      const body = (await response.text()).replace(
        '<html ',
        `<html style="font-size:${percent}%" `,
      );
      await route.fulfill({response, body});
    });
  }

  for (const [width, height, percent] of [
    [320, 640, 200],
    [375, 667, 200],
    [844, 390, 150],
  ] as const) {
    test(`${width} x ${height}, ${percent} % : la page reste immobile`, async ({page}) => {
      await enlargeText(page, percent);
      await page.setViewportSize({width, height});
      await page.goto('/en');
      await expect(html(page)).toHaveClass(/scene-off/, {timeout: 3000});
      await expect(stage(page)).toHaveCSS('position', 'static');
      await expect(canvases(page)).toHaveCount(0);
    });
  }

  test('1440 x 900, 200 % : tout tient, la scène reste et rien ne se touche', async ({page}) => {
    await enlargeText(page, 200);
    await page.setViewportSize({width: 1440, height: 900});
    await openHome(page, '/en');
    const overlaps = await page.evaluate(() => {
      const pocket = document.querySelector('[data-scene="pocket"]')!;
      const phrase = document.createRange();
      phrase.selectNodeContents(pocket.querySelector('p')!);
      const boxes = [
        ...phrase.getClientRects(),
        ...[...pocket.querySelectorAll('a')].map((link) => link.getBoundingClientRect()),
      ];
      return [...document.querySelectorAll('h1 [data-line]')].flatMap((line) => {
        const {left, right, top, bottom} = line.getBoundingClientRect();
        const middle = (top + bottom) / 2;
        const half = parseFloat(getComputedStyle(line).fontSize) * 0.36;
        return boxes.filter(
          (box) =>
            box.left < right &&
            box.right > left &&
            box.top < middle + half &&
            box.bottom > middle - half,
        );
      });
    });
    expect(overlaps).toEqual([]);
    await scrollStory(page, 92);
    await expectOpacity(page, LAST_DOMAIN, 1);
    await expect(page.locator(LAST_DOMAIN)).toBeInViewport({ratio: 1});
  });

  test('trop grand avec les lettres de secours, la scène vient avec les vraies', async ({page}) => {
    await enlargeText(page, 200);
    let release = () => {};
    const fonts = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\.woff2/, async (route) => {
      await fonts;
      await route.continue();
    });
    await page.setViewportSize({width: 375, height: 667});
    await page.goto('/en', {waitUntil: 'commit'});
    await expect(html(page)).toHaveClass(/scene-off/, {timeout: 3000});
    // Ce que de vraies lettres plus étroites feraient : tout tient, sans que la page ne
    // change de taille.
    await html(page).evaluate((el) => (el.style.fontSize = ''));
    await page.waitForTimeout(300);
    await expect(canvases(page)).toHaveCount(0);
    release();
    await sceneReady(page);
  });

  test('la largeur change : la scène part, puis revient', async ({page}) => {
    await enlargeText(page, 150);
    await page.setViewportSize({width: 1440, height: 900});
    await openHome(page, '/en');
    await scrollStory(page, 45);
    await expectOpacity(page, '[data-scene="beyond"] p', 1);

    await page.setViewportSize({width: 844, height: 390});
    await expect(html(page)).toHaveClass(/scene-off/);
    await expect(canvases(page)).toHaveCount(0);
    await expectOpacity(page, 'h1', 1);

    await page.setViewportSize({width: 1440, height: 900});
    await sceneReady(page);
    // Un écran trop petit n'est pas un échec : rien n'est éteint pour la visite.
    await page.waitForTimeout(4500);
    await sceneReady(page);
  });
});

test.describe('clavier et lecteur d’écran', () => {
  /** L'élément qui a le focus se voit : opaque, et dans l'écran. */
  const focused = (page: Page) =>
    page.evaluate(() => {
      const el = document.activeElement!;
      let opacity = 1;
      for (let node: Element | null = el; node; node = node.parentElement) {
        opacity *= Number(getComputedStyle(node).opacity);
      }
      const {top, bottom} = el.getBoundingClientRect();
      return {
        text: el.querySelector('h3')?.textContent ?? el.textContent,
        opacity,
        inside: top >= 0 && bottom <= innerHeight,
      };
    });
  const NAMES = [
    'Technology strategy',
    'Solution architecture',
    'Software engineering',
    'Data and analytics',
    'Infrastructure and systems',
  ];

  test('le focus amène la scène au bon temps, dans les deux sens', async ({page}) => {
    await openHome(page, '/en');
    // À l'arrivée, les boutons du titre se posent en fondu, jusqu'à 800 ms. Au bout de treize
    // touches, il n'est pas toujours fini : l'opacité de 0,99 lue alors venait de lui, et non du
    // récit. On l'attend, et l'opacité reste exigée entière : jamais un focus invisible.
    await page.locator('[data-scene="pocket"]').evaluate(async (el) => {
      await Promise.all(el.getAnimations({subtree: true}).map(({finished}) => finished));
    });
    await page.getByRole('link', {name: 'Let’s connect'}).focus();
    for (const text of NAMES) {
      await page.keyboard.press('Tab');
      // Sans attendre : jamais un focus invisible, même un instant.
      expect(await focused(page)).toEqual({text, opacity: 1, inside: true});
    }
    await expectOpacity(page, 'h1', 0);
    await page.keyboard.press('Tab');
    expect((await focused(page)).inside).toBe(true);
    for (const text of [...NAMES].reverse()) {
      await page.keyboard.press('Shift+Tab');
      expect(await focused(page)).toEqual({text, opacity: 1, inside: true});
    }
    await page.keyboard.press('Shift+Tab');
    expect(await focused(page)).toEqual({text: 'Let’s connect', opacity: 1, inside: true});
    await expectOpacity(page, 'h1', 1);
  });

  test('pendant le lissage aussi, le focus se voit, et reste', async ({page}) => {
    await openHome(page, '/en');
    await page.getByRole('link', {name: 'Let’s connect'}).focus();
    await page.keyboard.press('Tab');
    expect(await focused(page)).toMatchObject({text: NAMES[0], opacity: 1});

    /** Défile, puis passe au lien avant que le récit n'ait bougé d'une image. */
    const jump = (end: 'top' | 'domains', name: string) =>
      page.evaluate(
        ([to, text]) => {
          const el = document.querySelector('[data-scene="track"]')!;
          scrollTo(0, to === 'top' ? 0 : (el.clientHeight - innerHeight) * 0.92);
          const links = [...document.querySelectorAll<HTMLElement>('[data-scene] a')];
          links.find((link) => link.textContent!.includes(text))!.focus();
        },
        [end, name] as const,
      );
    const expectSeen = async (text: string) => {
      expect(await focused(page)).toMatchObject({text, opacity: 1, inside: true});
      await page.waitForTimeout(900);
      expect(await focused(page)).toMatchObject({text, opacity: 1, inside: true});
    };
    await jump('top', NAMES[1]!); // Début, puis Tab
    await expectSeen(NAMES[1]!);
    await jump('domains', 'Let’s connect');
    await expectSeen('Let’s connect');
    await jump('domains', NAMES[4]!);
    await expectSeen(NAMES[4]!);
  });

  test('avant que la scène n’arrive, un domaine atteint se voit aussi', async ({page}) => {
    const file = await holdSceneFile(page);
    await page.goto('/en');
    await page.getByRole('link', {name: 'Let’s connect'}).focus();
    await page.keyboard.press('Tab');
    expect(await focused(page)).toEqual({text: NAMES[0], opacity: 1, inside: true});
    await expectOpacity(page, 'h1', 0);
    // La scène arrive : elle s'ouvre au temps où se trouve le focus.
    await file.deliver();
    await sceneReady(page);
    expect(await focused(page)).toEqual({text: NAMES[0], opacity: 1, inside: true});
    await expectOpacity(page, LAST_DOMAIN, 1);
    await scrollStory(page, 0);
    await expectOpacity(page, 'h1', 1);
    await expectOpacity(page, LAST_DOMAIN, 0);
  });

  test('tout le texte reste lu, à chaque temps', async ({page}) => {
    await openHome(page, '/en');
    for (const percent of [0, 45, 92]) {
      await scrollStory(page, percent);
      const scene = stage(page);
      await expect(scene.getByRole('heading', {level: 1})).toHaveAccessibleName(
        'I build digital systems that matter.',
      );
      await expect(scene.getByRole('heading', {name: 'Beyond writing code.'})).toHaveCount(1);
      for (const name of ['Explore my work', 'Let’s connect', ...NAMES]) {
        await expect(scene.getByRole('link', {name}), `${name}, ${percent} %`).toHaveCount(1);
      }
      // Les canvas ne disent rien.
      for (const canvas of await canvases(page).all()) {
        await expect(canvas).toHaveAttribute('aria-hidden', 'true');
      }
    }
  });
});

test.describe('chargement', () => {
  for (const [width, height, mobile] of [
    [375, 812, true],
    [1440, 900, false],
  ] as const) {
    test.describe(`${width} px`, () => {
      test.use({viewport: {width, height}, isMobile: mobile, hasTouch: mobile});

      test('rien ne saute, du premier affichage à la fin du récit', async ({page}) => {
        const messages = watchConsole(page);
        await page.addInitScript(() => {
          type Shift = PerformanceEntry & {value: number; sources: {node: Node | null}[]};
          const shifts = {total: 0, page: [] as string[]};
          Object.assign(window, {shifts});
          new PerformanceObserver((list) => {
            for (const {value, sources} of list.getEntries() as Shift[]) {
              shifts.total += value;
              for (const {node} of sources) {
                const element = node instanceof Element ? node : node?.parentElement;
                // L'en-tête, hors de la scène, glisse de quelques pixels quand ses lettres arrivent.
                if (!element?.closest('header')) shifts.page.push(element?.outerHTML ?? 'parti');
              }
            }
          }).observe({type: 'layout-shift', buffered: true});
        });
        await openHome(page, '/fr');
        for (const percent of [0, 30, 60, 100]) {
          await scrollStory(page, percent);
          await page.waitForTimeout(300);
        }
        // Puis le fil, jusqu'au bas de la page.
        await page.locator('[data-thread="mail"]').scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        const shifts = await page.evaluate(
          () => (window as unknown as {shifts: {total: number; page: string[]}}).shifts,
        );
        expect(shifts.page).toEqual([]);
        expect(shifts.total).toBeLessThan(0.001);
        expect(messages).toEqual([]);
      });
    });
  }

  test('les autres pages ne demandent pas la scène', async ({page}) => {
    let asked = 0;
    await routeSceneFile(page, (route) => {
      asked++;
      return route.continue();
    });
    for (const path of ['work', 'about', 'expertise', 'contact']) {
      await page.goto(`/en/${path}`, {waitUntil: 'networkidle'});
    }
    expect(asked).toBe(0);
    await page.goto('/en');
    await sceneReady(page);
    expect(asked).toBeGreaterThan(0);
  });
});

test.describe('les phrases se lisent sur le ruban', () => {
  /**
   * `contrast` : celui du texte avec le point le plus clair de ce qui passe derrière lui.
   * `ribbon` : ce que le ruban allume ailleurs, en pixels. Sans lui, un bon contraste ne
   * prouverait rien.
   */
  async function measure(page: Page, selector: string) {
    const {boxes, color} = await page.locator(selector).evaluate((el) => {
      const text = document.createRange();
      text.selectNodeContents(el);
      return {
        boxes: [...text.getClientRects()].map(({x, y, width, height}) => [x, y, width, height]),
        color: getComputedStyle(el).color,
      };
    });
    // Le texte cache le fond qu'on mesure : on l'efface, sans rien déplacer.
    const style = await page.addStyleTag({content: `${selector} { color: transparent; }`});
    const image = await page.screenshot();
    await style.evaluate((el) => (el as Element).remove());
    const hidden = await page.addStyleTag({
      content: `${selector} { color: transparent; } canvas { visibility: hidden; }`,
    });
    const bare = await page.screenshot();
    await hidden.evaluate((el) => (el as Element).remove());
    return page.evaluate(
      async ({data, without, boxes, color}) => {
        const read = async (url: string) => {
          const bitmap = await createImageBitmap(await (await fetch(url)).blob());
          const copy = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
          copy.drawImage(bitmap, 0, 0);
          return copy;
        };
        const context = await read(data);
        const {width: across, height: down} = context.canvas;
        const [drawn, empty] = [context, await read(without)].map(
          (copy) => copy.getImageData(0, 0, across, down).data,
        ) as [Uint8ClampedArray, Uint8ClampedArray];
        let ribbon = 0;
        for (let i = 1; i < drawn.length; i += 4) if (drawn[i]! > empty[i]! + 12) ribbon++;
        const luminance = (pixels: Uint8ClampedArray, i: number) => {
          const [r, g, b] = [0, 1, 2].map((n) => {
            const value = pixels[i + n]! / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ink = new OffscreenCanvas(1, 1).getContext('2d')!;
        ink.fillStyle = color;
        ink.fillRect(0, 0, 1, 1);
        const text = luminance(ink.getImageData(0, 0, 1, 1).data, 0);
        let brightest = 0;
        for (const [x, y, width, height] of boxes as [number, number, number, number][]) {
          const {data: pixels} = context.getImageData(x, y, width, height);
          for (let i = 0; i < pixels.length; i += 4) {
            brightest = Math.max(brightest, luminance(pixels, i));
          }
        }
        return {contrast: (text + 0.05) / (brightest + 0.05), ribbon};
      },
      {
        data: `data:image/png;base64,${image.toString('base64')}`,
        without: `data:image/png;base64,${bare.toString('base64')}`,
        boxes,
        color,
      },
    );
  }

  // Le pli du ruban, presque blanc, passe où il veut : mesurer un instant ne prouverait rien.
  // Derrière une phrase, il ne reste donc que le fond de la page, à tout moment.
  for (const [width, height] of [
    [375, 812],
    [1440, 900],
  ] as const) {
    test(`à ${width} px, le ruban s’efface derrière elles`, async ({page}) => {
      await page.setViewportSize({width, height});
      await openHome(page, '/en');
      await page.waitForTimeout(2200);
      const measures = [
        await measure(page, '[data-scene="pocket"] p'),
        await measure(page, '[data-scene="pocket"] a:last-child'),
      ];
      for (const percent of [43, 46, 49, 52]) {
        await scrollStory(page, percent);
        await page.waitForTimeout(900);
        measures.push(await measure(page, '[data-scene="beyond"] p'));
      }
      for (const {contrast, ribbon} of measures) {
        expect.soft(contrast).toBeGreaterThan(7);
        expect.soft(ribbon).toBeGreaterThan(2000);
      }
    });
  }
});
