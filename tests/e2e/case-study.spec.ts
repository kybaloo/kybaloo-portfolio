import AxeBuilder from '@axe-core/playwright';
import {expect, test, type Locator, type Page} from '@playwright/test';
import {passages, watchPassages} from './passages';
import {
  anyPanel,
  content,
  expectFree,
  hydrated,
  openPreview,
  panel,
  scrollTop,
  settled,
} from './preview';
import {html, watchConsole} from './scene';

/** Les treize parties du brief, dans leur ordre. */
const PARTS = [
  'introduction',
  'context',
  'problem',
  'objectives',
  'role',
  'solution',
  'architecture',
  'decisions',
  'implementation',
  'tradeoffs',
  'results',
  'lessons',
  'related',
];
const DRAFTS = ['expo-mit', 'univ-check', 'sapientia', 'codarena'];
/** Les projets sans étude rédigée : leur page est courte. */
const SHORT = [
  ...['synergy', 'facam-collaboration', 'smartloan', 'facam-conseil', 'carlos-attivi'],
  ...['djaiflow', 'raroc', 'hybrid-cloud', 'va-hire'],
  ...DRAFTS,
];
const LOCALES = ['en', 'fr'] as const;

const STUDY = '/en/work/issuesync';
const studyLink = (page: Page) =>
  anyPanel(page).getByRole('link', {name: /^(View full case study|Lire l’étude de cas)$/});
const cover = (page: Page) => page.locator('[data-part=introduction]');
const parts = (page: Page) =>
  page.locator('[data-part]').evaluateAll((all) => all.map((el) => el.getAttribute('data-part')!));
const diagrams = (page: Page) => page.locator('main').getByRole('img');
const next = (page: Page) => page.locator('[data-part="related"] a');
const code = (page: Page) => page.getByRole('region', {name: 'syncService.js'});
const revealOverflow = (page: Page) =>
  page.addStyleTag({content: 'html, body { overflow-x: visible !important; }'});

async function openStudy(page: Page, path = STUDY) {
  expect((await page.goto(path))?.status(), path).toBe(200);
  await hydrated(page);
}

/** Arrive par l'adresse d'un aperçu déjà ouvert. */
async function openShared(page: Page, path: string) {
  await page.goto(path);
  await expect(panel(page)).toBeVisible();
  await settled(page);
}

/** Va à l'élément d'un coup, comme un lecteur pressé. */
const reach = (target: Locator) =>
  target.evaluate((el) => el.scrollIntoView({block: 'center', behavior: 'instant'}));

