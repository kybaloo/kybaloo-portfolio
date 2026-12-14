import {expect, type Page, type Route} from '@playwright/test';

/** Outils communs aux tests de l'accueil. */

export const html = (page: Page) => page.locator('html');
export const track = (page: Page) => page.locator('[data-scene="track"]');
export const stage = (page: Page) => page.locator('[data-scene="stage"]');
export const canvases = (page: Page) => stage(page).locator('canvas');
export const ribbons = (page: Page) => stage(page).locator('img[src^="/fil/accueil"]');

/**
 * Détourne le fichier de la scène, et lui seul. Son nom change à chaque construction :
 * il se reconnaît à ce qu'il contient, et qu'aucun autre ne contient.
 */
export async function routeSceneFile(page: Page, answer: (route: Route) => unknown) {
  await page.route(/\/_next\/static\/.+\.js/, async (route) => {
    // Un fichier encore en route quand le test finit : sans ce garde, le test suivant tomberait.
    const file = await route
      .fetch()
      .then(async (response) => ({response, body: await response.text()}))
      .catch(() => undefined);
    if (file?.body.includes('webglcontextlost')) await answer(route);
    else if (file) await route.fulfill(file);
  });
}

/** Retient le fichier de la scène. `asked` : la page l'attend. `deliver` : il est arrivé. */
export async function holdSceneFile(page: Page) {
  let [ask, release] = [(_url: string) => {}, () => {}];
  const asked = new Promise<string>((resolve) => (ask = resolve));
  const released = new Promise<void>((resolve) => (release = resolve));
  await routeSceneFile(page, async (route) => {
    ask(route.request().url());
    await released;
    await route.continue();
  });
  return {
    asked,
    async deliver() {
      const url = await asked;
      const arrived = page.waitForEvent('requestfinished', (request) => request.url() === url);
      release();
      await arrived;
    },
  };
}

type Contexts = {contexts: Set<WebGL2RenderingContext>};

