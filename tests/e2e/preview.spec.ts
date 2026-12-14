import AxeBuilder from '@axe-core/playwright';
import {expect, test, type Locator, type Page} from '@playwright/test';
import {draftProjects} from './drafts';
import {
  anyPanel,
  closeButton,
  content,
  expectFree,
  hydrated,
  movement,
  offset,
  openIndex,
  openPreview,
  panel,
  playbackRate,
  row,
  scrollTop,
  settled,
  veil,
} from './preview';
import {html, watchConsole} from './scene';

/** Compte les passages (View Transitions) lancés depuis le chargement. */
async function countPassages(page: Page) {
  await page.addInitScript(() => {
    const started: string[][] = [];
    Object.assign(window, {started});
    const start = Document.prototype.startViewTransition;
    Document.prototype.startViewTransition = function (...args) {
      const names = [...document.querySelectorAll<HTMLElement>('body *')]
        .filter((el) => el.checkVisibility())
        .map((el) => getComputedStyle(el).viewTransitionName)
        .filter((name) => name !== 'none');
      started.push(names);
      return start.apply(this, args);
    };
  });
  return () => page.evaluate(() => (window as unknown as {started: string[][]}).started);
}

type Step = 'row' | 'close' | 'escape' | 'back' | 'forward';
type Frame = {step?: Step; x: number; y: number; opacity: number; veil: number};

/**
 * Joue des gestes et relève le panneau à chaque image, le tout dans la page. `at` : où en est
 * le mouvement du panneau, en ms, quand le geste part ; au plus tard, il part à sa fin.
 */
const film = (page: Page, steps: [at: number, step: Step][]) =>
  page.evaluate(
    (steps) =>
      new Promise<Frame[]>((resolve) => {
        const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
        const act = (step: Step) => {
          if (step === 'row') {
            document.querySelector<HTMLElement>('#work a[href$="/work/issuesync"]')!.click();
          } else if (step === 'close') {
            dialog()!.querySelector('button')!.click();
          } else if (step === 'escape') {
            const escape = {key: 'Escape', bubbles: true, cancelable: true};
            document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', escape));
          } else history[step]();
        };
        const frames: Frame[] = [];
        let [moving, still] = [true, 0];
        let running: Animation | undefined;
        const tick = () => {
          const el = dialog();
          const current = el?.getAnimations()[0];
          // Un mouvement coupé laisse la place à un autre : c'est le départ suivant.
          if (current && current !== running) moving = true;
          running = current;
          still = current ? 0 : still + 1;
          if (el) {
            const {transform, opacity} = getComputedStyle(el);
            const {e: x, f: y} = new DOMMatrix(transform);
            const overlay = document.querySelector('[data-slot="dialog-overlay"]')!;
            frames.push({
              x,
              y,
              opacity: Number(opacity),
              veil: Number(getComputedStyle(overlay).opacity),
            });
          }
          const next = steps[0];
          if (next && moving && (!current || Number(current.currentTime) >= next[0])) {
            const [, step] = next;
            steps.shift();
            if (frames.length > 0) frames.at(-1)!.step = step;
            act(step);
            [moving, still] = [false, 0];
          }
          if (steps.length > 0 || still < 30) requestAnimationFrame(tick);
          else resolve(frames);
        };
        tick();
      }),
    steps,
  );