test.describe('étude de cas : le modèle', () => {
  test.use({viewport: {width: 1440, height: 900}});

  for (const locale of LOCALES) {
    test(`les parties suivent l’ordre du brief (${locale})`, async ({page}) => {
      for (const slug of ['issuesync', ...SHORT]) {
        await openStudy(page, `/${locale}/work/${slug}`);
        const shown = await parts(page);
        expect(shown[0], slug).toBe('introduction');
        expect(shown, slug).toEqual(PARTS.filter((part) => shown.includes(part)));
      }
    });

    test(`aucune partie vide (${locale})`, async ({page}) => {
      for (const slug of ['issuesync', ...SHORT]) {
        await openStudy(page, `/${locale}/work/${slug}`);
        const found = await page.locator('[data-part]').evaluateAll((all) =>
          all.map((el) => {
            const title = el.querySelector('h1, h2')?.textContent?.trim() ?? '';
            return {title, rest: el.textContent!.replace(title, '').trim().length};
          }),
        );
        for (const {title, rest} of found) {
          expect(title, slug).not.toBe('');
          expect(rest, `${slug}, ${title}`).toBeGreaterThan(5);
        }
      }
      await openStudy(page, `/${locale}/work/issuesync`);
      const shown = await parts(page);
      expect(PARTS.filter((part) => !shown.includes(part))).toEqual([
        'role', // dans la fiche de faits de la couverture
        'results',
        'lessons',
      ]);
    });

    test(`les titres se suivent sans saut (${locale})`, async ({page}) => {
      for (const slug of ['issuesync', 'univ-check', 'va-hire']) {
        await openStudy(page, `/${locale}/work/${slug}`);
        const levels = await page
          .locator('main :is(h1, h2, h3, h4, h5, h6)')
          .evaluateAll((all) => all.map((el) => Number(el.tagName[1])));
        expect(levels[0], slug).toBe(1);
        expect(levels.filter((level) => level === 1)).toHaveLength(1);
        levels.forEach((level, i) => {
          expect(level - (levels[i - 1] ?? 0), `${slug}, titre ${i}`).toBeLessThanOrEqual(1);
        });
      }
    });
  }

  for (const [locale, lead, facts, links] of [
    [
      'en',
      'A command line tool and Node.js library that lists GitHub issues and copies them from one repository to another.',
      [
        ['Role', 'Author, only contributor'],
        ['Released', 'June 2025, version 1.0.0'],
        ['Licence', 'MIT, open source'],
        ['Built with', 'Node.js, Octokit, yargs'],
      ],
      ['View on npm', 'Source on GitHub'],
    ],
    [
      'fr',
      'Un outil en ligne de commande et une bibliothèque Node.js qui listent les issues GitHub et les copient d’un dépôt à un autre.',
      [
        ['Rôle', 'Auteur, seul contributeur'],
        ['Publié', 'Juin 2025, version 1.0.0'],
        ['Licence', 'MIT, open source'],
        ['Construit avec', 'Node.js, Octokit, yargs'],
      ],
      ['Voir sur npm', 'Code sur GitHub'],
    ],
  ] as const) {
    test(`couverture : nom, phrase, liens et fiche de faits (${locale})`, async ({page}) => {
      await openStudy(page, `/${locale}/work/issuesync`);
      await expect(page).toHaveTitle(/^IssueSync — Florentin Tchangai, /);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', lead);
      await expect(cover(page).getByRole('heading', {level: 1})).toHaveText('IssueSync');
      await expect(cover(page).getByText(lead)).toBeVisible();
      expect(
        await cover(page)
          .locator('dl > div')
          .evaluateAll((rows) =>
            rows.map((el) => [
              el.querySelector('dt')!.textContent,
              el.querySelector('dd')!.textContent,
            ]),
          ),
      ).toEqual(facts);
      const out = cover(page).getByRole('link');
      await expect(out).toHaveText([...links]);
      expect(
        await out.evaluateAll((all) =>
          all.map((el) => ['href', 'target', 'rel'].map((name) => el.getAttribute(name))),
        ),
      ).toEqual([
        ['https://www.npmjs.com/package/issuesync', '_blank', 'noopener'],
        ['https://github.com/kybaloo/issuesync', '_blank', 'noopener'],
      ]);

      // Tout tient dans le premier écran, le ruban derrière et devant le nom.
      const box = (await cover(page).boundingBox())!;
      expect([box.x, box.y]).toEqual([0, 0]);
      expect(box.height).toBeCloseTo(900, 0);
      const layers = await cover(page)
        .locator('img')
        .evaluateAll((all) => all.map((el) => el.getAttribute('src')));
      expect(layers).toEqual([
        '/fil/issuesync-foret-arriere.svg',
        '/fil/issuesync-foret-avant.svg',
      ]);
      // Le ruban descend jusqu'au nom, qu'il traverse.
      const name = (await page.locator('h1').boundingBox())!;
      for (const layer of await cover(page).locator('img').all()) {
        const {y, height} = (await layer.boundingBox())!;
        expect(y + height).toBeGreaterThan(name.y + name.height);
      }
    });
  }

  test('projet sans étude : page courte valable', async ({page}) => {
    const messages = watchConsole(page);
    for (const [locale, title, role, facts] of [
      [
        'en',
        'My role',
        'Frontend developer',
        [
          ['Category', 'Platforms'],
          ['Built with', 'Next.js, React, Tailwind CSS'],
        ],
      ],
      [
        'fr',
        'Mon rôle',
        'Développeur frontend',
        [
          ['Catégorie', 'Plateformes'],
          ['Construit avec', 'Next.js, React, Tailwind CSS'],
        ],
      ],
    ] as const) {
      await openStudy(page, `/${locale}/work/univ-check`);
      await expect(page.locator('h1')).toHaveText('Univ-Check');
      expect(await parts(page)).toEqual(['introduction', 'role', 'related']);
      const part = page.locator('[data-part="role"]');
      await expect(part.getByRole('heading', {level: 2})).toHaveText(title);
      await expect(part.getByText(role)).toBeVisible();
      expect(
        await cover(page)
          .locator('dl > div')
          .evaluateAll((rows) =>
            rows.map((el) => [
              el.querySelector('dt')!.textContent,
              el.querySelector('dd')!.textContent,
            ]),
          ),
      ).toEqual(facts);
      await expect(next(page)).toHaveAttribute('href', `/${locale}/work/sapientia`);
    }
    // Sa capture, quand il en a une, est montrée en couleurs réelles.
    await openStudy(page, '/en/work/facam-conseil');
    expect(await parts(page)).toEqual(['introduction', 'context', 'role', 'related']);
    const shot = page.locator('main').getByRole('img', {name: /^Home page of FACAM Conseil/});
    await reach(shot);
    await expect
      .poll(() => shot.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
      .toBeGreaterThan(0);
    await expect(shot).toHaveCSS('filter', 'none');
    await expect(shot).toHaveCSS('mix-blend-mode', 'normal');
    expect(messages).toEqual([]);
  });

  test('une illustration se présente comme telle, une capture non', async ({page}) => {
    for (const [locale, note] of [
      ['en', 'Illustration, with fictional data.'],
      ['fr', 'Illustration, avec des données fictives.'],
    ] as const) {
      for (const [slug, drawn] of [
        ['synergy', 1],
        ['smartloan', 1],
        ['raroc', 1],
        ['hybrid-cloud', 1],
        ['djaiflow', 0],
        ['facam-collaboration', 0],
        ['carlos-attivi', 0],
        ['facam-conseil', 0],
      ] as const) {
        await openStudy(page, `/${locale}/work/${slug}`);
        await expect(page.locator('main').getByText(note), slug).toHaveCount(drawn);
        await page.goto(`/${locale}/work?preview=${slug}`);
        await expect(anyPanel(page)).toBeVisible();
        await expect(anyPanel(page).getByText(note), slug).toHaveCount(drawn);
      }
    }
  });

  test('le projet suivant mène d’étude en étude, en boucle', async ({page}) => {
    const messages = watchConsole(page);
    await openStudy(page);
    const seen: string[] = [];
    for (let i = 0; i < SHORT.length + 1; i++) {
      seen.push((await page.locator('h1').textContent())!);
      await reach(next(page));
      const name = await next(page).getByRole('heading', {level: 2}).textContent();
      await next(page).click();
      await expect(page.locator('h1')).toHaveText(name!);
      await expect.poll(() => scrollTop(page)).toBe(0);
    }
    expect(new Set(seen).size).toBe(SHORT.length + 1);
    await expect(page).toHaveURL(new RegExp(`${STUDY}$`));
    expect(messages).toEqual([]);
  });

  test('le ruban du projet suivant, et son nom', async ({page}) => {
    await openStudy(page, '/fr/work/issuesync');
    await expect(next(page)).toHaveAttribute('href', '/fr/work/expo-mit');
    await expect(next(page).getByText('Projet suivant')).toBeVisible();
    await expect(next(page)).toContainText('Site de l’exposition Made in Togo');
    const ribbon = next(page).locator('img');
    await expect(ribbon).toHaveAttribute('src', '/fil/expo-mit-suite-foret.svg');
    await expect(ribbon).toHaveAttribute('alt', '');
    await reach(next(page));
    await expect
      .poll(() => ribbon.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
      .toBeGreaterThan(0);
  });
});

test.describe('IssueSync : ce que dit l’étude', () => {
  test.use({viewport: {width: 1440, height: 900}});

  // Recopié de lib/services/syncService.js, paquet issuesync 1.0.0 : lignes 104 à 108, puis
  // 121 à 125, sans leur retrait commun.
  const PASSAGES = [
    [
      '// Skip if issue already exists in target (by title)',
      'if (targetIssuesTitles.includes(issue.title)) {',
      '  skippedIssues.push(issue);',
      '  continue;',
      '}',
    ].join('\n'),
    [
      'body: `${',
      '  issue.body || ""',
      '}\\n\\n---\\n*Synchronized from ${sourceOwner}/${sourceRepo}#${',
      '  issue.number',
      '}*`,',
    ].join('\n'),
  ];

  test('l’extrait est le vrai code, signe pour signe', async ({page}) => {
    for (const locale of LOCALES) {
      await openStudy(page, `/${locale}/work/issuesync`);
      expect(await page.locator('main pre').allTextContents()).toEqual(PASSAGES);
      await expect(page.locator('[data-part="implementation"]').getByRole('link')).toHaveAttribute(
        'href',
        'https://github.com/kybaloo/issuesync/blob/master/lib/services/syncService.js',
      );
    }
  });

  test('la commande montrée fonctionne : sans les commentaires, que 1.0.0 ne copie pas', async ({
    page,
  }) => {
    for (const [locale, limit] of [
      ['en', /^Comments ?Version\s1\.0\.0 does not copy them/],
      ['fr', /^Les commentaires ?La version\s1\.0\.0 ne les copie pas/],
    ] as const) {
      await openStudy(page, `/${locale}/work/issuesync`);
      const command = await page.locator('[data-part="solution"] code').allTextContents();
      expect(command).toEqual([
        'issuesync sync',
        '--source-owner internal --source-repo app',
        '--target-owner client --target-repo app',
        '--labels client-visible',
        '--no-sync-comments',
      ]);
      const limits = page.locator('[data-part="tradeoffs"] dl > div');
      await expect(limits.filter({hasText: limit})).toHaveCount(1);
      await expect(limits.filter({hasText: limit})).toContainText('--no-sync-comments');
    }
  });

  test('partout où la recherche de doublons est décrite, sa limite est dite', async ({page}) => {
    for (const [locale, hundred] of [
      ['en', /(hundred|100) most recent/],
      ['fr', /(cent|100)( issues les)? plus récentes/],
    ] as const) {
      await openStudy(page, `/${locale}/work/issuesync`);
      const journey = diagrams(page).last();
      await expect(journey).toHaveAccessibleName(hundred);
      await expect(journey.locator('text').filter({hasText: hundred})).toHaveCount(1);
      await expect(page.locator('[data-part="architecture"] figcaption').last()).toHaveText(
        hundred,
      );
      const [title] = await page.locator('[data-part="decisions"] li').all();
      await expect(title!).toHaveText(hundred);
      await expect(page.locator('[data-part="implementation"]')).toHaveText(hundred);
      await expect(page.locator('[data-part="tradeoffs"]')).toHaveText(hundred);
      // GitHub rend les plus récentes : « les premières » désignerait les plus anciennes.
      await expect(page.locator('main')).not.toHaveText(/first (hundred|100)|(cent|100) premi/);
    }
  });

  test('les pull requests comptées et copiées, et le jeton à fournir, sont dits', async ({
    page,
  }) => {
    for (const [locale, copied, token] of [
      ['en', /Pull requests.+are copied as issues/, /needs a GitHub token.+GITHUB_TOKEN/],
      ['fr', /Les pull requests.+sont copiées comme des issues/, /jeton GitHub.+GITHUB_TOKEN/],
    ] as const) {
      await openStudy(page, `/${locale}/work/issuesync`);
      await expect(page.locator('[data-part="tradeoffs"]')).toHaveText(copied);
      const install = page.locator('main section').filter({hasText: 'npm install -g'});
      await expect(install).toHaveText(token);
    }
  });
});

test.describe('schémas', () => {
  for (const locale of LOCALES) {
    test(`schéma horizontal dès 1200, vertical en dessous (${locale})`, async ({page}) => {
      await page.setViewportSize({width: 1200, height: 800});
      await openStudy(page, `/${locale}/work/issuesync`);
      for (const [width, way] of [
        [1200, 'wide'],
        [1199, 'tall'],
        [820, 'tall'],
        [320, 'tall'],
        [1920, 'wide'],
      ] as const) {
        await page.setViewportSize({width, height: 800});
        await expect(diagrams(page), `${width} px`).toHaveCount(2);
        for (const diagram of await diagrams(page).all()) {
          const {width: w, height: h} = (await diagram.boundingBox())!;
          if (way === 'wide') expect(w, `${width} px`).toBeGreaterThan(h * 2);
          else expect(h, `${width} px`).toBeGreaterThan(w);
        }
      }
    });

    test(`chaque schéma a sa description (${locale})`, async ({page}) => {
      for (const width of [1440, 375]) {
        await page.setViewportSize({width, height: 900});
        await openStudy(page, `/${locale}/work/issuesync`);
        await expect(diagrams(page)).toHaveCount(2);
        for (const diagram of await diagrams(page).all()) {
          await expect(diagram).toHaveAttribute('role', 'img');
          await expect(diagram).toHaveAccessibleName(/^.{41,}$/);
        }
      }
    });

    test(`les textes restent lisibles et dans leur boîte (${locale})`, async ({page}) => {
      await openStudy(page, `/${locale}/work/issuesync`);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [1200, 1440, 375, 820]) {
        await page.setViewportSize({width, height: 900});
        const found = await diagrams(page).evaluateAll((all) =>
          all.flatMap((svg) => {
            const scale =
              svg.getBoundingClientRect().width / (svg as SVGSVGElement).viewBox.baseVal.width;
            const frame = svg.getBoundingClientRect();
            const boxes = [...svg.querySelectorAll('rect')].map((el) => el.getBoundingClientRect());
            return [...svg.querySelectorAll('text')].map((el) => {
              const text = el.getBoundingClientRect();
              const middle = (text.top + text.bottom) / 2;
              const own = boxes.find(
                (box) =>
                  box.top < middle &&
                  middle < box.bottom &&
                  box.left < text.right &&
                  text.left < box.right,
              );
              const holder = own ?? frame;
              return {
                text: el.textContent,
                size: parseFloat(getComputedStyle(el).fontSize) * scale,
                inside: text.left >= holder.left - 0.5 && text.right <= holder.right + 0.5,
              };
            });
          }),
        );
        expect(found.length).toBeGreaterThan(10);
        for (const {text, size, inside} of found) {
          expect(size, `${width} px, ${text}`).toBeGreaterThanOrEqual(12.95);
          expect(inside, `${width} px, ${text}`).toBe(true);
        }
      }
    });
  }

  /** Part des liens visibles d'un schéma, de 0 (aucun tracé) à 1 (tous complets). */
  const drawn = (diagram: Locator) =>
    diagram.locator('path').evaluateAll((all) => {
      const shown = all.map((el) => {
        const {strokeDasharray, strokeDashoffset} = getComputedStyle(el);
        return strokeDasharray === 'none' ? 1 : 1 - parseFloat(strokeDashoffset);
      });
      return Math.min(...shown);
    });
  const trace = (diagram: Locator) =>
    diagram.locator('path').evaluateAll((all) =>
      all.map((el) => {
        const timing = el.getAnimations()[0]?.effect?.getComputedTiming();
        return timing && [Math.round(timing.delay!), timing.duration];
      }),
    );

  for (const [width, height] of [
    [1440, 900],
    [375, 812],
  ] as const) {
    test(`les liens se tracent dans l’ordre, une seule fois (${width} px)`, async ({page}) => {
      await page.setViewportSize({width, height});
      await openStudy(page);
      const diagram = diagrams(page).first();
      const links = await diagram.locator('path').count();
      // Le schéma attend, hors de l'écran : ses boîtes et ses noms sont déjà là, pas ses liens.
      await expect.poll(() => drawn(diagram)).toBe(0);
      await expect(diagram.locator('rect').first()).toHaveCSS('opacity', '1');

      await reach(diagram);
      await expect.poll(async () => (await trace(diagram)).every(Boolean)).toBe(true);
      const timings = (await trace(diagram)) as [number, number][];
      // Trois fils par lien partent ensemble, un lien toutes les 240 ms.
      expect(timings).toEqual(
        Array.from({length: links}, (_, i) => [120 + Math.floor(i / 3) * 240, 380]),
      );
      await expect.poll(() => drawn(diagram)).toBe(1);
      await expect.poll(async () => (await trace(diagram)).some(Boolean)).toBe(false);

      // Revenir, ou changer de sens, ne le retrace pas.
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(200);
      await reach(diagram);
      await page.setViewportSize({width: width > 1199 ? 900 : 1300, height});
      await page.waitForTimeout(200);
      expect(await drawn(diagrams(page).first())).toBe(1);
      expect((await trace(diagrams(page).first())).some(Boolean)).toBe(false);
    });
  }

  test('déjà à l’écran quand la page arrive, un schéma reste complet', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await openStudy(page);
    await reach(diagrams(page).first());
    const before = await scrollTop(page);
    await expect.poll(() => drawn(diagrams(page).first())).toBe(1);
    await page.reload();
    await hydrated(page);
    await expect.poll(() => scrollTop(page)).toBeCloseTo(before, -1);
    for (let i = 0; i < 5; i++) {
      expect(await drawn(diagrams(page).first())).toBe(1);
      await page.waitForTimeout(60);
    }
  });

  for (const [name, broken] of [
    ['l’observateur ne répond jamais', 'muet'],
    ['le navigateur n’a pas d’observateur', 'absent'],
  ] as const) {
    test(`${name} : les liens sont visibles`, async ({page}) => {
      await page.addInitScript((broken) => {
        if (broken === 'absent') Reflect.deleteProperty(window, 'IntersectionObserver');
        else IntersectionObserver.prototype.observe = () => {};
      }, broken);
      await page.setViewportSize({width: 1440, height: 900});
      await openStudy(page);
      for (const diagram of await diagrams(page).all()) {
        await reach(diagram);
        await page.waitForTimeout(150);
        expect(await drawn(diagram)).toBe(1);
      }
    });
  }

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    test('complets tout de suite', async ({page}) => {
      await page.setViewportSize({width: 1440, height: 900});
      await openStudy(page);
      for (const diagram of await diagrams(page).all()) {
        expect(await drawn(diagram)).toBe(1);
        await reach(diagram);
        await page.waitForTimeout(100);
        expect(await drawn(diagram)).toBe(1);
        expect((await trace(diagram)).some(Boolean)).toBe(false);
      }
    });
  });
});

