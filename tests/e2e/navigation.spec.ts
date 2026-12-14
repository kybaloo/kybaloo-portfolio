import {expect, test, type Locator, type Page} from '@playwright/test';
import {passages, watchPassages} from './passages';

const bar = (page: Page) => page.getByRole('banner');
const html = (page: Page) => page.locator('html');
const menuButton = (page: Page) => bar(page).getByRole('button', {name: 'Menu'});
const barLinks = (page: Page) => bar(page).getByRole('navigation').getByRole('link');

/** L'heure n'apparaît qu'après le montage : quand elle est là, React a la main. */
const hydrated = (page: Page) => expect(bar(page).getByText(/\d\d:\d\d/)).toBeAttached();

/** Une page courte ne défile pas assez : elle est allongée. */
async function scrollTo(page: Page, y: number) {
  await page.addStyleTag({content: 'main { min-height: 300vh; }'});
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
}

/** Taille du texte choisie par le visiteur, en % : les `rem` suivent, pas les largeurs. */
const enlargeText = (page: Page, percent: number) =>
  html(page).evaluate((el, size) => (el.style.fontSize = size), `${percent}%`);

test.describe('barre', () => {
  test('1199 px : les liens laissent la place au bouton Menu', async ({page}) => {
    await page.setViewportSize({width: 1199, height: 900});
    await page.goto('/en/work');
    await expect(barLinks(page)).toHaveCount(0);
    await expect(menuButton(page)).toBeVisible();
    await expect(bar(page).getByText(/Lomé/)).toBeHidden();
    await expect(bar(page).getByRole('link', {name: 'Français'})).toBeVisible();
  });

  for (const [locale, labels] of [
    ['en', ['Home', 'Work', 'About', 'Expertise', 'Contact']],
    ['fr', ['Accueil', 'Projets', 'À propos', 'Expertise', 'Contact']],
  ] as const) {
    test(`1200 px : les cinq liens sont visibles (${locale})`, async ({page}) => {
      await page.setViewportSize({width: 1200, height: 900});
      await page.goto(`/${locale}/work`);
      await expect(barLinks(page)).toHaveText(labels);
      await expect(menuButton(page)).toBeVisible();
    });
  }

  test('sous 360 px, la langue quitte la barre et reste au pied de page', async ({page}) => {
    const inBar = bar(page).getByRole('link', {name: 'Français'});
    await page.setViewportSize({width: 360, height: 800});
    await page.goto('/en/work');
    await expect(inBar).toBeVisible();

    await page.setViewportSize({width: 359, height: 800});
    await expect(inBar).toBeHidden();
    await expect(page.getByRole('contentinfo').getByRole('link', {name: 'Français'})).toBeVisible();
  });

  // Une barre fixe n'élargit pas la page : le contrôle de débordement commun
  // ne la voit pas.
  for (const locale of ['en', 'fr']) {
    test(`rien ne se touche ni ne sort de l’écran (${locale})`, async ({page}) => {
      await page.goto(`/${locale}/work`);
      await hydrated(page);
      for (const zoom of [100, 110, 125, 150, 200]) {
        await enlargeText(page, zoom);
        for (const width of [320, 359, 360, 375, 480, 819, 820, 1024, 1199, 1200, 1440, 1920]) {
          await page.setViewportSize({width, height: 900});
          const edges = await bar(page).evaluate((header) =>
            [...header.children]
              .filter((child) => child.checkVisibility())
              .map((child) => child.getBoundingClientRect())
              .flatMap(({left, right}) => [left, right]),
          );
          const label = `${width} px, texte à ${zoom} %`;
          expect.soft(edges.length, label).toBeGreaterThanOrEqual(4);
          expect
            .soft([0, ...edges, width], label)
            .toEqual([0, ...edges, width].sort((a, b) => a - b));
        }
      }
    });

    for (const path of ['', '/work']) {
      test(`320 px, texte à 200 % : Menu et Fermer restent là (/${locale}${path})`, async ({
        page,
      }) => {
        await page.setViewportSize({width: 320, height: 640});
        await page.goto(`/${locale}${path}`);
        await hydrated(page);
        await enlargeText(page, 200);
        await page.evaluate(() => document.fonts.ready);

        /** Le bouton tient à l'écran, assez haut pour le doigt, sans toucher le nom. */
        const expectReachable = async (button: Locator, name: Locator) => {
          const box = (await button.boundingBox())!;
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(320);
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.height).toBeGreaterThanOrEqual(44);
          const beside = (await name.boundingBox())!;
          expect(beside.x).toBeGreaterThanOrEqual(0);
          expect(beside.x + beside.width).toBeLessThanOrEqual(box.x);
        };
        const name = bar(page).getByRole('link', {name: 'Florentin Tchangai'});
        await expectReachable(menuButton(page), name);
        // La barre ne couvre pas le titre de la page.
        const title = (await page.getByRole('heading', {level: 1}).boundingBox())!;
        const {y, height} = (await menuButton(page).boundingBox())!;
        expect(title.y).toBeGreaterThanOrEqual(y + height);

        // Réduite au défilement, son fond s'élargit : il ne passe pas sous le bouton.
        await scrollTo(page, 400);
        await expectReachable(menuButton(page), name);

        await menuButton(page).click();
        const panel = page.getByRole('dialog', {name: 'Menu'});
        const close = panel.getByRole('button', {name: /Close|Fermer/});
        await expectReachable(close, panel.getByText('Florentin Tchangai', {exact: true}));
        // Les langues ont quitté la barre : elles sont ici.
        for (const language of ['English', 'Français']) {
          const link = panel.getByRole('link', {name: language});
          await link.scrollIntoViewIfNeeded();
          await expect(link).toBeInViewport({ratio: 0.99}); // au pixel près
        }
        await close.click();
        await expect(panel).toBeHidden();
      });
    }
  }

  test('après 60 px, il ne reste que le nom et Menu', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/en/work');
    await expect(barLinks(page)).toHaveCount(5);

    await scrollTo(page, 60);
    await expect(barLinks(page)).toHaveCount(0);
    await expect(bar(page).getByText(/Lomé/)).toBeHidden();
    await expect(bar(page).getByRole('link')).toHaveText(['Florentin Tchangai']);
    await expect(menuButton(page)).toBeVisible();

    await scrollTo(page, 0);
    await expect(barLinks(page)).toHaveCount(5);
  });

  test('sur l’accueil, il faut un quart d’écran', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 800});
    await page.goto('/en');
    await scrollTo(page, 210);
    await expect(barLinks(page)).toHaveCount(0);

    await scrollTo(page, 190);
    await expect(barLinks(page)).toHaveCount(5);
  });

  test('la page courante porte aria-current, et elle seule', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/fr/about');
    const current = bar(page).locator('[aria-current="page"]');
    await expect(current).toHaveText(['À propos']);

    await bar(page).getByRole('link', {name: 'Projets'}).click();
    await expect(page).toHaveURL(/\/fr\/work$/);
    await expect(current).toHaveText(['Projets']);

    await bar(page).getByRole('link', {name: 'Florentin Tchangai'}).click();
    await expect(page).toHaveURL(/\/fr$/);
    await expect(current).toHaveText(['Accueil']);
  });
});