test.describe('aperçu : son adresse', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('le clic ouvre, Retour ferme, Suivant rouvre', async ({page}) => {
    const messages = watchConsole(page);
    const passages = await countPassages(page);
    await openIndex(page);
    const place = await scrollTop(page);
    expect(place).toBeGreaterThan(500);

    await openPreview(page);
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
    await expect(panel(page)).toBeVisible();
    await expect(closeButton(page)).toBeFocused();
    expect(await scrollTop(page)).toBe(place);

    await page.goBack();
    await expect(page).toHaveURL(/\/en$/);
    await expectFree(page);
    await expect(row(page)).toBeFocused();
    expect(await scrollTop(page)).toBe(place);

    await page.goForward();
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
    await expect(panel(page)).toBeVisible();
    await expect(closeButton(page)).toBeFocused();
    expect(await scrollTop(page)).toBe(place);

    // Ni l'un ni l'autre n'est un passage de page : rien n'est photographié.
    expect(await passages()).toEqual([]);
    expect(messages).toEqual([]);
  });

  for (const [how, close] of [
    ['Close', (page: Page) => closeButton(page).click()],
    ['Échap', (page: Page) => page.keyboard.press('Escape')],
    ['un clic à côté', (page: Page) => page.mouse.click(200, 450)],
  ] as const) {
    test(`${how} ferme, rend le focus à la ligne et ne laisse rien derrière`, async ({page}) => {
      await page.goto('/en/about');
      await openIndex(page, '/en?ref=cv');
      const place = await scrollTop(page);
      await openPreview(page);
      await expect(page).toHaveURL(/\/en\?ref=cv&preview=issuesync$/);

      await close(page);
      await expectFree(page);
      await expect(page).toHaveURL(/\/en\?ref=cv$/);
      await expect(row(page)).toBeFocused();
      expect(await scrollTop(page)).toBe(place);

      // L'aperçu ne reste pas dans l'historique : Retour mène à la page d'avant.
      await page.goBack();
      await expect(page).toHaveURL(/\/en\/about$/);
    });
  }

  test('lien partagé : il ouvre, et Fermer laisse sur le site', async ({page}) => {
    const messages = watchConsole(page);
    const passages = await countPassages(page);
    await page.goto('/fr?ref=cv&preview=issuesync#work');
    await expect(panel(page)).toBeVisible();
    await expect(closeButton(page)).toBeFocused();
    const entries = await page.evaluate(() => history.length);

    await closeButton(page).click();
    await expectFree(page);
    await expect(page).toHaveURL(/\/fr\?ref=cv#work$/);
    await expect(row(page)).toBeFocused();
    expect(await page.evaluate(() => history.length)).toBe(entries);
    expect(await passages()).toEqual([]);
    expect(messages).toEqual([]);
  });

  test('rechargé, l’aperçu est toujours là, et Fermer laisse sur le site', async ({page}) => {
    await openIndex(page);
    await openPreview(page);
    await page.reload();
    await expect(panel(page)).toBeVisible();
    await closeButton(page).click();
    await expectFree(page);
    await expect(page).toHaveURL(/\/en$/);
    await expect(row(page)).toBeFocused();
    // La page répond encore : l'aperçu se rouvre.
    await openPreview(page, 'smartloan');
    await expect(page).toHaveURL(/\/en\?preview=smartloan$/);
  });

  for (const slug of ['inconnu', '', '<script>', 'constructor', 'issuesync/']) {
    test(`?preview=${slug} : page normale`, async ({page}) => {
      const messages = watchConsole(page);
      await page.goto(`/en?preview=${slug}`);
      await hydrated(page);
      await page.waitForTimeout(300);
      await expectFree(page);
      await expect(row(page)).toHaveCount(1);
      const address = page.url();
      // Un vrai aperçu s'ouvre quand même, et Retour revient à cette adresse.
      await row(page).scrollIntoViewIfNeeded();
      await openPreview(page);
      await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
      await closeButton(page).click();
      await expectFree(page);
      await expect(page).toHaveURL(address);
      expect(messages).toEqual([]);
    });
  }

  test('l’adresse de référence reste celle de la page, construite d’avance', async ({
    page,
    request,
  }) => {
    for (const locale of ['en', 'fr']) {
      const plain = await (await request.get(`/${locale}`)).text();
      const shared = await request.get(`/${locale}?preview=issuesync`);
      expect(shared.headers()['x-nextjs-prerender'], locale).toContain('1');
      expect(await shared.text(), locale).toBe(plain);
      // L'index est dans le HTML, sans attendre le paramètre.
      for (const slug of ['synergy', 'smartloan', 'djaiflow', 'issuesync']) {
        expect(plain, slug).toMatch(new RegExp(`<a [^>]*href="/${locale}/work/${slug}"`));
      }
    }
    await page.goto('/en?preview=issuesync');
    await expect(panel(page)).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en$/);
  });

  test('ouvert d’un clic, il suit aussi le changement de langue', async ({page}) => {
    await openIndex(page);
    await openPreview(page);
    await page.locator('header a[lang="fr"]').evaluate((el: HTMLElement) => el.click());
    await expect(page).toHaveURL(/\/fr\?preview=issuesync$/);
    await expect(panel(page).getByText('Mon rôle')).toBeVisible();

    // Fermer reste en français : revenir en arrière rendrait la page anglaise.
    await closeButton(page).click();
    await expectFree(page);
    await expect(page).toHaveURL(/\/fr$/);
    await expect(html(page)).toHaveAttribute('lang', 'fr');

    // Derrière, l'aperçu anglais est celui du clic : il se ferme vers l'index.
    await page.goBack();
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
    await expect(panel(page).getByText('My role')).toBeVisible();
    await closeButton(page).click();
    await expectFree(page);
    await expect(page).toHaveURL(/\/en$/);
    await expect(html(page)).toHaveAttribute('lang', 'en');
  });

  test('changer de langue garde l’aperçu ouvert', async ({page}) => {
    await page.goto('/en?preview=issuesync');
    await expect(panel(page).getByText('My role')).toBeVisible();
    // Le voile couvre la barre : le clic vient d'un script, comme d'une extension.
    const french = page.locator('header a[lang="fr"]');
    await expect(french).toHaveAttribute('href', '/fr?preview=issuesync');
    await french.evaluate((el: HTMLElement) => el.click());

    await expect(page).toHaveURL(/\/fr\?preview=issuesync$/);
    await expect(panel(page).getByText('Mon rôle')).toBeVisible();
    await closeButton(page).click();
    await expectFree(page);
    await expect(page).toHaveURL(/\/fr$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
    await expect(panel(page).getByText('My role')).toBeVisible();
  });
});