test.describe('de l’aperçu à l’étude', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('l’aperçu devient la couverture', async ({page}) => {
    const messages = watchConsole(page);
    await watchPassages(page);
    await page.goto('/en');
    await hydrated(page);
    await reach(page.locator('#work a[href$="/work/issuesync"]'));
    await openPreview(page);
    await studyLink(page).click();
    await expect(page.locator('h1')).toHaveText('IssueSync');
    await expect.poll(async () => (await passages(page)).length).toBe(1);

    const [{moves, named, barLayer, coverLayers}] = (await passages(page)) as [
      Awaited<ReturnType<typeof passages>>[0],
    ];
    const groups = Object.keys(moves);
    expect(groups.filter((g) => g.includes('group(couverture'))).toEqual([
      '::view-transition-group(couverture)',
    ]);
    const growth = moves['::view-transition-group(couverture)']!;
    expect(growth.delay).toBe(0);
    expect(growth.end).toBe(620);
    expect(growth.properties).toEqual(expect.arrayContaining(['transform', 'width']));
    // Un seul morceau, pas un par élément ; le nom grandit avec lui, le fil de devant arrive ensuite.
    expect(named.filter((name) => name.startsWith('couverture'))).toHaveLength(1);
    expect(moves['::view-transition-group(nom)']!.end).toBe(620);
    const front = moves['::view-transition-new(dessus)']!;
    expect([front.delay, Math.round(front.end), front.properties]).toEqual([560, 960, ['opacity']]);
    // La page ne se fond pas en plus, et la barre reste au-dessus de la couverture.
    expect(groups.filter((g) => /\((page|bar)\)/.test(g))).toEqual([]);
    expect(Number(barLayer)).toBe(5);
    expect(coverLayers).toEqual(['2', '3', '4']);

    await expect(page).toHaveURL(new RegExp(`${STUDY}$`));
    expect(await scrollTop(page)).toBe(0);
    await expectFree(page);
    expect(messages).toEqual([]);
  });

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    test('fondu de 160 ms, rien ne grandit', async ({page}) => {
      await watchPassages(page);
      await openShared(page, '/en?preview=issuesync');
      await studyLink(page).click();
      await expect(page.locator('h1')).toHaveText('IssueSync');
      await expect.poll(async () => (await passages(page)).length).toBe(1);
      const [passage] = await passages(page);
      expect(passage!.end).toBe(160);
      const properties = Object.values(passage!.moves).flatMap((move) => move.properties);
      expect(new Set(properties)).toEqual(new Set(['opacity']));
    });
  });

  for (const [from, slug] of [
    ['/en', 'issuesync'],
    ['/fr/work', 'issuesync'],
  ] as const) {
    test(`Retour rouvre l’aperçu à son adresse (${from})`, async ({page}) => {
      const messages = watchConsole(page);
      await watchPassages(page);
      await page.goto(from);
      await hydrated(page);
      const row = page.locator(`main a[href$="/work/${slug}"]`);
      await reach(row);
      const place = await scrollTop(page);
      expect(place).toBeGreaterThan(0);
      await row.click();
      await expect(panel(page)).toBeVisible();
      await studyLink(page).click();
      await expect(page.locator('h1')).toHaveText('IssueSync');
      await expect(anyPanel(page)).toHaveCount(0);
      await expect.poll(async () => (await passages(page)).length).toBe(1);

      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${from}\\?preview=issuesync$`));
      await expect(panel(page)).toBeVisible();
      await expect(studyLink(page)).toBeVisible();
      await expect(html(page)).toHaveCSS('overflow-y', 'hidden');
      // Le bouton du navigateur change la page d'un coup.
      expect((await passages(page)).length).toBe(1);
      await expect.poll(() => scrollTop(page)).toBeCloseTo(place, -1);

      // Le Retour suivant referme l'aperçu, sur la page qu'il couvrait.
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${from}$`));
      await expectFree(page);
      await expect(row).toBeInViewport();

      // Suivant deux fois : l'aperçu, puis l'étude.
      await page.goForward();
      await expect(panel(page)).toBeVisible();
      await page.goForward();
      await expect(page).toHaveURL(/\/work\/issuesync$/);
      await expect(cover(page)).toBeVisible();
      await expectFree(page);
      expect(messages).toEqual([]);
    });
  }

  for (const pause of [0, 40, 120, 250, 420, 800]) {
    test(`double clic sur « View full case study », ${pause} ms d’écart`, async ({
      page,
      context,
    }) => {
      const opened: string[] = [];
      context.on('page', (tab) => opened.push(tab.url()));
      await openShared(page, '/en?preview=issuesync');
      // Le pire cas : un lien de la couverture arrive juste sous la souris.
      await page.addStyleTag({
        content:
          '[data-part=introduction] a[href*="npmjs"] { position: fixed !important; inset: 0; z-index: 99; }',
      });
      const before = await page.evaluate(() => history.length);
      const {x, y, width, height} = (await studyLink(page).boundingBox())!;
      const at = [x + width / 2, y + height / 2] as const;
      await page.mouse.click(...at, {clickCount: 1});
      await page.waitForTimeout(pause);
      await page.mouse.move(...at);
      await page.mouse.down({clickCount: 2});
      await page.mouse.up({clickCount: 2});
      await expect(page).toHaveURL(new RegExp(`${STUDY}$`));
      await expect(cover(page)).toBeVisible();
      await page.waitForTimeout(900);
      await expect(page).toHaveURL(new RegExp(`${STUDY}$`));
      expect(opened).toEqual([]);
      expect(await page.evaluate(() => history.length)).toBe(before + 1);
    });
  }

  test('« tous les projets » ramène à Work en 200 ms', async ({page}) => {
    await watchPassages(page);
    await openStudy(page);
    const all = page.locator('main').getByRole('link', {name: 'See all projects'});
    await reach(all);
    await all.click();
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(page.locator('h1')).toHaveText('Work');
    await expect.poll(async () => (await passages(page)).length).toBe(1);
    const [passage] = await passages(page);
    expect(passage!.end).toBe(200);
    expect(passage!.named.sort()).toEqual(['bar', 'now', 'page']);
    const page_ = Object.entries(passage!.moves).filter(([key]) => /\(page\)/.test(key));
    expect(page_.flatMap(([, {properties}]) => [...new Set(properties)])).toEqual(
      page_.map(() => 'opacity'),
    );
    await expect.poll(() => scrollTop(page)).toBe(0);
  });
});