test.describe('heure de Lomé', () => {
  test.use({timezoneId: 'Asia/Tokyo', viewport: {width: 1440, height: 900}});

  test('celle de Lomé, où que soit le visiteur, et elle avance', async ({page}) => {
    await page.clock.install({time: new Date('2026-12-12T14:31:30Z')});
    // Pas l'accueil : cette horloge y rejouerait une minute entière d'animation, image par image.
    await page.goto('/en/work');
    await expect(bar(page).getByText('Lomé 14:31')).toBeVisible();
    await page.clock.runFor(60_000);
    await expect(bar(page).getByText('Lomé 14:32')).toBeVisible();
  });

  test('absente du HTML, sa place est réservée', async ({page, request}) => {
    expect(await (await request.get('/en')).text()).not.toMatch(/Lomé (<[^>]+>)*\d\d:\d\d/);

    const clockWidth = () =>
      bar(page)
        .getByText('Lomé')
        .evaluate((el) => el.getBoundingClientRect().width);
    await page.goto('/en');
    await expect(bar(page).getByText(/Lomé \d\d:\d\d/)).toBeVisible();
    const withTime = await clockWidth();
    await bar(page)
      .getByText(/\d\d:\d\d/)
      .evaluate((el) => (el.textContent = ''));
    expect(await clockWidth()).toBeCloseTo(withTime, 0);
  });
});