test.describe('aperçu : la ligne reste un vrai lien', () => {
  for (const [how, options] of [
    ['Ctrl + clic', {modifiers: ['ControlOrMeta']}],
    ['le clic du milieu', {button: 'middle'}],
  ] as const) {
    test(`${how} ouvre un onglet`, async ({page, context}) => {
      // Sans carte graphique, la scène de l'accueil occupe le processeur : Chrome a mis jusqu'à
      // dix secondes à créer l'onglet, quand d'autres tests tournaient.
      test.slow();
      await openIndex(page);
      const opened = context.waitForEvent('page');
      await row(page).click({
        ...options,
        modifiers: 'modifiers' in options ? ['ControlOrMeta'] : [],
      });
      const tab = await opened;
      await expect
        .poll(() => new URL(tab.url()).pathname, {timeout: 20_000})
        .toBe('/en/work/issuesync');
      await expect(tab.locator('h1')).toHaveText('IssueSync', {timeout: 20_000});
      await expectFree(page);
      await expect(page).toHaveURL(/\/en$/);
    });
  }

  test.describe('sans JavaScript', () => {
    test.use({javaScriptEnabled: false});

    for (const locale of ['en', 'fr']) {
      test(`la ligne mène à la page (${locale})`, async ({page}) => {
        await page.goto(`/${locale}?preview=issuesync`);
        await expect(anyPanel(page)).toHaveCount(0);
        await expect(page.locator('#work li a')).toHaveCount(4);
        await row(page).click();
        await expect(page).toHaveURL(new RegExp(`/${locale}/work/issuesync$`));
        await expect(page.locator('h1')).toHaveText('IssueSync');
      });
    }
  });
});