test.describe('la barre sur la couverture', () => {
  test.use({viewport: {width: 1440, height: 900}});

  /** Contraste de chaque texte de la barre avec ce qu'il a dessous. */
  const contrasts = (page: Page) =>
    page.getByRole('banner').evaluate((bar) => {
      const rgb = (color: string) => {
        const context = document.createElement('canvas').getContext('2d')!;
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      };
      const forest = rgb(
        getComputedStyle(document.querySelector('[data-part=introduction]')!).backgroundColor,
      );
      const luminance = (color: number[]) =>
        color
          .slice(0, 3)
          .map((v) => v / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
          .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
      return [...bar.querySelectorAll<HTMLElement>('nav a, [role="group"] a, span.tabular-nums')]
        .filter((el) => el.checkVisibility({visibilityProperty: true}))
        .map((el) => {
          const [r, g, b, a] = rgb(getComputedStyle(el).color) as [number, number, number, number];
          // La couleur lue a son opacité à part : elle est posée ici sur la forêt.
          const seen = [r, g, b].map((v, i) => (v * a + forest[i]! * (255 - a)) / 255);
          const [one, two] = [luminance(seen), luminance(forest)].sort((x, y) => y - x);
          return {text: el.textContent, ratio: (one! + 0.05) / (two! + 0.05)};
        });
    });

  test('ses textes s’y lisent', async ({page}) => {
    await openStudy(page);
    const found = await contrasts(page);
    expect(found.length).toBeGreaterThanOrEqual(8);
    for (const {text, ratio} of found) expect(ratio, text!).toBeGreaterThan(5);
  });

  // Sans script, la couleur vient de la seule feuille de style : aucun éclair possible.
  for (const javaScriptEnabled of [true, false]) {
    test.describe(javaScriptEnabled ? 'avec JavaScript' : 'sans JavaScript', () => {
      test.use({javaScriptEnabled});

      test('liens clairs et fil courant ivoire, ici seulement', async ({page}) => {
        const about = page.getByRole('banner').getByRole('link', {name: 'About'});
        const thread = page.getByRole('banner').locator('[data-passage="now"]:visible');
        await page.goto(STUDY);
        await expect(about).toHaveCSS('color', 'rgba(233, 232, 224, 0.86)');
        await expect(thread).toHaveCSS('background-color', 'rgb(233, 232, 224)');
        await page.goto('/en/work');
        await expect(about).toHaveCSS('color', 'rgb(162, 173, 165)');
        await expect(thread).toHaveCSS('background-color', 'rgb(108, 195, 162)');
      });
    });
  }

  test('pendant le passage : claire avant que la forêt ne soit entière', async ({page}) => {
    await page.addInitScript(() => {
      const colors: string[][] = [];
      Object.assign(window, {colors});
      const start = Document.prototype.startViewTransition;
      Document.prototype.startViewTransition = function (...args) {
        const transition = start.apply(this, args);
        void transition.ready.then(() => {
          const seen: string[] = [];
          colors.push(seen);
          const link = document.querySelector('header nav a[href$="/about"]')!;
          // La couverture arrive en 280 ms : la couleur des liens, elle, change en 180.
          const [change] = link.getAnimations();
          seen.push(`${change?.effect?.getComputedTiming().endTime}`);
          void Promise.resolve(change?.finished).then(() =>
            seen.push(getComputedStyle(link).color),
          );
        });
        return transition;
      };
    });
    const colors = () => page.evaluate(() => (window as unknown as {colors: string[][]}).colors);
    await openShared(page, '/en?preview=issuesync');
    await studyLink(page).click();
    await expect.poll(colors).toEqual([['180', 'rgba(233, 232, 224, 0.86)']]);
    await page.getByRole('banner').getByRole('link', {name: 'Work'}).click();
    await expect.poll(colors).toEqual([
      ['180', 'rgba(233, 232, 224, 0.86)'],
      ['180', 'rgb(162, 173, 165)'],
    ]);
  });

  test('passée la couverture, la barre est celle des autres pages', async ({page}) => {
    const look = async () =>
      page.getByRole('banner').evaluate((bar) =>
        [...bar.querySelectorAll<HTMLElement>('a, button')]
          .filter((el) => el.checkVisibility({visibilityProperty: true, opacityProperty: true}))
          .map((el) => {
            const {color, backgroundColor} = getComputedStyle(el);
            return [el.textContent, color, backgroundColor];
          }),
      );
    const looks = [];
    for (const path of ['/en/work', STUDY]) {
      await openStudy(page, path);
      await page.evaluate(() => scrollTo(0, innerHeight + 200));
      await expect(page.getByRole('banner').getByRole('link')).toHaveCount(1);
      await page.waitForTimeout(300);
      looks.push(await look());
    }
    expect(looks[1]).toEqual(looks[0]);
  });

  for (const locale of LOCALES) {
    test(`la section courante est annoncée dans la barre, le menu et le pied (${locale})`, async ({
      page,
    }) => {
      const name = {en: 'Work', fr: 'Projets'}[locale];
      const current = (root: Locator) =>
        root
          .locator(`a[href^="/${locale}"][aria-current]:not([lang])`)
          .evaluateAll((all) => all.map((el) => [el.textContent, el.getAttribute('aria-current')]));
      await openStudy(page, `/${locale}/work/issuesync`);
      expect(await current(page.getByRole('banner'))).toEqual([[name, 'true']]);
      expect(await current(page.getByRole('contentinfo'))).toEqual([[name, 'true']]);
      await page.getByRole('button', {name: 'Menu'}).click();
      const menu = page.getByRole('dialog', {name: 'Menu'});
      expect(await current(menu)).toEqual([[name, 'true']]);

      // Elle reste un lien utile : elle mène à la liste, et le menu se lève.
      await menu.getByRole('link', {name}).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/work$`));
      await expect(menu).toBeHidden();
      expect(await current(page.getByRole('banner'))).toEqual([[name, 'page']]);
    });
  }

  test('changer de langue garde la même étude', async ({page}) => {
    await openStudy(page);
    await page.getByRole('banner').getByRole('link', {name: 'FR, Français'}).click();
    await expect(page).toHaveURL(/\/fr\/work\/issuesync$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(cover(page).getByText('Auteur, seul contributeur')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${STUDY}$`));
    await expect(cover(page).getByText('Author, only contributor')).toBeVisible();
  });
});

