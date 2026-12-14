import {expect, test, type Page} from '@playwright/test';
import {
  anyPanel,
  content,
  expectFree,
  movement,
  offset,
  openIndex,
  panel,
  playbackRate,
  row,
  settled,
  veil,
} from './preview';

test.use({hasTouch: true, isMobile: true, viewport: {width: 375, height: 812}});

type Move = [y: number, ms: number];
/**
 * Un vrai doigt, vu du navigateur : il part de `from` et passe par chaque point, `ms`
 * après le précédent. L'heure de chaque toucher est donnée, la vitesse est donc exacte.
 */
async function finger(page: Page, from: {x: number; y: number}) {
  const cdp = await page.context().newCDPSession(page);
  let clock = Date.now() / 1000;
  let last = 0;
  const others: {x: number; y: number; id: number}[] = [];
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', y?: number) => {
    last = y ?? last;
    return cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y === undefined ? [] : [{x: from.x, y: from.y + y, id: 1}, ...others],
      timestamp: clock,
    });
  };
  await send('touchStart', 0);
  return {
    async move(...moves: Move[]) {
      for (const [y, ms] of moves) {
        clock += ms / 1000;
        await send('touchMove', y);
        // Une image : sinon le navigateur regroupe plusieurs points en un seul.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)));
      }
    },
    /** Glisse de côté, sans monter ni descendre. */
    async slide(right: number) {
      const start = from.x;
      for (let i = 1; i <= 10; i++) {
        clock += 0.016;
        from = {...from, x: start + (right * i) / 10};
        await send('touchMove', last);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)));
      }
    },
    /** Pose un second doigt, à cette distance du premier. */
    async join(right: number, down: number) {
      others.push({x: from.x + right, y: from.y + last + down, id: 2});
      await send('touchStart', last);
    },
    /** Lâche, `rest` ms après le dernier point. */
    async end(rest = 8, type: 'touchEnd' | 'touchCancel' = 'touchEnd') {
      clock += rest / 1000;
      await send(type);
    },
  };
}

/**
 * Le même doigt, sans navigateur entre lui et la page : un point par image, aussi petit soit-il.
 * Chrome garde pour lui les premiers pixels d'un vrai toucher ; Safari les envoie tous. Rend le
 * décalage du panneau après chaque point. `lift: false` : le doigt reste posé.
 */
const rawFinger = (page: Page, moves: [x: number, y: number][], lift = true) =>
  content(page)
    .locator('img')
    .evaluate(
      async (image, {moves, lift}) => {
        const sheet = image.closest('[role="dialog"]')!;
        const {x, y} = image.getBoundingClientRect();
        const send = (type: string, [right, down]: [number, number]) => {
          const touch = new Touch({
            identifier: 1,
            target: image,
            clientX: x + 120 + right,
            clientY: y + 60 + down,
          });
          const touches = type === 'touchend' ? [] : [touch];
          const init = {bubbles: true, cancelable: true, touches, changedTouches: [touch]};
          image.dispatchEvent(new TouchEvent(type, init));
        };
        const offsets: number[] = [];
        const frame = () => new Promise((done) => requestAnimationFrame(done));
        send('touchstart', [0, 0]);
        for (const move of moves) {
          await frame();
          send('touchmove', move);
          offsets.push(new DOMMatrix(getComputedStyle(sheet).transform).f);
        }
        await frame();
        if (lift) send('touchend', moves.at(-1) ?? [0, 0]);
        return offsets;
      },
      {moves, lift},
    );

/**
 * Touche une ligne et retient l'ouverture, mille fois plus lente, quand le panneau passe à
 * `distance` px de sa place. `rate(1)` la laisse repartir.
 */
async function catchOpening(page: Page, distance: number) {
  await openIndex(page);
  const rate = await playbackRate(page);
  await rate(0.001);
  await row(page).tap();
  await expect.poll(() => anyPanel(page).evaluate((el) => el.getAnimations().length)).toBe(1);
  const held = await anyPanel(page).evaluate((el, distance) => {
    const opening = el.getAnimations()[0]!;
    const y = () => new DOMMatrix(getComputedStyle(el).transform).f;
    for (let ms = 0; y() > distance; ms++) opening.currentTime = ms;
    return y();
  }, distance);
  expect(held).toBeGreaterThan(distance - 20);
  return {held, rate};
}

