import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {createFrameGuard} from './guard';
import {createRibbon, type RibbonPose, type RibbonSize} from './renderer';
import {BEATS, createStory} from './timeline';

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

let registered = false;

/** ScrollTrigger écoute toute la page, et tourne même sans scène : il s'arrête avec elle. */
function listenToScroll() {
  if (registered) ScrollTrigger.enable();
  else gsap.registerPlugin(ScrollTrigger);
  registered = true;
  // La scène se remesure elle-même. Sans ce réglage, il remonte la page tout en haut puis
  // la redescend, à chaque fin de chargement et à chaque changement de taille.
  ScrollTrigger.config({autoRefreshEvents: 'none'});
  return () => ScrollTrigger.disable();
}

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

/**
 * Fait vivre la scène d'accueil, et dessine sa première image avant de rendre la main.
 * Renvoie de quoi tout défaire. Si l'appareil ne sait pas la dessiner, lève une erreur
 * et laisse la page comme elle l'a trouvée.
 */
export function mountHomeScene(track: HTMLElement): () => void {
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

  const ribbon = createRibbon(stage, phone.matches ? SIZES.phone : SIZES.desktop);
  undo.add(ribbon.destroy);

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
    undo.add(listenToScroll());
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
    const trigger = ScrollTrigger.create({
      animation: story,
      trigger: track,
      start: 'top top',
      end: () => `+=${track.offsetHeight - stage.offsetHeight}`,
      scrub: phone.matches ? 0.4 : 0.6,
    });
    /** Finit le lissage : le récit est tout de suite là où en est la page. */
    const catchUp = () => trigger.getTween().progress(1);
    // GSAP remettrait sa première mesure à l'image suivante, et tout ce qui suit la lit.
    trigger.refresh();
    catchUp();

    /** Amène la page à cette part du récit, de 0 à 1. */
    const go = (share: number) => {
      scrollTo({top: trigger.start + share * (trigger.end - trigger.start), behavior: 'instant'});
      ScrollTrigger.update();
      catchUp();
    };

    // Le clavier atteint un lien d'un temps caché : la scène y va, sans lissage, pour que
    // le focus se voie. À la souris, le lien cliqué est déjà là.
    const reveal = (focused: Element | null) => {
      const name = focused?.closest<HTMLElement>('[data-scene]')?.dataset.scene;
      if (name !== 'pocket' && name !== 'domains') return;
      const {from, to, at} = BEATS[name];
      const hidden = story.time() < from || story.time() > to;
      if (hidden && focused!.matches(':focus-visible')) go(at / story.duration());
    };
    listen<FocusEvent>(stage, 'focusin', ({target}) => reveal(target as Element));
    reveal(document.activeElement);

    // Le ruban naît avec le titre. Qui revient plus bas dans le récit le trouve déjà là.
    if (trigger.progress > 0.25) pose.birth = 1;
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
    // Quand l'écran tourne, le navigateur déplace la page avant que la scène ne se remesure :
    // la place d'avant est retenue, celle-là non.
    let place = 0;
    const keepPlace = () => {
      if (!resized()) place = (scrollY - trigger.start) / (trigger.end - trigger.start);
    };
    keepPlace();
    listen(window, 'scroll', keepPlace);

    const resizer = new ResizeObserver(() => {
      if (!resized()) return;
      measure();
      trigger.refresh();
      if (place > 0 && place <= 1) go(place);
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