test.describe('pied de page', () => {
  const footer = (page: Page) => page.getByRole('contentinfo');

  test('navigation, liens extérieurs et droits', async ({page}) => {
    await page.goto('/fr/work');
    await expect(
      footer(page).getByRole('navigation', {name: 'Pied de page'}).getByRole('link'),
    ).toHaveText(['Accueil', 'Projets', 'À propos', 'Expertise', 'Contact']);
    await expect(footer(page).locator('[aria-current="page"]')).toHaveText(['Projets']);

    const elsewhere = footer(page).getByRole('navigation', {name: 'Ailleurs'}).getByRole('link');
    // Pas de lien vers un CV tant que `SITE.cv` n'est pas défini.
    await expect(elsewhere).toHaveText(['Email', 'LinkedIn', 'GitHub']);
    await expect(elsewhere.nth(0)).toHaveAttribute('href', /^mailto:\S+@\S+$/);
    await expect(footer(page)).toContainText('Ingénieur logiciel et architecte de solutions');
    await expect(footer(page)).toContainText(/© \d{4} Florentin Tchangai/);
  });

  test('« Retour en haut » ramène au début, au clavier aussi', async ({page}) => {
    await page.goto('/fr/work');
    await scrollTo(page, 500);
    await footer(page).getByRole('link', {name: 'Retour en haut'}).press('Enter');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', {name: 'Aller au contenu'})).toBeFocused();
  });
});