test.describe('arriver sur l’étude', () => {
  test('directement : complète, sans message en console', async ({page}) => {
    const messages = watchConsole(page);
    await openStudy(page);
    await reach(page.locator('footer'));
    await page.waitForTimeout(300);
    expect(await scrollTop(page)).toBeGreaterThan(1000);
    expect(messages).toEqual([]);
  });

  test('« aller au contenu » y mène, puis Tab suit la couverture', async ({page}) => {
    await openStudy(page);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', {name: 'Skip to content'});
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(cover(page).getByRole('link', {name: 'View on npm'})).toBeFocused();
  });

  test('le code se fait défiler au clavier, la page ne déborde pas', async ({page}) => {
    await page.setViewportSize({width: 320, height: 700});
    await openStudy(page);
    await code(page).focus();
    await expect(code(page)).toBeFocused();
    const room = () =>
      code(page).evaluate((el) => [el.scrollLeft, el.scrollWidth - el.clientWidth]);
    expect((await room())[1]).toBeGreaterThan(50);
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await room())[0]).toBeGreaterThan(0);
    expect(await page.evaluate(() => scrollX)).toBe(0);
  });

  for (const locale of LOCALES) {
    for (const size of [100, 200]) {
      test(`de 320 à 1920 px, texte à ${size} % (${locale})`, async ({page}) => {
        for (const slug of ['issuesync', 'hybrid-cloud']) {
          await openStudy(page, `/${locale}/work/${slug}`);
          await html(page).evaluate((el, value) => (el.style.fontSize = value), `${size}%`);
          await revealOverflow(page);
          await page.evaluate(() => document.fonts.ready);
          for (const width of [320, 375, 768, 819, 820, 1024, 1199, 1200, 1440, 1920]) {
            await page.setViewportSize({width, height: 900});
            const label = `${slug}, ${width} px`;
            const found = await page.evaluate(() => {
              const cut: string[] = [];
              const range = document.createRange();
              const main = document.querySelector('main')!;
              const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
              while (walker.nextNode()) {
                const parent = walker.currentNode.parentElement!;
                // Le code défile dans son cadre ; les schémas ont leur propre contrôle.
                if (!parent.checkVisibility() || parent.closest('pre, svg, .sr-only')) continue;
                range.selectNodeContents(walker.currentNode);
                for (const box of range.getClientRects()) {
                  if (box.left < -1 || box.right > document.documentElement.clientWidth + 1) {
                    cut.push(walker.currentNode.textContent!);
                  }
                }
              }
              const small = [...document.querySelectorAll('main button, main a')]
                .filter((el) => el.checkVisibility() && el.getBoundingClientRect().height < 44)
                .map((el) => el.textContent);
              return {
                over: document.documentElement.scrollWidth - innerWidth,
                cut,
                small,
              };
            });
            expect.soft(found.over, label).toBeLessThanOrEqual(0);
            expect.soft(found.cut, label).toEqual([]);
            expect.soft(found.small, label).toEqual([]);
          }
        }
      });
    }
  }

  test('une option se lit d’un bloc, la ponctuation reste avec son mot', async ({page}) => {
    await openStudy(page, '/fr/work/issuesync');
    const option = page.locator('dd code');
    for (const width of [375, 1440]) {
      await page.setViewportSize({width, height: 900});
      const lines = await option.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getClientRects().length;
      });
      expect(lines, `${width} px`).toBe(1);
    }
    const text = await page.locator('main').evaluate((el) => el.textContent);
    expect(text.match(/[\p{L}\d] [:;?!](?= |$)|version 1\.0\.0/giu)).toBeNull();
  });

  test('le nom de chaque projet tient sur une ligne, dans la page', async ({page}) => {
    for (const slug of ['issuesync', ...SHORT]) {
      await openStudy(page, `/en/work/${slug}`);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 375, 819, 820, 1200, 1440, 1920]) {
        await page.setViewportSize({width, height: 900});
        for (const name of [page.locator('h1'), next(page).getByRole('heading')]) {
          const box = await name.evaluate((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const {left, right} = range.getBoundingClientRect();
            return {left, right, lines: range.getClientRects().length, inner: innerWidth};
          });
          const label = `${slug}, ${width} px, ${await name.textContent()}`;
          expect(box.lines, label).toBe(1);
          expect(box.left, label).toBeGreaterThanOrEqual(0);
          expect(box.right, label).toBeLessThanOrEqual(box.inner - 8);
        }
      }
    }
  });
});