/** Compte les contextes WebGL 2 de la page, même ceux de canvas déjà retirés. */
export async function countContexts(page: Page) {
  await page.addInitScript(() => {
    const contexts = new Set<WebGL2RenderingContext>();
    Object.assign(window, {contexts});
    const original = HTMLCanvasElement.prototype.getContext as (
      this: HTMLCanvasElement,
      ...args: unknown[]
    ) => RenderingContext | null;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: unknown[]
    ) {
      const context = original.apply(this, args);
      if (context instanceof WebGL2RenderingContext) contexts.add(context);
      return context;
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  return () =>
    page.evaluate(() => {
      const all = [...(window as unknown as Contexts).contexts];
      return {created: all.length, alive: all.filter((gl) => !gl.isContextLost()).length};
    });
}

/**
 * Retient les programmes graphiques, comme une carte graphique lente. `early` : combien de fois la
 * page a demandé un résultat trop tôt, ce qui la bloque. `drawn` : combien de dessins elle a
 * faits. `deliver` : ils sont prêts.
 */
export async function holdPrograms(page: Page) {
  await page.addInitScript(() => {
    const COMPLETION_STATUS = 0x91b1;
    const state = {ready: false, early: 0, drawn: 0};
    Object.assign(window, {programs: state});
    const {getExtension, getProgramParameter, drawElements} = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      state.drawn++;
      drawElements.apply(this, args);
    };
    WebGL2RenderingContext.prototype.getExtension = function (this: never, name: string) {
      if (name === 'KHR_parallel_shader_compile') return {COMPLETION_STATUS_KHR: COMPLETION_STATUS};
      return getExtension.call(this, name) as unknown;
    } as typeof getExtension;
    WebGL2RenderingContext.prototype.getProgramParameter = function (program, name) {
      if (name === COMPLETION_STATUS) return state.ready;
      if (!state.ready) state.early++;
      return getProgramParameter.call(this, program, name) as unknown;
    };
  });
  type Held = {programs: {ready: boolean; early: number; drawn: number}};
  return {
    early: () => page.evaluate(() => (window as unknown as Held).programs.early),
    drawn: () => page.evaluate(() => (window as unknown as Held).programs.drawn),
    deliver: () => page.evaluate(() => void ((window as unknown as Held).programs.ready = true)),
  };
}

/** Coupe ou rend les contextes WebGL 2, comme le navigateur le fait de lui-même. */
export const switchContexts = (page: Page, action: 'loseContext' | 'restoreContext') =>
  page.evaluate((name) => {
    const {contexts, losers} = window as unknown as Contexts & {losers?: WEBGL_lose_context[]};
    // Un contexte coupé ne donne plus ses extensions : elles sont prises avant.
    const all = losers ?? [...contexts].map((gl) => gl.getExtension('WEBGL_lose_context')!);
    Object.assign(window, {losers: all});
    all.forEach((loser) => loser[name]());
  }, action);

/**
 * Compte les écoutes encore posées sur la page entière : la fenêtre, le document et les
 * requêtes de média. Elles survivent à tout ce qui quitte l'écran.
 */
export async function countListeners(page: Page) {
  await page.addInitScript(() => {
    const live = new Map<EventTarget, Set<string>>();
    Object.assign(window, {live});
    const global = (target: EventTarget) =>
      target === window || target === document || target instanceof MediaQueryList;
    const ids = new WeakMap<object, number>();
    let last = 0;
    const key = (type: string, listener: object, options: unknown) => {
      if (!ids.has(listener)) ids.set(listener, ++last);
      const capture =
        typeof options === 'object' ? (options as AddEventListenerOptions)?.capture : options;
      return `${type} ${ids.get(listener)} ${Boolean(capture)}`;
    };
    const {addEventListener, removeEventListener} = EventTarget.prototype;
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      const target = this ?? window;
      addEventListener.call(target, type, listener, options);
      if (!listener || !global(target)) return;
      // Next la pose ou non, selon la vitesse du chargement. Elle ne sert qu'une fois.
      if (type === 'DOMContentLoaded') return;
      const name = key(type, listener, options);
      const names = live.get(target) ?? new Set();
      live.set(target, names.add(name));
      const {once, signal} = typeof options === 'object' ? options : {};
      if (once) addEventListener.call(target, type, () => names.delete(name), options);
      signal?.addEventListener('abort', () => names.delete(name));
    };
    EventTarget.prototype.removeEventListener = function (type, listener, options) {
      const target = this ?? window;
      removeEventListener.call(target, type, listener, options);
      if (listener) live.get(target)?.delete(key(type, listener, options));
    };
    // L'ancienne écriture, encore employée par des bibliothèques.
    MediaQueryList.prototype.addListener = function (listener) {
      if (listener) this.addEventListener('change', listener);
    };
    MediaQueryList.prototype.removeListener = function (listener) {
      if (listener) this.removeEventListener('change', listener);
    };
  });
  // Par un sélecteur : Playwright pose alors ses propres écoutes avant, et non entre deux mesures.
  return () =>
    html(page).evaluate(() => {
      const counts: Record<string, number> = {};
      for (const [target, names] of (window as unknown as {live: Map<EventTarget, Set<string>>})
        .live) {
        const where =
          target === window
            ? 'window'
            : target === document
              ? 'document'
              : (target as MediaQueryList).media;
        for (const name of names) {
          const type = `${where} ${name.split(' ')[0]}`;
          counts[type] = (counts[type] ?? 0) + 1;
        }
      }
      return Object.fromEntries(Object.entries(counts).sort());
    });
}