/** De `from` à `to`, en points espacés de 16 ms. */
const glide = (from: number, to: number, speed: number): Move[] => {
  const count = Math.ceil(Math.abs(to - from) / (speed * 16));
  return Array.from({length: count}, (_, i) => [from + ((to - from) * (i + 1)) / count, 16]);
};

async function openByTouch(page: Page, slug = 'issuesync') {
  await openIndex(page);
  await row(page, slug).tap();
  await expect(anyPanel(page)).toBeVisible();
  await settled(page);
  const {x, y, width} = (await anyPanel(page).boundingBox())!;
  return {x: x + width / 3, y: y + 60};
}

const HEIGHT = 812 * 0.92;

test('petit geste revient, grand geste ferme', async ({page}) => {
  const image = await openByTouch(page);
  const small = await finger(page, image);
  await small.move(...glide(0, 150, 0.3));
  // Le panneau suit le doigt, et le voile s'éclaircit d'autant.
  const {x, y} = await offset(page);
  expect(x).toBe(0);
  expect(y).toBeGreaterThan(110);
  expect(y).toBeLessThanOrEqual(150);
  await expect
    .poll(() => veil(page).evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeCloseTo(1 - y / HEIGHT, 1);
  await small.end(200);
  await expect.poll(() => offset(page)).toEqual({x: 0, y: 0});
  await expect(veil(page)).toHaveCSS('opacity', '1');
  await expect(panel(page)).toBeVisible();
  await expect(page).toHaveURL(/\/en\?preview=issuesync$/);

  const big = await finger(page, image);
  await big.move(...glide(0, HEIGHT * 0.4, 0.3));
  await big.end(200);
  await expectFree(page);
  await expect(page).toHaveURL(/\/en$/);
  await expect(row(page)).toBeFocused();

  // Rouvert, il ne garde rien du geste.
  await row(page).tap();
  await settled(page);
  await expect.poll(() => offset(page)).toEqual({x: 0, y: 0});
  await expect(veil(page)).toHaveCSS('opacity', '1');
});

test('le retour prend 320 ms, la fermeture part du doigt', async ({page}) => {
  const image = await openByTouch(page);
  const rate = await playbackRate(page);
  const small = await finger(page, image);
  await small.move(...glide(0, 120, 0.3));
  const held = (await offset(page)).y;
  await rate(0.1);
  await small.end(200);
  await expect.poll(async () => (await movement(page)).ms).toBe(320);
  expect((await movement(page)).from.y).toBeCloseTo(held, 0);
  await rate(20);
  await settled(page);

  await rate(1);
  const thrown = await finger(page, image);
  await thrown.move(...glide(0, 130, 1.2));
  const released = (await offset(page)).y;
  await rate(0.1);
  await thrown.end();
  await expect(anyPanel(page)).toHaveAttribute('data-ending-style');
  const leaving = await movement(page);
  expect(leaving.from.y).toBeCloseTo(released, 0);
  expect(leaving.ms).toBeGreaterThanOrEqual(140);
  expect(leaving.ms).toBeLessThanOrEqual(260);
  await rate(1);
  await expectFree(page);
});

test('un geste vif ferme ; arrêté avant de lâcher, il revient', async ({page}) => {
  const image = await openByTouch(page);
  const stopped = await finger(page, image);
  await stopped.move(...glide(0, 130, 0.8));
  await stopped.end(120);
  await expect.poll(() => offset(page)).toEqual({x: 0, y: 0});
  await expect(panel(page)).toBeVisible();

  const thrown = await finger(page, image);
  await thrown.move(...glide(0, 130, 0.8));
  await thrown.end();
  await expectFree(page);
  await expect(page).toHaveURL(/\/en$/);
});

test('jeté puis rappelé par Suivant pendant sa sortie, il reprend sa place', async ({page}) => {
  const image = await openByTouch(page);
  const rate = await playbackRate(page);
  const thrown = await finger(page, image);
  await thrown.move(...glide(0, 200, 1));
  await rate(0.1);
  await thrown.end();
  await expect(anyPanel(page)).toHaveAttribute('data-ending-style');
  await page.evaluate(() => history.forward());
  await expect(anyPanel(page)).toHaveAttribute('data-open');
  expect((await movement(page)).ms).toBe(440);
  await rate(1);
  await settled(page);
  expect(await offset(page)).toEqual({x: 0, y: 0});
  await expect(veil(page)).toHaveCSS('opacity', '1');
  await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
});

test('un geste interrompu par le téléphone ramène le panneau', async ({page}) => {
  const image = await openByTouch(page);
  const cancelled = await finger(page, image);
  await cancelled.move(...glide(0, HEIGHT * 0.5, 1));
  expect((await offset(page)).y).toBeGreaterThan(HEIGHT * 0.4);
  await cancelled.end(8, 'touchCancel');
  await expect.poll(() => offset(page)).toEqual({x: 0, y: 0});
  await expect(panel(page)).toBeVisible();
  await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
  // Le geste suivant marche encore.
  const next = await finger(page, image);
  await next.move(...glide(0, HEIGHT * 0.4, 1));
  await next.end();
  await expectFree(page);
});

test('vers le haut, ou plus bas dans le contenu, c’est le panneau qui défile', async ({page}) => {
  await page.setViewportSize({width: 375, height: 560});
  const image = await openByTouch(page);
  const top = () => content(page).evaluate((el) => el.scrollTop);
  expect(await content(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(
    60,
  );

  // Depuis l'image, vers le haut : on lit la suite.
  const up = await finger(page, image);
  await up.move(...glide(0, -60, 0.4));
  await up.end(200);
  await expect.poll(top).toBeGreaterThan(20);
  expect(await offset(page)).toEqual({x: 0, y: 0});

  // Déjà descendu, vers le bas : on remonte, sans tirer le panneau.
  const before = await top();
  const down = await finger(page, {...image, y: image.y - 20});
  await down.move(...glide(0, 40, 0.4));
  expect(await offset(page)).toEqual({x: 0, y: 0});
  await down.end(200);
  await expect.poll(top).toBeLessThan(before);
  await expect(panel(page)).toBeVisible();

  // Depuis le texte, en haut : il ne se tire que par son image.
  await content(page).evaluate((el) => el.scrollTo(0, 0));
  const text = (await panel(page).getByRole('heading', {level: 2}).boundingBox())!;
  const onText = await finger(page, {x: text.x + 20, y: text.y + 10});
  await onText.move(...glide(0, 150, 0.8));
  expect(await offset(page)).toEqual({x: 0, y: 0});
  await onText.end();
  await page.waitForTimeout(400);
  await expect(panel(page)).toBeVisible();
});

// Au-delà de 30 % de sa hauteur, 224 px ici, un panneau lâché se ferme.
for (const [distance, outcome] of [
  [180, 'revient'],
  [290, 'se ferme'],
] as const) {
  test(`attrapé à ${distance} px de sa place, il s’arrête sous le doigt, puis ${outcome}`, async ({
    page,
  }) => {
    const {held, rate} = await catchOpening(page, distance);
    const {y} = (await anyPanel(page).boundingBox())!;
    const touch = await finger(page, {x: 120, y: y + 60});
    await touch.move(...glide(0, 40, 0.3));
    // Ni sauté à sa place, ni reparti du bas : il a suivi le doigt.
    const caught = (await offset(page)).y;
    expect(caught).toBeGreaterThan(held);
    expect(caught).toBeLessThanOrEqual(held + 40);
    await rate(1);
    await touch.end(200);
    if (outcome === 'se ferme') return expectFree(page);
    await settled(page);
    expect(await offset(page)).toEqual({x: 0, y: 0});
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
  });
}

test.describe('tablette', () => {
  test.use({viewport: {width: 1180, height: 820}});

  test('le panneau vient de la droite : il ne se tire pas vers le bas', async ({page}) => {
    await openByTouch(page);
    const {x, y} = (await anyPanel(page).boundingBox())!;
    const down = await finger(page, {x: x + 200, y: y + 60});
    await down.move(...glide(0, 500, 1));
    expect(await offset(page)).toEqual({x: 0, y: 0});
    await down.end();
    await page.waitForTimeout(400);
    await expect(panel(page)).toBeVisible();
  });
});

for (const first of [
  [0, 0],
  [1, 1],
] as const) {
  test(`un premier point à (${first}) ne perd pas le geste`, async ({page}) => {
    await openByTouch(page);
    const pull = Array.from({length: 40}, (_, i): [number, number] => [1, (i + 1) * 10]);
    const offsets = await rawFinger(page, [[...first], ...pull], false);
    expect(offsets[0]).toBe(0);
    expect(offsets.at(-1)).toBeGreaterThan(380);
    expect(offsets.at(-1)).toBeLessThanOrEqual(400);
  });
}

test('un seul grand pas, après un premier point immobile, tire aussi le panneau', async ({
  page,
}) => {
  await openByTouch(page);
  const offsets = await rawFinger(page, [
    [1, 1],
    [1, 400],
  ]);
  expect(offsets[0]).toBe(0);
  expect(offsets[1]).toBeGreaterThan(380);
  await expectFree(page);
  await expect(page).toHaveURL(/\/en$/);
});

test('le panneau part de sa place, sans saut', async ({page}) => {
  await openByTouch(page);
  const slow = Array.from({length: 30}, (_, i): [number, number] => [0, i + 1]);
  const offsets = await rawFinger(page, slow, false);
  expect(offsets[0]).toBe(0);
  for (const [i, y] of offsets.entries()) {
    const step = y - (offsets[i - 1] ?? 0);
    expect(step, `au point ${i + 1}`).toBeGreaterThanOrEqual(0);
    expect(step, `au point ${i + 1}`).toBeLessThanOrEqual(1);
  }
  expect(offsets.at(-1)).toBeGreaterThan(20);
});

for (const [how, moves] of [
  ['levé sans bouger', []],
  ['qui tremble d’un pixel', [[0, 1]]],
  [
    'qui tremble en tous sens',
    [
      [0, 2],
      [-2, 0],
      [1, -2],
      [1, 2],
    ],
  ],
] as [string, [number, number][]][]) {
  test(`pendant l’ouverture, un doigt ${how} la laisse finir`, async ({page}) => {
    const {rate} = await catchOpening(page, 600);
    const offsets = await rawFinger(page, moves);
    // Il s'est arrêté sous le doigt, et n'a pas tremblé avec lui.
    expect(new Set(offsets).size).toBeLessThanOrEqual(1);
    await rate(1);
    await settled(page);
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
    await expect(panel(page)).toBeVisible();
    expect(await offset(page)).toEqual({x: 0, y: 0});
  });
}

test('page agrandie au pincement : le doigt la déplace, jamais le panneau', async ({page}) => {
  const image = await openByTouch(page);
  const cdp = await page.context().newCDPSession(page);
  const zoom = (pageScaleFactor: number) =>
    cdp.send('Emulation.setPageScaleFactor', {pageScaleFactor});
  const view = () => page.evaluate(() => [visualViewport!.scale, visualViewport!.offsetLeft]);
  await zoom(2);
  await expect.poll(view).toEqual([2, 0]);

  const down = await finger(page, image);
  await down.move(...glide(0, 240, 1));
  expect(await offset(page)).toEqual({x: 0, y: 0});
  await down.end();
  const pull = Array.from({length: 30}, (_, i): [number, number] => [0, (i + 1) * 10]);
  expect(new Set(await rawFinger(page, pull))).toEqual(new Set([0]));

  const aside = await finger(page, image);
  await aside.slide(-100);
  await expect.poll(async () => (await view())[1]).toBeGreaterThan(60);
  // Arrêté avant de lâcher : tant que la page glisse encore, Chrome garde le doigt suivant.
  await aside.end(200);
  expect(await offset(page)).toEqual({x: 0, y: 0});
  await expect(panel(page)).toBeVisible();
  await expect(page).toHaveURL(/\/en\?preview=issuesync$/);

  // Revenue à sa taille, l'image se tire à nouveau.
  await zoom(1);
  await expect.poll(view).toEqual([1, 0]);
  const again = await finger(page, image);
  await again.move(...glide(0, HEIGHT * 0.4, 1));
  await again.end();
  await expectFree(page);
});

for (const [where, down] of [
  ['sur l’image', 0],
  ['sur le texte', 180],
] as const) {
  test(`un second doigt ${where} : le panneau reprend sa place et y reste`, async ({page}) => {
    const image = await openByTouch(page);
    const touch = await finger(page, image);
    await touch.move(...glide(0, HEIGHT * 0.4, 1));
    expect((await offset(page)).y).toBeGreaterThan(HEIGHT * 0.3);
    await touch.join(80, down);
    await touch.move(...glide(HEIGHT * 0.4, HEIGHT * 0.6, 1));
    await settled(page);
    expect(await offset(page)).toEqual({x: 0, y: 0});
    await touch.end();
    await expect(panel(page)).toBeVisible();
    await expect(page).toHaveURL(/\/en\?preview=issuesync$/);
  });
}