test.describe('installer', () => {
  const install = (page: Page) => page.locator('main section').filter({hasText: 'npm install -g'});

  test('« Copy » copie la commande et le dit', async ({page, context}) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    for (const [path, button, done] of [
      [STUDY, 'Copy', 'Copied'],
      ['/fr/work/issuesync', 'Copier', 'Copié'],
    ] as const) {
      await openStudy(page, path);
      await install(page).getByRole('button', {name: button, exact: true}).click();
      await expect(install(page).getByRole('status')).toHaveText(done);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        'npm install -g issuesync',
      );
      await expect(install(page).getByRole('status')).toHaveText('', {timeout: 4000});
    }
  });

  test('presse-papiers refusé : la commande est sélectionnée', async ({page}) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {writeText: () => Promise.reject(new Error('refusé'))},
      });
    });
    await openStudy(page);
    await install(page).getByRole('button', {name: 'Copy'}).click();
    await expect(install(page).getByRole('status')).toHaveText('Selected, press Ctrl + C');
    expect(await page.evaluate(() => getSelection()!.toString())).toBe('npm install -g issuesync');
  });
});

test.describe('sans JavaScript', () => {
  test.use({javaScriptEnabled: false, viewport: {width: 1440, height: 900}});

  for (const locale of LOCALES) {
    test(`schémas, code et texte complets (${locale})`, async ({page}) => {
      await page.goto(`/${locale}/work/issuesync`);
      await expect(cover(page)).toBeVisible();
      await expect(diagrams(page)).toHaveCount(2);
      for (const path of await page.locator('main figure:visible path:visible').all()) {
        await expect(path).toHaveCSS('stroke-dasharray', 'none');
      }
      await expect(page.locator('main pre')).toHaveCount(2);
      for (const pre of await page.locator('main pre').all()) await expect(pre).toBeVisible();
      await expect(page.getByText('npm install -g issuesync')).toBeVisible();
      // Un bouton qui ne ferait rien n'est pas montré.
      await expect(page.locator('main').getByRole('button')).toHaveCount(0);
      await expect(next(page)).toHaveAttribute('href', `/${locale}/work/expo-mit`);
    });
  }
});

