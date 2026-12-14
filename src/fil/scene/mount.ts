import gsap from 'gsap';
import {createFrameGuard} from './guard';
import {createRibbon, pause, type RibbonPose, type RibbonSize} from './renderer';
import {BEATS, createStory} from './timeline';

// GSAP lance son horloge dès son chargement. Elle repart d'elle-même à la première animation.
gsap.ticker.sleep();

const PHONE = '(max-width: 819px)';
const SIZES: Record<'phone' | 'desktop', RibbonSize> = {
  phone: {threads: 55, points: 170, dots: 60, density: 2, veil: 0.51},
  desktop: {threads: 80, points: 280, dots: 130, density: 1.75, veil: 0.62},
};

/** Pose de départ choisie sur la maquette, en secondes d'horloge. */
const START = 14;
/** Trop loin pour écarter le ruban : la souris n'est pas encore passée. */
const NOWHERE = 9;

/** Un appareil trop lent le reste : la scène suivante reprend à l'allure trouvée. */
const guard = createFrameGuard();

/** Défait tout ce que `add` a retenu, en commençant par la fin. */
function cleanup() {
  const steps: (() => void)[] = [];
  return {
    add: (step: () => void) => void steps.push(step),
    run: () =>
      steps
        .splice(0)
        .reverse()
        .forEach((step) => step()),
  };
}

/**
 * Le cadre de ces éléments dans la scène, en demi-écrans : centre, puis demi-taille.
 * Lu par `offset…`, que les déplacements du récit ne changent pas. Le cadre va jusqu'au
 * bord le plus proche : un bout de ruban entre le texte et lui ferait une tache.
 */
function frame(elements: HTMLElement[], stage: HTMLElement) {
  const boxes = elements.map((element) => {
    let [x, y] = [0, 0];
    for (let at = element; at !== stage; at = at.offsetParent as HTMLElement) {
      x += at.offsetLeft;
      y += at.offsetTop;
    }
    return {left: x, top: y, right: x + element.offsetWidth, bottom: y + element.offsetHeight};
  });
  const left = Math.min(...boxes.map((box) => box.left));
  const right = Math.max(...boxes.map((box) => box.right));
  const top = Math.min(...boxes.map((box) => box.top));
  const bottom = Math.max(...boxes.map((box) => box.bottom));
  const {offsetWidth: width, offsetHeight: height} = stage;
  const margin = Math.min(left, width - right);
  return [left + right - width, height - top - bottom, right - left + 2 * margin, bottom - top].map(
    (length) => length / height,
  );
}

interface MountOptions {
  /** La page veut encore de la scène. */
  wanted: () => boolean;
  /** D'une traite, avant la prochaine image. */
  atOnce: boolean;
  onFailure: (reason: unknown) => void;
}

/**
 * Fait vivre la scène d'accueil, en plusieurs temps : à la première visite, préparer la carte
 * graphique d'une traite figerait un téléphone. Renvoie de quoi tout défaire, ou rien si la page
 * n'en veut plus entre-temps. Si l'appareil ne sait pas la dessiner, lève une erreur et laisse
 * la page comme elle l'a trouvée. S'il ne le sait plus en cours de visite, défait tout, puis
 * appelle `onFailure`.
 */