test.describe('aperçu : ce qu’il montre', () => {
  test.use({viewport: {width: 1440, height: 900}});

  const facts = (page: Page) =>
    anyPanel(page)
      .locator('dl > div')
      .evaluateAll((rows) =>
        rows.map((el) => [
          el.querySelector('dt')!.textContent,
          el.querySelector('dd')!.textContent,
        ]),
      );
  const links = (page: Page) =>
    anyPanel(page)
      .getByRole('link')
      .evaluateAll((all) => all.map((el) => [el.textContent, el.getAttribute('href')]));

  for (const [locale, category, expected, actions] of [
    [
      'en',
      'Software engineering',
      [
        ['Context', 'Personal project, open source.'],
        [
          'Business problem',
          'Moving issues between repositories by hand means recreating each one, with its labels.',
        ],
        [
          'Solution',
          'One tool copies them with their labels, from the terminal or inside a CI workflow. It skips the titles it finds among the hundred most recent issues of the target.',
        ],
        ['My role', 'Author and only contributor'],
        ['Technologies', 'Node.js, Octokit, yargs'],
      ],
      ['View full case study', 'View on npm', 'Source on GitHub'],
    ],
    [
      'fr',
      'Ingénierie logicielle',
      [
        ['Contexte', 'Projet personnel, au code ouvert.'],
        [
          'Problème',
          'Déplacer des issues à la main, c’est recréer chacune d’elles, avec ses labels.',
        ],
        [
          'Solution',
          'Un seul outil les copie avec leurs labels, depuis le terminal ou dans une chaîne d’intégration. Il ignore les titres qu’il trouve parmi les cent issues les plus récentes de la cible.',
        ],
        ['Mon rôle', 'Auteur et seul contributeur'],
        ['Technologies', 'Node.js, Octokit, yargs'],
      ],
      ['Lire l’étude de cas', 'Voir sur npm', 'Code sur GitHub'],
    ],
  ] as const) {
    test(`un projet complet (${locale})`, async ({page}) => {
      await page.goto(`/${locale}?preview=issuesync`);
      await expect(panel(page).getByRole('heading', {level: 2})).toHaveText('IssueSync');
      await expect(panel(page).getByText(category, {exact: true})).toBeVisible();
      expect(await facts(page)).toEqual(expected);
      expect(await links(page)).toEqual([
        [actions[0], `/${locale}/work/issuesync`],
        [actions[1], 'https://www.npmjs.com/package/issuesync'],
        [actions[2], 'https://github.com/kybaloo/issuesync'],
      ]);

      // La capture, en couleurs réelles, avec son texte alternatif.
      const capture = panel(page).getByRole('img', {name: /IssueSync/});
      await expect
        .poll(() => capture.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
        .toBeGreaterThan(0);
      await expect(capture).toHaveCSS('filter', 'none');

      const {violations} = await new AxeBuilder({page}).include('[role="dialog"]').analyze();
      expect(violations.map(({id, nodes}) => [id, nodes.map(({html}) => html)])).toEqual([]);
    });
  }

  test('rubriques vides absentes', async ({page}) => {
    await page.goto('/en/work?preview=univ-check');
    await expect(panel(page, 'Univ-Check')).toBeVisible();
    // Ni problème ni solution rédigés : rien n'en parle.
    expect(await facts(page)).toEqual([
      ['My role', 'Frontend developer'],
      ['Technologies', 'Next.js, React, Tailwind CSS'],
    ]);
    expect(await links(page)).toEqual([
      ['Source on GitHub', 'https://github.com/kybaloo/attendance-management-ui'],
    ]);
    // Sans capture : le motif de ses fils, décoratif.
    const image = panel(page, 'Univ-Check').locator('img');
    await expect(image).toHaveAttribute('src', /\/fil\/univ-check-motif/);
    await expect(image).toHaveAttribute('alt', '');

    // Un projet confidentiel : aucun lien.
    await page.goto('/en/work?preview=synergy');
    await expect(panel(page, 'SYNERGY')).toBeVisible();
    expect(await links(page)).toEqual([]);
  });

  test('le navigateur ne reçoit que ce que le panneau montre', async ({request}) => {
    const page = await (await request.get('/en')).text();
    const sent = page.slice(page.indexOf('previews'));
    expect(page).toContain('previews');
    expect(sent).toContain('Moving issues between repositories by hand');
    for (const hidden of ['Déplacer des issues', 'draft', 'featured', 'tagline', 'blurDataURL']) {
      expect(sent, hidden).not.toContain(hidden);
    }
  });
});

test.describe('aperçu : gestes rapides', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('double clic sur une ligne : il s’ouvre et reste ouvert', async ({page}) => {
    await openIndex(page);
    for (const x of [100, 900]) {
      // À gauche, le second clic tombe sur le voile ; à droite, sur le panneau.
      const {y, height} = (await row(page).boundingBox())!;
      await page.mouse.dblclick(x, y + height / 2, {delay: 20});
      await expect(panel(page)).toBeVisible();
      await page.waitForTimeout(700);
      await expect(panel(page)).toBeVisible();
      await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
      // Une seule adresse ajoutée : un seul Retour suffit.
      await page.goBack();
      await expectFree(page);
      await expect(page).toHaveURL(/\/en$/);
    }
  });

  for (const [how, aim] of [
    ['Close', (page: Page) => closeButton(page).boundingBox()],
    ['le voile', async () => ({x: 80, y: 440, width: 40, height: 20})],
  ] as const) {
    test(`double clic sur ${how} : il se ferme, une seule fois`, async ({page}) => {
      await page.goto('/en/about');
      await openIndex(page);
      await openPreview(page);
      const box = (await aim(page))!;
      await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
      await expectFree(page);
      await page.waitForTimeout(400);
      await expectFree(page);
      await expect(page).toHaveURL(/\/en$/);
      await expect(row(page)).toBeFocused();
    });
  }

  test('Échap deux fois : toujours sur la page', async ({page}) => {
    await page.goto('/en/about');
    await openIndex(page);
    await openPreview(page);
    await page.evaluate(() => {
      for (let i = 0; i < 2; i++) {
        const escape = {key: 'Escape', bubbles: true, cancelable: true};
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', escape));
      }
    });
    await expectFree(page);
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/\/en$/);
  });

  test('fermé, rouvert, refermé dans la même seconde : un seul Retour à chaque fois', async ({
    page,
  }) => {
    await openIndex(page);
    await openPreview(page);
    const backs = await page.evaluate(async () => {
      const escape = () =>
        document.activeElement!.dispatchEvent(
          new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}),
        );
      const at = (ms: number, act: () => void) =>
        new Promise<void>((done) => setTimeout(() => (act(), done()), ms));
      const reopened = new Promise<void>((done) => {
        addEventListener('popstate', () => done(), {once: true});
      }).then(() =>
        document.querySelector<HTMLElement>('#work a[href$="/work/issuesync"]')!.click(),
      );
      let asked = 0;
      const second = at(700, () => {
        history.back = () => void asked++; // demandé, et lent à arriver
        escape();
      });
      const third = at(1200, escape);
      escape();
      await Promise.all([reopened, second, third]);
      return asked;
    });
    expect(backs).toBe(1);
  });

  test('Échap pendant l’ouverture repart de la position visible', async ({page}) => {
    await openIndex(page);
    const rate = await playbackRate(page);
    await rate(0.1);
    await row(page).click();
    await expect.poll(async () => (await offset(page)).x).toBeLessThan(600);
    const {x} = await offset(page);
    await page.keyboard.press('Escape');
    await expect(anyPanel(page)).toHaveAttribute('data-ending-style');
    // Ni de sa place, ni du bord : d'où il en était, une image ou deux plus loin.
    const {from} = await movement(page);
    expect(from.x).toBeGreaterThan(20);
    expect(from.x).toBeLessThanOrEqual(x);
    await rate(1);
    await expectFree(page);
    await expect(row(page)).toBeFocused();
  });

  test('Retour puis Suivant pendant la fermeture : il repart d’où il est', async ({page}) => {
    await openIndex(page);
    await openPreview(page);
    const rate = await playbackRate(page);
    await rate(0.1);
    await page.evaluate(() => history.back());
    await expect(anyPanel(page)).toHaveAttribute('data-ending-style');
    await expect.poll(async () => (await offset(page)).x).toBeGreaterThan(20);
    const {x} = await offset(page);
    await page.evaluate(() => history.forward());
    await expect(anyPanel(page)).toHaveAttribute('data-open');
    // Fermé puis rouvert, il serait reparti du bord.
    const {from} = await movement(page);
    expect(from.x).toBeGreaterThanOrEqual(x);
    expect(from.x).toBeLessThan(740);
    await rate(1);
    await settled(page);
    expect(await offset(page)).toEqual({x: 0, y: 0});
    await expect(veil(page)).toHaveCSS('opacity', '1');
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
    await expect(closeButton(page)).toBeFocused();
    // Et il se ferme toujours.
    await closeButton(page).click();
    await expectFree(page);
  });

  test('Suivant et Retour en rafale : la page finit comme son adresse', async ({page}) => {
    await openIndex(page);
    await openPreview(page);
    for (const [moves, open] of [
      [['back', 'forward'], true],
      [['back', 'forward', 'back'], false],
      [['forward', 'back', 'forward'], true],
    ] as const) {
      for (const move of moves) {
        await page.evaluate((name) => history[name](), move);
        await page.waitForTimeout(40);
      }
      await expect(page).toHaveURL(open ? /\/en\?preview=issuesync$/ : /\/en$/);
      if (open) await expect(panel(page)).toBeVisible();
      else await expectFree(page);
      await settled(page);
    }
  });

  test('refermé puis rouvert sur un autre projet, il montre cet autre depuis le haut', async ({
    page,
  }) => {
    await page.setViewportSize({width: 1440, height: 500});
    await openIndex(page);
    await openPreview(page);
    await content(page).evaluate((el) => el.scrollTo(0, 200));
    const rate = await playbackRate(page);
    await rate(0.1);
    await page.keyboard.press('Escape');
    await expect(anyPanel(page)).toHaveAttribute('data-ending-style');
    // Le focus est revenu à l'index : au clavier, la ligne suivante répond déjà.
    await row(page, 'smartloan').press('Enter');
    await expect(anyPanel(page)).toHaveAttribute('data-open');
    await rate(1);
    await settled(page);
    await expect(panel(page, 'SmartLoan')).toBeVisible();
    await expect(content(page)).toHaveJSProperty('scrollTop', 0);
    await page.keyboard.press('Escape');
    await expectFree(page);
    await expect(row(page, 'smartloan')).toBeFocused();
  });
});