test.describe('menu', () => {
  const panel = (page: Page) => page.getByRole('dialog', {name: 'Menu'});
  const openMenu = async (page: Page) => {
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await settled(page);
  };

  /** Attend la fin des mouvements du menu : les mots sont alors à leur place. */
  const settled = (page: Page) =>
    panel(page).evaluate((el) =>
      Promise.all(el.getAnimations({subtree: true}).map((animation) => animation.finished)),
    );

  /** Vrai si la page défile à nouveau à la molette. */
  async function expectScrollable(page: Page) {
    await page.addStyleTag({content: 'main { min-height: 300vh; }'});
    await page.mouse.move(300, 400);
    await expect
      .poll(async () => {
        await page.mouse.wheel(0, 120);
        return page.evaluate(() => scrollY);
      })
      .toBeGreaterThan(0);
  }

  /** Part du rideau descendue, de 0 à 100 ; 0 si le panneau n'est plus là. */
  const shownShare = (page: Page) =>
    page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]');
      if (!dialog) return 0;
      const [, , bottom = '0'] = getComputedStyle(dialog).clipPath.match(/[\d.]+(?=%|px)/g) ?? [];
      return 100 - Number(bottom);
    });

  type Step = 'Escape' | 'Menu' | {link: string};
  type Frame = {
    /** Le geste fait juste après ce relevé, s'il y en a un. */
    step?: Step;
    /** Part du rideau déjà descendue, de 0 à 100. */
    shown: number;
    /** Décalage du premier mot, en px. */
    word: number;
    opacity: number;
    title: string;
  };

  /**
   * Joue des gestes et relève le menu à chaque image, le tout dans la page : un
   * aller-retour avec Playwright durerait plus longtemps que le mouvement.
   * `at` compte en ms depuis le début du mouvement que le geste précédent a
   * lancé. Le film s'arrête quand le dernier mouvement est fini ou, avec `gone`,
   * quand le panneau a disparu : une page peut tarder bien plus qu'un mouvement.
   */
  const film = (page: Page, steps: [at: number, step: Step][], until: 'still' | 'gone' = 'still') =>
    page.evaluate(
      ([steps, until]) =>
        new Promise<Frame[]>((resolve) => {
          const act = (step: Step) => {
            if (step === 'Escape') {
              const escape = {key: 'Escape', bubbles: true, cancelable: true};
              document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', escape));
            } else if (step === 'Menu') {
              document.querySelector<HTMLElement>('header button')!.click();
            } else {
              const links = document.querySelectorAll<HTMLElement>('[role="dialog"] a');
              [...links].find((el) => el.textContent === step.link)!.click();
            }
          };
          const frames: Frame[] = [];
          let start = performance.now();
          let moving = true;
          let still = 0;
          const tick = () => {
            const dialog = document.querySelector('[role="dialog"]');
            const running = dialog?.getAnimations({subtree: true}) ?? [];
            if (!moving && running.length > 0) {
              moving = true;
              start = performance.now();
            }
            still = running.length > 0 ? 0 : still + 1;
            if (dialog) {
              const {clipPath, opacity} = getComputedStyle(dialog);
              const sides = [...clipPath.matchAll(/([\d.]+)(?:px|%)/g)].map(([, side]) =>
                Number(side),
              );
              const word = getComputedStyle(dialog.querySelector('li a')!).transform;
              frames.push({
                shown: 100 - (sides[2] ?? sides[0] ?? 0),
                word: word === 'none' ? 0 : new DOMMatrix(word).f,
                opacity: Number(opacity),
                title: document.querySelector('h1')!.textContent!,
              });
            }
            if (steps[0] && moving && performance.now() - start >= steps[0][0]) {
              const [, step] = steps.shift()!;
              if (frames.length > 0) frames.at(-1)!.step = step;
              act(step);
              moving = false;
              still = 0;
            }
            const filming =
              until === 'gone' ? dialog !== null : steps.length > 0 || !moving || still < 20;
            if (filming) requestAnimationFrame(tick);
            else resolve(frames);
          };
          tick();
        }),
      [steps, until] as const,
    );

  test('Échap pendant l’ouverture repart de la position visible', async ({page}) => {
    await page.goto('/en/work');
    const frames = await film(page, [
      [0, 'Menu'],
      [120, 'Escape'],
    ]);
    const turn = frames.findIndex(({step}) => step === 'Escape');
    const before = frames[turn]!;
    const after = frames.slice(turn + 1);

    expect(before.shown).toBeGreaterThan(5);
    expect(before.shown).toBeLessThan(95); // on est bien en plein mouvement
    expect(after.length).toBeGreaterThan(2);
    // Un départ de l'état « ouvert » remonterait à 100, et ramènerait les mots à 0.
    expect(Math.max(...after.map(({shown}) => shown))).toBeLessThanOrEqual(before.shown + 1);
    expect(Math.min(...after.map(({word}) => word))).toBeGreaterThanOrEqual(before.word - 2);
    await expect(panel(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  test('rouvert pendant sa fermeture, il repart aussi d’où il est', async ({page}) => {
    await page.goto('/en/work');
    await openMenu(page);
    const frames = await film(page, [
      [0, 'Escape'],
      [40, 'Menu'],
    ]);
    const turn = frames.findIndex(({step}) => step === 'Menu');
    expect(frames[turn]!.shown).toBeGreaterThan(5);
    expect(frames[turn]!.shown).toBeLessThan(95);
    // Un rideau fermé puis rouvert repasserait par 0.
    expect(Math.min(...frames.slice(turn).map(({shown}) => shown))).toBeGreaterThan(1);
    expect(frames.at(-1)!.shown).toBe(100);
    await expect(panel(page)).toBeVisible();
  });

  test('durées : 480 ms à l’ouverture, 280 à la fermeture, 420 vers une page', async ({page}) => {
    await page.goto('/en/work');
    const curtain = () =>
      panel(page).evaluate((el) =>
        Math.max(...el.getAnimations().map((a) => Number(a.effect!.getComputedTiming().endTime))),
      );
    /** Départ et durée du mouvement de chaque mot. */
    const words = () =>
      panel(page)
        .locator('li a')
        .evaluateAll((links) =>
          links.map((el) => {
            const {transitionDelay, transitionDuration} = getComputedStyle(el);
            return [parseFloat(transitionDelay), parseFloat(transitionDuration)];
          }),
        );
    // Assez lent pour relever chaque mouvement pendant qu'il joue.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Animation.enable');
    await cdp.send('Animation.setPlaybackRate', {playbackRate: 0.1});
    const full = () => cdp.send('Animation.setPlaybackRate', {playbackRate: 20});

    await menuButton(page).click();
    expect(await curtain()).toBe(480);
    expect((await words()).map(([delay]) => delay)).toEqual([0.09, 0.125, 0.16, 0.195, 0.23]);

    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveAttribute('data-ending-style');
    expect(await curtain()).toBeLessThanOrEqual(280);
    expect(new Set((await words()).map(([delay]) => delay))).toEqual(new Set([0]));
    await full();
    await expect(panel(page)).toBeHidden();

    await openMenu(page);
    await cdp.send('Animation.setPlaybackRate', {playbackRate: 0.1});
    await panel(page).getByRole('link', {name: 'About'}).click();
    await expect(panel(page)).toHaveAttribute('data-ending-style');
    expect(await curtain()).toBe(420);
  });

  test('un lien du menu change de page puis referme le rideau', async ({page}) => {
    // La page demandée n'arrive qu'une fois le signal donné, quelle que soit la machine.
    let deliver = () => {};
    const delivered = new Promise<void>((resolve) => (deliver = resolve));
    let asked = () => {};
    const request = new Promise<void>((resolve) => (asked = resolve));
    await page.route(/\/en\/about(\?|$)/, async (route) => {
      asked();
      await delivered;
      await route.continue();
    });
    await watchPassages(page);
    await page.goto('/en/work');
    await scrollTo(page, 500);
    await openMenu(page);

    const filmed = film(page, [[0, {link: 'About'}]], 'gone');
    await request;
    // Bien plus long que tous les mouvements du rideau : s'il n'attendait pas, il serait levé.
    await page.waitForTimeout(800);
    expect(await shownShare(page)).toBe(100);
    await expect(page.locator('h1')).toHaveText('Work');
    deliver();

    const lifting = (await filmed).filter(({shown}) => shown < 99.5);
    expect(lifting.length).toBeGreaterThan(2);
    // Sous le rideau, c'est déjà la nouvelle page.
    expect(new Set(lifting.map(({title}) => title))).toEqual(new Set(['Florentin Tchangai']));

    await expect(page).toHaveURL(/\/en\/about$/);
    await expect(panel(page)).toBeHidden();
    // Rien n'est photographié : la barre se dessinerait par-dessus le rideau.
    await expect.poll(async () => (await passages(page)).map(({named}) => named)).toEqual([[]]);
    // La lecture reprend en haut de la page, pas au bouton Menu.
    await expect(page.locator('main')).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expectScrollable(page);
  });

  // Double clic, ou clic de trop pendant que le rideau découvre la page.
  for (const [first, second, focused] of [
    ['About', 'About', 'main'],
    ['About', 'Contact', 'main'],
    ['Close', 'Close', 'header button'],
  ] as const) {
    test(`${first} puis ${second} pendant que le rideau se lève`, async ({page}) => {
      await page.goto('/en/work');
      await openMenu(page);
      const center = async (name: string) => {
        const item = panel(page).getByText(name, {exact: true});
        const {x, y, width, height} = (await item.boundingBox())!;
        return [x + width / 2, y + height / 2] as const;
      };
      const [once, again] = [await center(first), await center(second)];
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Animation.enable');
      await cdp.send('Animation.setPlaybackRate', {playbackRate: 0.1});

      await page.mouse.click(...once);
      await expect(panel(page)).toHaveAttribute('data-ending-style');
      await page.mouse.click(...again);
      await cdp.send('Animation.setPlaybackRate', {playbackRate: 1});

      await expect(panel(page)).toBeHidden();
      await expect(page.locator(focused)).toBeFocused();
      await expect(page).toHaveURL(first === 'About' ? /\/en\/about$/ : /\/en\/work$/);
    });
  }

  test('ouvert avant que la page n’arrive, il reste par-dessus', async ({page}) => {
    let arrive = () => {};
    const arrival = new Promise<void>((resolve) => (arrive = resolve));
    await page.route(/\/en\/about\?.*_rsc/, async (route) => {
      await arrival;
      await route.continue();
    });
    await watchPassages(page);
    await page.goto('/en/work');
    await hydrated(page);
    await bar(page).getByRole('link', {name: 'About'}).click();
    await openMenu(page);
    await expect(page.locator('h1')).toHaveText('Work');

    arrive();
    await expect(page.locator('h1')).toHaveText('Florentin Tchangai');
    await expect(panel(page)).toBeHidden();
    await expect(page.locator('main')).toBeFocused();
    await expect.poll(async () => (await passages(page)).map(({named}) => named)).toEqual([[]]);
  });

  test('le lien de la page où l’on est referme simplement le menu', async ({page}) => {
    await page.goto('/en/work?ref=cv');
    await scrollTo(page, 500);
    for (const name of ['Work', 'English']) {
      await openMenu(page);
      await panel(page).getByRole('link', {name}).click();
      await expect(panel(page)).toBeHidden();
      await expect(menuButton(page)).toBeFocused();
      await expect(page).toHaveURL(/\/en\/work\?ref=cv$/);
      expect(await page.evaluate(() => scrollY)).toBe(500);
    }
  });

  test('changer de langue depuis le menu le referme aussi', async ({page}) => {
    await page.goto('/en/about');
    await openMenu(page);
    await panel(page).getByRole('link', {name: 'Français'}).click();
    await expect(page).toHaveURL(/\/fr\/about$/);
    await expect(panel(page)).toBeHidden();
    await expect(page.locator('main')).toBeFocused();
    await expectScrollable(page);
  });

  test('Retour du navigateur, menu ouvert : la page précédente, sans menu', async ({page}) => {
    await page.goto('/en/work');
    await scrollTo(page, 500);
    await bar(page).getByRole('link', {name: 'Florentin Tchangai'}).click();
    await expect(page).toHaveURL(/\/en$/);
    await openMenu(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(panel(page)).toBeHidden();
    // Le navigateur rend la position de lecture, et la page défile à nouveau.
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(500);
    await page.mouse.move(300, 400);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);

    // Revenir sur la page quittée ne rouvre pas le menu.
    await page.goForward();
    await expect(page).toHaveURL(/\/en$/);
    await expect(panel(page)).toBeHidden();
  });

  // Les deux adresses mènent à la même page : aucune page n'arrive pour refermer le menu.
  for (const [difference, move] of [
    ['le paramètre', (page: Page) => page.evaluate(() => history.pushState(null, '', '?ref=cv'))],
    ['l’ancre', (page: Page) => page.getByRole('link', {name: 'Explore my work'}).click()],
  ] as const) {
    test(`Retour et Suivant, menu ouvert, quand seul change ${difference}`, async ({page}) => {
      await page.goto('/en');
      await hydrated(page);
      await move(page);
      await expect(page).toHaveURL(/\/en[?#]/);
      for (const go of ['goBack', 'goForward'] as const) {
        await openMenu(page);
        await page[go]();
        await expect(page).toHaveURL(go === 'goBack' ? /\/en$/ : /\/en[?#]/);
        await expect(panel(page)).toBeHidden();
        await expect(html(page)).not.toHaveCSS('overflow-y', 'hidden');
        await expect(menuButton(page)).toBeFocused();
      }
    });
  }

  test('le focus ne sort pas du menu', async ({page}) => {
    await page.goto('/en/work');
    await menuButton(page).press('Enter');
    await expect(panel(page).getByRole('button', {name: 'Close'})).toBeFocused();
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press(key);
        // Aux deux bouts, Base UI ramène le focus à l'image suivante.
        await expect(panel(page).locator(':focus'), `${key}, ${i + 1}`).toHaveCount(1);
      }
    }
  });

  test('ouvert, la page ne défile pas derrière ; fermé, elle défile à nouveau', async ({page}) => {
    await page.goto('/fr/work');
    await page.addStyleTag({content: 'main { min-height: 300vh; }'});
    const html = page.locator('html');
    await openMenu(page);
    await expect(html).toHaveCSS('overflow-y', 'hidden');
    await page.mouse.move(300, 400);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(0);

    // Playwright cache les barres de défilement : le panneau croit donc qu'il n'y en a pas.
    await expect(html).not.toHaveCSS('scrollbar-gutter', 'stable');
    await panel(page).evaluate((el) => el.setAttribute('data-scrollbar', 'true'));
    await expect(html).toHaveCSS('scrollbar-gutter', 'stable');

    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expectScrollable(page);
  });

  test('« Fermer » le referme et rend le focus au bouton Menu', async ({page}) => {
    await page.goto('/fr/work');
    await openMenu(page);
    await panel(page).getByRole('button', {name: 'Fermer'}).click();
    await expect(panel(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [768, 1024],
    [1440, 900],
    [667, 375],
  ] as const) {
    test(`${width} x ${height} : tout le menu est atteignable`, async ({page}) => {
      await page.setViewportSize({width, height});
      for (const locale of ['en', 'fr']) {
        await page.goto(`/${locale}/work`);
        await openMenu(page);
        expect(await panel(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
        expect(await panel(page).boundingBox()).toEqual({x: 0, y: 0, width, height});

        for (const item of await panel(page).locator('a, button').all()) {
          await item.scrollIntoViewIfNeeded();
          const box = (await item.boundingBox())!;
          const name = `${locale}, ${await item.textContent()}`;
          expect(box.x, name).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, name).toBeLessThanOrEqual(width);
          expect(box.y, name).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height, name).toBeLessThanOrEqual(height);
          expect(box.height, name).toBeGreaterThanOrEqual(44);
        }
      }
    });
  }

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    test('fondu de 160 ms, sans déplacement', async ({page}) => {
      await page.goto('/en/work');
      const frames = await film(page, [
        [0, 'Menu'],
        [400, 'Escape'],
      ]);
      expect(new Set(frames.map(({shown}) => shown))).toEqual(new Set([100]));
      expect(new Set(frames.map(({word}) => word))).toEqual(new Set([0]));
      expect(Math.min(...frames.map(({opacity}) => opacity))).toBeLessThan(0.5);
      expect(Math.max(...frames.map(({opacity}) => opacity))).toBe(1);

      await menuButton(page).click();
      await expect(panel(page)).toHaveCSS('transition-duration', '0.16s');
      await expect(panel(page)).toHaveCSS('transition-property', /opacity/);
    });
  });

  test.describe('sans JavaScript', () => {
    test.use({javaScriptEnabled: false});

    test('le bouton Menu, inutile, est masqué', async ({page}) => {
      for (const width of [320, 1440]) {
        await page.setViewportSize({width, height: 800});
        await page.goto('/en/work');
        await expect(menuButton(page)).toBeHidden();
        await expect(
          page.getByRole('contentinfo').getByRole('link', {name: 'Contact'}),
        ).toBeVisible();
      }
    });
  });
});

test.describe('passage de page', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('fondu de 380 ms au plus, barre fixe et soulignement qui glisse', async ({page}) => {
    await watchPassages(page);
    await page.goto('/en/work');
    await bar(page).getByRole('link', {name: 'About'}).click();
    await expect(page.locator('h1')).toHaveText('Florentin Tchangai');
    await expect.poll(async () => (await passages(page)).length).toBe(1);

    const [passage] = await passages(page);
    expect(passage!.end).toBeGreaterThan(0);
    expect(passage!.end).toBeLessThanOrEqual(380);
    expect(passage!.pointerEvents).toBe('none');
    expect(passage!.named.sort()).toEqual(['bar', 'now', 'page']);
    // Sinon la pastille du nom, posée par une page défilée, resterait visible sous la nouvelle.
    expect(passage!.oldBarShown).toBe(false);

    // La page se fond, la barre ne bouge pas, le fil va d'un lien à l'autre.
    const moves = Object.entries(passage!.moves);
    const about = (name: RegExp) =>
      moves.filter(([key]) => name.test(key)).flatMap(([, {properties}]) => properties);
    expect(about(/\(bar\)/)).toEqual([]);
    expect(about(/group\(now\)/)).toContain('transform');
    expect(new Set(about(/\((?!bar|now)/))).toEqual(new Set(['opacity']));
  });

  const center = async (page: Page, name: string) => {
    const {x, y, width, height} = (await bar(page).getByRole('link', {name}).boundingBox())!;
    return [x + width / 2, y + height / 2] as const;
  };

  /** Va de Projets à À propos, et rend la main au moment voulu du passage. */
  async function startPassage(page: Page, moment: 'prise de vue' | 'fondu') {
    await page.addInitScript(() => {
      const start = Document.prototype.startViewTransition;
      Document.prototype.startViewTransition = function (...args) {
        const transition = start.apply(this, args);
        document.documentElement.dataset.etat = 'prise de vue';
        void transition.ready.then(() => (document.documentElement.dataset.etat = 'fondu'));
        return transition;
      };
    });
    await page.goto('/en/work');
    await hydrated(page);
    const about = await center(page, 'About');
    const contact = await center(page, 'Contact');
    await page.mouse.click(...about);
    await page.waitForFunction(
      (moment) => {
        const {etat} = document.documentElement.dataset;
        return moment === 'fondu' ? etat === 'fondu' : etat !== undefined;
      },
      moment,
      {polling: 1},
    );
    return {contact};
  }

  // Au démarrage, le navigateur photographie la page ; ensuite, il montre ces
  // images. Dans les deux cas, il ne trouve plus la barre sous la souris.
  for (const moment of ['prise de vue', 'fondu'] as const) {
    test(`un clic n’est pas perdu (${moment})`, async ({page}) => {
      const {contact} = await startPassage(page, moment);
      await page.mouse.click(...contact);
      await expect(page).toHaveURL(/\/en\/contact$/);
    });

    test(`glisser jusqu’à un lien ne le suit pas (${moment})`, async ({page}) => {
      const {contact} = await startPassage(page, moment);
      await page.mouse.move(700, 500);
      await page.mouse.down();
      await page.mouse.move(...contact, {steps: 4});
      await page.mouse.up();
      await page.waitForTimeout(500); // le temps qu'aurait pris la page Contact
      await expect(page).toHaveURL(/\/en\/about$/);
      await expect(page.locator('h1')).toHaveText('Florentin Tchangai');
    });
  }

  test('Retour vers une ancre suivie plus tôt montre bien sa page', async ({page}) => {
    await page.goto('/en');
    await hydrated(page);
    await page.getByRole('link', {name: 'Explore my work'}).click();
    await expect(page).toHaveURL(/\/en#work$/);
    await page.evaluate(() => window.scrollTo(0, 0));
    await barLinks(page).filter({hasText: 'About'}).click();
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Florentin Tchangai');

    await page.goBack();
    await expect(page).toHaveURL(/\/en#work$/);
    await expect(page.locator('#work')).toBeAttached();
    await page.goBack();
    await expect(page).toHaveURL(/\/en$/);
    await page.goForward();
    await page.goForward();
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Florentin Tchangai');
  });

  test('une ancre suivie avant que React ait la main ne fausse pas Retour', async ({page}) => {
    let release = () => {};
    const ready = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/_next/static/**/*.js', async (route) => {
      await ready;
      await route.continue();
    });
    await page.goto('/en', {waitUntil: 'commit'});
    await page.getByRole('link', {name: 'Explore my work'}).click();
    await expect(page).toHaveURL(/\/en#work$/);
    release();
    await hydrated(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await barLinks(page).filter({hasText: 'About'}).click();
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Florentin Tchangai');

    let loads = 0;
    page.on('load', () => loads++);
    await page.evaluate(() => history.go(-2));
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('#work')).toBeAttached();
    await hydrated(page);
    await page.waitForTimeout(500);
    expect(loads).toBe(1);

    // L'entrée est maintenant connue : plus aucun rechargement.
    await page.evaluate(() => history.go(2));
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Florentin Tchangai');
    await page.evaluate(() => history.go(-2));
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('#work')).toBeAttached();
    expect(loads).toBe(1);
  });

  for (const path of ['/en/zzz', '/fr/%C3%A9t%C3%A9', '/foo.txt', '/fr/about?ref=cv']) {
    test(`« Aller au contenu » ne recharge rien (${path})`, async ({page}) => {
      await page.goto(path);
      await hydrated(page);
      let loads = 0;
      page.on('load', () => loads++);
      const title = await page.getByRole('heading', {level: 1}).textContent();
      const address = page.url();
      const skip = page.locator('a[href="#main"]');
      await skip.press('Enter');
      await expect(page).toHaveURL(`${address}#main`);
      await page.goBack();
      await expect(page).toHaveURL(address);
      await page.goForward();
      await expect(page).toHaveURL(`${address}#main`);
      await page.waitForTimeout(500);
      await expect(page.getByRole('heading', {level: 1})).toHaveText(title!);
      expect(loads).toBe(0);
    });
  }

  test('le menu ouvert au clavier termine le passage, qui le couvrirait', async ({page}) => {
    await startPassage(page, 'fondu');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Animation.enable');
    await cdp.send('Animation.setPlaybackRate', {playbackRate: 0.1}); // le fondu dure 3,8 s
    await menuButton(page).press('Enter');
    await expect(page.getByRole('dialog', {name: 'Menu'})).toBeVisible();
    const images = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(({effect}) =>
              (effect as KeyframeEffect).pseudoElement?.startsWith('::view-transition'),
            ).length,
      );
    await expect.poll(images, {timeout: 1000}).toBe(0);
  });

  test('un clic dans un champ de texte y place le curseur', async ({page}) => {
    await startPassage(page, 'fondu');
    await page.evaluate(() => {
      const field = document.createElement('input');
      field.style.cssText = 'position: fixed; left: 600px; top: 400px; width: 200px; height: 44px';
      document.querySelector('[data-passage="page"]')!.append(field);
    });
    await page.mouse.click(700, 422);
    await expect(page.locator('main input')).toBeFocused();
  });

  test('passage « etude » : la page ne se fond pas, la barre reste au-dessus', async ({page}) => {
    await watchPassages(page);
    // Pendant le chargement, React perd parfois le type d'un passage : il devient un simple fondu.
    await page.goto('/en/work', {waitUntil: 'networkidle'});
    await hydrated(page);
    await page.evaluate(() => {
      const {next} = window as unknown as {
        next: {router: {push(href: string, options: {transitionTypes: string[]}): void}};
      };
      next.router.push('/en/about', {transitionTypes: ['etude']});
    });
    await expect(page.locator('h1')).toHaveText('Florentin Tchangai');
    await expect.poll(async () => (await passages(page)).length).toBe(1);

    const [passage] = await passages(page);
    expect(passage!.named.sort()).toEqual(['bar', 'now']);
    // La couverture qui s'agrandit est en couche 2 (fil.css).
    expect(Number(passage!.barLayer)).toBeGreaterThan(2);
    expect(Object.keys(passage!.moves).filter((key) => key.includes('(bar)'))).toEqual([]);
  });

  test('un navigateur sans View Transitions change simplement de page', async ({page}) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Document.prototype, 'startViewTransition');
    });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/en/work');
    await bar(page).getByRole('link', {name: 'About'}).click();
    await expect(page.locator('h1')).toHaveText('Florentin Tchangai');
    await expect(page).toHaveURL(/\/en\/about$/);
    expect(errors).toEqual([]);
  });

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    test('fondu de 160 ms, rien ne se déplace', async ({page}) => {
      await watchPassages(page);
      await page.goto('/en/work');
      await bar(page).getByRole('link', {name: 'About'}).click();
      await expect(page.locator('h1')).toHaveText('Florentin Tchangai');
      await expect.poll(async () => (await passages(page)).length).toBe(1);

      const [passage] = await passages(page);
      expect(passage!.end).toBe(160);
      const properties = Object.values(passage!.moves).flatMap((move) => move.properties);
      expect(new Set(properties)).toEqual(new Set(['opacity']));
    });
  });
});