export async function mountHomeScene(
  track: HTMLElement,
  {wanted, atOnce, onFailure}: MountOptions,
): Promise<(() => void) | undefined> {
  const undo = cleanup();
  const stage = track.querySelector<HTMLElement>('[data-scene="stage"]')!;
  const rows = [...stage.querySelectorAll('[data-row]')];
  const phrases = ['pocket', 'beyond'].map((name) => [
    ...stage.querySelectorAll<HTMLElement>(`[data-scene="${name}"] :is(p, a)`),
  ]);
  const phone = matchMedia(PHONE);
  const pose: RibbonPose = {
    time: START,
    birth: 0,
    order: 0,
    zoom: 1,
    tilt: 0.2,
    twist: 0,
    lift: 0,
    front: 1,
    mouseX: NOWHERE,
    mouseY: NOWHERE,
    rows: new Float32Array(rows.length),
    phrases: new Float32Array(8),
    calm: {pocket: 1, beyond: 0},
  };

  const ribbon = await createRibbon(
    stage,
    phone.matches ? SIZES.phone : SIZES.desktop,
    (reason) => {
      undo.run();
      onFailure(reason);
    },
    atOnce,
  );
  undo.add(ribbon.destroy);
  if (!wanted()) {
    undo.run();
    return;
  }

  /** La taille de la scène quand elle a été mesurée. Elle vaut 100svh : la barre d'adresse
   *  d'un téléphone ne la change pas. */
  let size = '';
  const resized = () => `${stage.offsetWidth} ${stage.offsetHeight}` !== size;
  const measure = () => {
    size = `${stage.offsetWidth} ${stage.offsetHeight}`;
    ribbon.resize();
    pose.lift = phone.matches ? 0.27 : 0;
    const {top, height} = stage.getBoundingClientRect();
    rows.forEach((row, index) => {
      pose.rows[index] = 1 - 2 * ((row.getBoundingClientRect().bottom - top) / height);
    });
    pose.phrases.set(phrases.flatMap((elements) => frame(elements, stage)));
  };

  try {
    measure();
    ribbon.draw(pose, false);
    ribbon.verify();
    if (!atOnce) await pause();
    if (!wanted()) {
      undo.run();
      return;
    }
    // L'horloge de GSAP tournerait encore deux secondes sans rien à animer. Elle repart
    // d'elle-même à l'animation suivante.
    undo.add(() => gsap.ticker.sleep());
    // Tout ce que GSAP crée dans `play`, styles compris, part avec ce contexte.
    const context = gsap.context(() => {});
    undo.add(() => context.revert());
    context.add(play);
  } catch (error) {
    undo.run();
    throw error;
  }
  return undo.run;

  // En capture : la perte et le retour d'un contexte WebGL ne remontent pas du canvas.
  function listen<E extends Event>(target: EventTarget, type: string, listener: (e: E) => void) {
    const options = {passive: true, capture: true};
    target.addEventListener(type, listener as EventListener, options);
    undo.add(() => target.removeEventListener(type, listener as EventListener, options));
  }

  function play() {
    // ---------- Le récit, au fil du défilement ----------
    const story = createStory(stage, pose);
    const length = () => track.offsetHeight - stage.offsetHeight;
    /** Où en est la page : de 0 à 1 dans le récit, au-delà quand il est passé. */
    const where = () => -track.getBoundingClientRect().top / length();
    const target = () => gsap.utils.clamp(0, 1, where());

    // Le récit rejoint la page en douceur. Le défilement, lui, reste celui du navigateur.
    const follow = gsap.quickTo(story, 'totalProgress', {
      duration: phone.matches ? 0.4 : 0.6,
      ease: 'expo',
    });
    /** Sans lissage : le récit est tout de suite là où en est la page. */
    const settle = () => {
      follow.tween.pause();
      story.totalProgress(target());
    };
    settle();

    let place = where();
    listen(window, 'scroll', () => {
      // Quand l'écran tourne, le navigateur déplace la page avant que la scène ne se
      // remesure : la place d'avant est retenue, celle-là non.
      if (resized()) return;
      place = where();
      follow(target(), story.totalProgress());
    });

    /** Amène la page à cette part du récit, de 0 à 1. */
    const go = (share: number) => {
      const start = scrollY + track.getBoundingClientRect().top;
      scrollTo({top: start + share * length(), behavior: 'instant'});
      settle();
    };

    // Le clavier atteint un lien d'un temps caché : la scène y va, sans lissage, pour que
    // le focus se voie. Caché là où va le récit, et non là où il en est : en plein lissage,
    // un lien encore visible est déjà en train de partir. À la souris, le lien cliqué est là.
    const reveal = (focused: Element | null) => {
      const name = focused?.closest<HTMLElement>('[data-scene]')?.dataset.scene;
      if (name !== 'pocket' && name !== 'domains') return;
      if (!focused!.matches(':focus-visible')) return;
      const {from, to, at} = BEATS[name];
      const time = target() * story.duration();
      if (time < from || time > to) go(at / story.duration());
      else settle();
    };
    listen<FocusEvent>(stage, 'focusin', ({target}) => reveal(target as Element));
    reveal(document.activeElement);

    // Le ruban naît avec le titre. Qui revient plus bas dans le récit le trouve déjà là.
    if (target() > 0.25) pose.birth = 1;
    else gsap.to(pose, {birth: 1, duration: 2, ease: 'power2.inOut'});

    // ---------- Le dessin ----------
    let onScreen = true;
    let drawn = '';
    const render = (_time?: number, delta = 0) => {
      if (!onScreen || document.hidden) {
        guard.pause();
        return;
      }
      const pace = guard.frame(performance.now());
      if (pace !== 'frozen') pose.time += Math.min(delta, 50) / 1000;
      const {birth, order, zoom, front} = pose;
      const next = [birth, order, zoom, front].join();
      // Figé, le ruban ne suit plus que le défilement.
      if (pace === 'frozen' && next === drawn) return;
      drawn = next;
      ribbon.draw(pose, pace !== 'full');
    };
    // Figé, il resterait vide après la perte de son contexte WebGL.
    listen(stage, 'webglcontextrestored', () => (drawn = ''));
    gsap.ticker.add(render);
    undo.add(() => {
      gsap.ticker.remove(render);
      guard.pause();
    });

    const watcher = new IntersectionObserver((entries) => {
      // La dernière : un défilement rapide en apporte plusieurs d'un coup.
      onScreen = entries.at(-1)!.isIntersecting;
    });
    watcher.observe(stage);
    undo.add(() => watcher.disconnect());

    // ---------- L'écran change de taille ----------
    const resizer = new ResizeObserver(() => {
      if (!resized()) return;
      measure();
      if (place > 0 && place <= 1) go(place);
      else settle();
      drawn = '';
      render();
    });
    resizer.observe(stage);
    undo.add(() => resizer.disconnect());

    // ---------- La souris écarte le ruban ----------
    if (phone.matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const toX = gsap.quickTo(pose, 'mouseX', {duration: 0.7, ease: 'power3'});
    const toY = gsap.quickTo(pose, 'mouseY', {duration: 0.7, ease: 'power3'});
    listen<PointerEvent>(stage, 'pointermove', ({clientX, clientY}) => {
      const {left, top, width, height} = stage.getBoundingClientRect();
      const x = (((clientX - left) / width) * 2 - 1) * (width / height);
      const y = 1 - ((clientY - top) / height) * 2;
      // À son arrivée, elle ne traverse pas l'écran depuis nulle part.
      if (pose.mouseX > NOWHERE / 2) {
        pose.mouseX = x;
        pose.mouseY = y;
      }
      toX(x);
      toY(y);
    });
  }
}