test.describe('aperçu : panneau par-dessus la page', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('durées : 440 ms à l’ouverture, 260 à la fermeture', async ({page}) => {
    await openIndex(page);
    const rate = await playbackRate(page);
    const longest = (target: Locator) =>
      target.evaluate((el) =>
        Math.max(...el.getAnimations().map((a) => Number(a.effect!.getComputedTiming().endTime))),
      );
    await rate(0.1);
    await row(page).click();
    await expect(anyPanel(page)).toBeVisible();
    await expect.poll(() => longest(anyPanel(page))).toBe(440);
    expect(await longest(veil(page))).toBe(240);
    const {x, y} = await offset(page);
    expect(x).toBeGreaterThan(0);
    expect(y).toBe(0);
    await rate(20);
    await settled(page);

    await rate(0.1);
    await page.keyboard.press('Escape');
    await expect(anyPanel(page)).toHaveAttribute('data-ending-style');
    expect(await longest(anyPanel(page))).toBe(260);
    expect(await longest(veil(page))).toBe(200);
    await rate(1);
    await expectFree(page);
  });

  for (const [width, height, box] of [
    [1440, 900, {x: 680, y: 0, width: 760, height: 900}],
    [1024, 768, {x: 1024 - 634.88, y: 0, width: 634.88, height: 768}],
    [820, 1180, {x: 820 - 508.4, y: 0, width: 508.4, height: 1180}],
    [819, 1180, {x: 0, y: 1180 * 0.08, width: 819, height: 1180 * 0.92}],
    [375, 812, {x: 0, y: 812 * 0.08, width: 375, height: 812 * 0.92}],
  ] as const) {
    test(`${width} px : à sa place, depuis ${width < 820 ? 'le bas' : 'la droite'}`, async ({
      page,
    }) => {
      await page.setViewportSize({width, height});
      await openIndex(page);
      const frames = await film(page, [[0, 'row']]);
      const along = width < 820 ? 'y' : 'x';
      const across = width < 820 ? 'x' : 'y';
      expect(new Set(frames.map((frame) => frame[across]))).toEqual(new Set([0]));
      expect(frames.filter((frame) => frame[along] > 1).length).toBeGreaterThan(2);
      const place = (await anyPanel(page).boundingBox())!;
      for (const side of ['x', 'y', 'width', 'height'] as const) {
        expect(place[side], side).toBeCloseTo(box[side], 0);
      }
    });
  }

  test('la page ne défile pas derrière, et garde sa place', async ({page}) => {
    await openIndex(page);
    const place = await scrollTop(page);
    await openPreview(page);
    await expect(html(page)).toHaveCSS('overflow-y', 'hidden');
    await page.mouse.move(200, 450);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(300);
    expect(await scrollTop(page)).toBe(place);

    // Playwright cache les barres de défilement : le panneau croit donc qu'il n'y en a pas.
    await expect(html(page)).not.toHaveCSS('scrollbar-gutter', 'stable');
    await anyPanel(page).evaluate((el) => el.setAttribute('data-scrollbar', 'true'));
    await expect(html(page)).toHaveCSS('scrollbar-gutter', 'stable');

    await page.keyboard.press('Escape');
    await expectFree(page);
    expect(await scrollTop(page)).toBe(place);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(place);
  });

  test('le focus ne sort pas du panneau', async ({page}) => {
    await openIndex(page);
    await row(page).press('Enter');
    await expect(closeButton(page)).toBeFocused();
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press(key);
        await expect(anyPanel(page).locator(':focus'), `${key}, ${i + 1}`).toHaveCount(1);
      }
    }
  });

  test('sa ligne cachée par un filtre, le focus va au repli de la page', async ({page}) => {
    await openIndex(page);
    await openPreview(page);
    // Ce que fera /work : la ligne sort de l'écran, et le filtre actif se désigne.
    const all = page.locator('#work a[href$="/work"]');
    await all.evaluate((el) => {
      el.insertAdjacentHTML('beforebegin', '<button data-preview-fallback hidden></button>');
      el.setAttribute('data-preview-fallback', '');
    });
    await row(page).evaluate((el) => (el.closest('li')!.style.display = 'none'));
    await page.keyboard.press('Escape');
    await expectFree(page);
    await expect(all).toBeFocused();
  });

  test('après lui, le passage entre pages et le menu sont intacts', async ({page}) => {
    const passages = await countPassages(page);
    await openIndex(page);
    await openPreview(page);
    await page.keyboard.press('Escape');
    await expectFree(page);
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole('banner').getByRole('link', {name: 'About'}).click();
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Florentin Tchangai');
    await expect.poll(async () => (await passages()).length).toBe(1);
    // `couverture` n'existe que dans le panneau ouvert : elle ne se mêle pas au passage.
    expect((await passages())[0]).not.toContain('couverture');
    await expect(page.locator('[data-passage="page"]')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/en$/);
    await page.getByRole('banner').getByRole('button', {name: 'Menu'}).click();
    await expect(page.getByRole('dialog', {name: 'Menu'})).toBeVisible();
    await page.getByRole('dialog', {name: 'Menu'}).getByRole('link', {name: 'Contact'}).click();
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Have a challenge in mind?');
    await expectFree(page);
  });

  test('menu ouvert, Retour ou Suivant vers la même page : il se referme', async ({page}) => {
    const menu = page.getByRole('dialog', {name: 'Menu'});
    const openMenu = async () => {
      await page.getByRole('banner').getByRole('button', {name: 'Menu'}).click();
      await expect(menu).toBeVisible();
    };
    await page.goto('/en');
    await hydrated(page);
    await page.getByRole('link', {name: 'Explore my work'}).click();
    await expect(page).toHaveURL(/\/en#work$/);
    await openPreview(page);
    await closeButton(page).click();
    await expectFree(page);

    // Suivant rouvre l'aperçu : le menu lui laisse la place.
    await openMenu();
    await page.goForward();
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
    await expect(menu).toHaveCount(0);
    await expect(panel(page)).toBeVisible();
    await expect(closeButton(page)).toBeFocused();
    await page.goBack();
    await expectFree(page);

    // Retour : la même page, là où elle était avant l'ancre.
    await openMenu();
    await page.goBack();
    await expectFree(page);
    await expect.poll(() => scrollTop(page)).toBe(0);
    await page.mouse.move(720, 450);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
  });

  test('ouvert après une ancre, il rend la page là où elle en était', async ({page}) => {
    await page.goto('/en');
    await hydrated(page);
    await page.getByRole('link', {name: 'Explore my work'}).click();
    await expect(page).toHaveURL(/\/en#work$/);
    await page.evaluate(() => scrollBy({top: 137, behavior: 'instant'}));
    const place = await scrollTop(page);
    for (const close of [() => closeButton(page).click(), () => page.goBack()]) {
      await openPreview(page);
      await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
      await close();
      await expectFree(page);
      await expect(page).toHaveURL(/\/en$/);
      expect(await scrollTop(page)).toBe(place);
    }
  });
});