test.describe('étude de cas, version publique @public', () => {
  test.use({viewport: {width: 1440, height: 900}});

  test('un brouillon répond 404', async ({page, request}) => {
    for (const locale of LOCALES) {
      for (const slug of [...DRAFTS, 'inconnu', 'constructor']) {
        const response = await request.get(`/${locale}/work/${slug}`);
        expect(response.status(), `${locale}, ${slug}`).toBe(404);
        expect(await response.text(), slug).not.toContain('togopride');
      }
    }
    await page.goto('/en/work/univ-check');
    await expect(page.locator('h1')).toHaveText('Page not found');
  });

  test('le projet suivant fait le tour des seuls projets publiés', async ({page, request}) => {
    const messages = watchConsole(page);
    const published = [...SHORT.filter((slug) => !DRAFTS.includes(slug)), 'issuesync'];
    for (const locale of LOCALES) {
      for (const [i, slug] of published.entries()) {
        await openStudy(page, `/${locale}/work/${slug}`);
        await expect(next(page), slug).toHaveAttribute(
          'href',
          `/${locale}/work/${published[(i + 1) % published.length]}`,
        );
        const sent = (await (await request.get(`/${locale}/work/${slug}`)).text()).toLowerCase();
        for (const trace of [...DRAFTS, 'togopride']) {
          expect(sent, `${locale}, ${slug}, ${trace}`).not.toContain(trace);
        }
      }
    }
    expect(messages).toEqual([]);
  });

  test('l’aperçu mène à l’étude, et Retour l’y ramène', async ({page}) => {
    await openShared(page, '/en/work?preview=issuesync');
    await expect(content(page)).toBeVisible();
    await studyLink(page).click();
    await expect(page).toHaveURL(new RegExp(`${STUDY}$`));
    await expect(cover(page)).toBeVisible();
    await page.goBack();
    await expect(panel(page)).toBeVisible();
  });

  test('axe ne trouve rien', async ({page}) => {
    for (const locale of LOCALES) {
      for (const width of [375, 1440]) {
        await page.setViewportSize({width, height: 900});
        await openStudy(page, `/${locale}/work/issuesync`);
        const {violations} = await new AxeBuilder({page}).analyze();
        expect(
          violations.map(({id}) => id),
          `${locale}, ${width} px`,
        ).toEqual([]);
      }
    }
  });
});