/** Compte les déplacements de page et les images demandés par du code pendant `work`. */
export async function countCalls(page: Page) {
  type Calls = {calls: {scrolls: number; frames: number}};
  await page.addInitScript(() => {
    const calls = {scrolls: 0, frames: 0};
    Object.assign(window, {calls});
    for (const name of ['scrollTo', 'scrollBy', 'scroll'] as const) {
      const original = window[name] as (...args: unknown[]) => void;
      window[name] = (...args: unknown[]) => {
        calls.scrolls++;
        original.apply(window, args);
      };
    }
    const original = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) => {
      calls.frames++;
      return original.call(window, callback);
    };
  });
  return async (work: () => Promise<unknown>) => {
    const read = () => page.evaluate(() => ({...(window as unknown as Calls).calls}));
    const before = await read();
    await work();
    const after = await read();
    return {scrolls: after.scrolls - before.scrolls, frames: after.frames - before.frames};
  };
}

/** Compte les `ResizeObserver` qui observent encore quelque chose. */
export async function countObservers(page: Page) {
  await page.addInitScript(() => {
    const observing = new Set<ResizeObserver>();
    Object.assign(window, {observing});
    const {observe, disconnect} = ResizeObserver.prototype;
    ResizeObserver.prototype.observe = function (...args) {
      observing.add(this);
      observe.apply(this, args);
    };
    ResizeObserver.prototype.disconnect = function () {
      observing.delete(this);
      disconnect.call(this);
    };
  });
  return () =>
    page.evaluate(() => (window as unknown as {observing: Set<ResizeObserver>}).observing.size);
}

/** L'accueil avec sa scène, ou sans elle quand son fichier est refusé. */
export async function openHome(page: Page, path: string, {scene = true} = {}) {
  if (!scene) await routeSceneFile(page, (route) => route.abort());
  await page.goto(path);
  if (scene) await sceneReady(page);
  else await expect(html(page)).toHaveClass(/\bscene-off\b/);
}

/** La scène a dessiné : ses deux canvas sont là, et la page n'est pas immobile. */
export async function sceneReady(page: Page) {
  await expect(canvases(page)).toHaveCount(2);
  await expect(html(page)).not.toHaveClass(/\bscene-off\b/);
}

/** Défile jusqu'à `percent` % du récit, sans attendre que la scène y arrive. */
export async function scrollStory(page: Page, percent: number) {
  await track(page).evaluate((el, share) => {
    const {top, height} = el.getBoundingClientRect();
    scrollTo(0, top + scrollY + (height - innerHeight) * share);
  }, percent / 100);
}

/** Opacité à l'écran, celles des ancêtres comprises. Attend qu'elle soit celle demandée. */
export const expectOpacity = (page: Page, selector: string, opacity: 0 | 1) =>
  expect
    .poll(
      () =>
        page
          .locator(selector)
          .first()
          .evaluate((el) => {
            let shown = 1;
            for (let node: Element | null = el; node; node = node.parentElement) {
              shown *= Number(getComputedStyle(node).opacity);
            }
            return Math.round(shown * 100) / 100;
          }),
      {message: `opacité de ${selector}`},
    )
    .toBe(opacity);

/** Chrome sans carte graphique, comme en CI, relit lui-même le canvas pour l'afficher. */
const SOFTWARE_CHROME = /GL Driver Message .*GPU stall due to ReadPixels/;
/** Next.js précharge la feuille d'une page vers laquelle un lien est à l'écran : c'est voulu. */
const PREFETCHED_STYLE = /\/_next\/static\/chunks\/\S+\.css was preloaded .* but not used/;

/** Erreurs et avertissements de console, et exceptions, relevés pendant tout le test. */
export function watchConsole(page: Page) {
  const messages: string[] = [];
  page.on('console', (message) => {
    if (!['error', 'warning'].includes(message.type())) return;
    const text = message.text();
    if (!SOFTWARE_CHROME.test(text) && !PREFETCHED_STYLE.test(text)) messages.push(text);
  });
  page.on('pageerror', (error) => messages.push(error.message));
  return messages;
}