test.describe('aperçu : mouvement réduit', () => {
  test.use({contextOptions: {reducedMotion: 'reduce'}});

  for (const width of [1440, 375]) {
    test(`${width} px : un fondu de 160 ms, rien d’autre`, async ({page}) => {
      await page.setViewportSize({width, height: 812});
      await openIndex(page);
      const frames = await film(page, [
        [0, 'row'],
        [300, 'escape'],
      ]);
      expect(new Set(frames.map(({x, y}) => `${x} ${y}`))).toEqual(new Set(['0 0']));
      expect(Math.min(...frames.map(({opacity}) => opacity))).toBeLessThan(0.5);
      expect(Math.max(...frames.map(({opacity}) => opacity))).toBe(1);
      await expectFree(page);

      await row(page).click();
      await expect(anyPanel(page)).toHaveCSS('transition-duration', '0.16s');
      await expect(anyPanel(page)).toHaveCSS('transition-property', /opacity/);
      await expect(veil(page)).toHaveCSS('transition-duration', '0.16s');
    });
  }
});

test.describe('aperçu : tout tient à l’écran', () => {
  for (const locale of ['en', 'fr'] as const) {
    for (const [width, height] of [
      [320, 568],
      [375, 812],
      [667, 375],
      [820, 1180],
      [1440, 900],
      [1920, 1080],
    ] as const) {
      for (const size of ['100%', '200%']) {
        test(`${width} x ${height}, à ${size} (${locale})`, async ({page}) => {
          await page.setViewportSize({width, height});
          for (const slug of ['issuesync', 'djaiflow', 'smartloan']) {
            const label = `${size}, ${slug}`;
            await page.goto(`/${locale}?preview=${slug}`);
            await html(page).evaluate((el, value) => (el.style.fontSize = value), size);
            await expect(anyPanel(page)).toBeVisible();
            const frame = (await anyPanel(page).boundingBox())!;

            const inside = async (item: Locator, name: string) => {
              const box = (await item.boundingBox())!;
              expect(box.x, name).toBeGreaterThanOrEqual(frame.x - 0.5);
              expect(box.x + box.width, name).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
              expect(box.y, name).toBeGreaterThanOrEqual(frame.y - 0.5);
              expect(box.y + box.height, name).toBeLessThanOrEqual(frame.y + frame.height + 0.5);
            };
            /** Sous le doigt au centre de l'élément, c'est bien lui. */
            const reachable = (item: Locator) =>
              item.evaluate((el) => {
                const {x, y, width, height} = el.getBoundingClientRect();
                return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
              });

            expect(
              await content(page).evaluate((el) => el.scrollWidth - el.clientWidth),
              label,
            ).toBe(0);
            // L'image va d'un bord à l'autre et laisse la place au nom.
            const image = (await content(page).locator('img').boundingBox())!;
            expect(image.width, label).toBeCloseTo(frame.width, 0);
            expect(image.height, label).toBeLessThanOrEqual(frame.height / 2 + 1);
            // Aucun mot coupé : chaque texte tient dans la largeur du panneau.
            const cut = await content(page).evaluate((el) => {
              const {left, right} = el.getBoundingClientRect();
              const range = document.createRange();
              const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
              const out: string[] = [];
              while (walker.nextNode()) {
                range.selectNodeContents(walker.currentNode);
                for (const box of range.getClientRects()) {
                  if (box.left < left + 8 || box.right > right - 8) {
                    out.push(walker.currentNode.textContent!);
                  }
                }
              }
              return out;
            });
            expect(cut, label).toEqual([]);

            // Fermer reste sous la main, en haut comme en bas du contenu.
            for (const end of [0, 1e5]) {
              await content(page).evaluate((el, top) => el.scrollTo(0, top), end);
              await inside(closeButton(page), `${label}, Fermer`);
              expect(await reachable(closeButton(page)), `${label}, Fermer`).toBe(true);
              expect((await closeButton(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
            }
            for (const link of await anyPanel(page).getByRole('link').all()) {
              const name = `${label}, ${await link.textContent()}`;
              await link.scrollIntoViewIfNeeded();
              await inside(link, name);
              expect(await reachable(link), name).toBe(true);
              expect((await link.boundingBox())!.height, name).toBeGreaterThanOrEqual(44);
            }
            // Les actions, collées en bas, laissent lire le reste.
            const last = anyPanel(page).locator('dl > div').last();
            await last.evaluate((el) => el.scrollIntoView({block: 'center', behavior: 'instant'}));
            expect(await reachable(last.locator('dd')), label).toBe(true);
          }
        });
      }
    }
  }
});

test.describe('aperçu, version publique @public', () => {
  test('un brouillon dans ?preview= : page normale', async ({page, request}) => {
    const messages = watchConsole(page);
    for (const locale of ['en', 'fr']) {
      await page.goto(`/${locale}?preview=univ-check`);
      await hydrated(page);
      await page.waitForTimeout(300);
      await expectFree(page);
      await expect(page.locator('#work li a')).toHaveCount(4);

      await page.goto(`/${locale}?preview=issuesync`);
      await expect(panel(page)).toBeVisible();
      await closeButton(page).click();
      await expectFree(page);

      // Rien d'un brouillon dans les données jointes à la page : ni identifiant, ni texte, ni lien.
      const sent = (await (await request.get(`/${locale}`)).text()).toLowerCase();
      expect(sent).toContain('previews');
      for (const trace of [
        ...draftProjects().flatMap(({slug, name}) => [slug, name.toLowerCase()]),
        ...['togopride', 'attendance-management', 'draft'],
      ]) {
        expect(sent, `${locale}, ${trace}`).not.toContain(trace);
      }
    }
    expect(messages).toEqual([]);
  });
});
