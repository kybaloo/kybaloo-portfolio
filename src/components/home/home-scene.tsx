'use client';

import {useLayoutEffect, useRef, type ReactNode} from 'react';

/** Un morceau de texte : des capitales sans jambage occupent 0,72 cadratin, centrées. */
const CAPITAL = 0.36;

/** Vrai si la page animée se lit : rien ne se touche, et chaque temps tient dans l'écran. */
function fits(track: HTMLElement): boolean {
  const root = document.documentElement;
  const part = (name: string) => track.querySelector<HTMLElement>(`[data-scene="${name}"]`)!;
  const wasOff = root.classList.contains('scene-off');
  root.classList.remove('scene-off');

  const stage = part('stage').getBoundingClientRect();
  // `offset…` : la place des lignes sans les déplacements que la scène leur donne.
  const lines = [...track.querySelectorAll<HTMLElement>('[data-line]')].map((line) => {
    const middle = line.offsetTop + line.offsetHeight / 2;
    const half = parseFloat(getComputedStyle(line).fontSize) * CAPITAL;
    return {
      left: line.offsetLeft,
      right: line.offsetLeft + line.offsetWidth,
      top: middle - half,
      bottom: middle + half,
    };
  });
  // Les lignes de la phrase, et non sa boîte, plus large qu'elles.
  const phrase = document.createRange();
  phrase.selectNodeContents(part('pocket').querySelector('p')!);
  const pocket = [
    ...phrase.getClientRects(),
    ...[...part('pocket').querySelectorAll('a')].map((link) => link.getBoundingClientRect()),
  ];
  const touching = pocket.some((box) =>
    lines.some(
      (line) =>
        box.left - stage.left < line.right &&
        box.right - stage.left > line.left &&
        box.top - stage.top < line.bottom &&
        box.bottom - stage.top > line.top,
    ),
  );
  const tooTall = ['beyond', 'domains'].some((name) => {
    const {scrollHeight, clientHeight} = part(name);
    return scrollHeight > clientHeight + 1;
  });

  root.classList.toggle('scene-off', wasOff);
  return !touching && !tooTall;
}

/** Le visiteur a demandé à son navigateur d'économiser les données. Inconnu de Safari et Firefox. */
const savesData = () =>
  (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData === true;

/** Les lignes du titre ont fini de paraître, et l'image qui les montre est passée. */
async function titleShown(track: HTMLElement) {
  const lines = [...track.querySelectorAll('[data-outline]')];
  await Promise.allSettled(
    lines.flatMap((line) => line.getAnimations()).map(({finished}) => finished),
  );
  await new Promise((resolve) => setTimeout(resolve));
}

/**
 * La scène est déjà venue pendant cette visite. Elle revient alors d'une traite : en attendant,
 * un retour au milieu du récit montrerait le début.
 */
let seen = false;

/** Une scène demandée. `unmount` existe dès qu'elle a dessiné. */
interface Run {
  unmount?: () => void;
}

/** Charge la scène au bon moment, l'arrête quand elle ne convient plus. */
function runScene(track: HTMLElement): () => void {
  const flag = window.homeScene!;
  const stage = track.querySelector<HTMLElement>('[data-scene="stage"]')!;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let current: Run | undefined;

  const stop = () => {
    current?.unmount?.();
    current = undefined;
    flag.settle();
  };

  /** Le visiteur garde une page complète, sans message ; la raison n'aide qu'à développer. */
  const giveUp = (scene: Run, reason: unknown) => {
    if (current !== scene) return;
    if (process.env.NODE_ENV === 'development') console.warn('Scène d’accueil :', reason);
    flag.fail();
  };

  const start = async () => {
    if (current) return;
    const scene: Run = {};
    current = scene;
    flag.wait();
    try {
      // Le titre d'abord : la scène mesure ses lettres, et ne doit pas retarder son affichage.
      await document.fonts.ready;
      if (!seen) await titleShown(track);
      if (current !== scene || flag.failed) return;
      const {mountHomeScene} = await import('@/fil/scene/mount');
      if (current !== scene || flag.failed) return;
      refit();
      if (current !== scene) return;
      const wanted = () => current === scene && !flag.failed;
      scene.unmount = await mountHomeScene(track, {
        wanted,
        atOnce: seen,
        onFailure: (reason) => giveUp(scene, reason),
      });
      if (!scene.unmount) return;
      seen = true;
      flag.settle();
    } catch (reason) {
      giveUp(scene, reason);
    }
  };

  /** Anime la page si le visiteur le veut, réglages compris, et si tout y tient. */
  const refit = () => {
    if (flag.failed) return;
    const on = motion.matches && !savesData() && fits(track);
    if (!on) stop();
    flag.setOff(!on);
    if (on) void start();
  };

  // La hauteur de la scène est celle de l'écran, barre d'adresse exclue : elle ne bouge pas
  // pendant le défilement d'un téléphone.
  const sizeNow = () => `${innerWidth} ${stage.offsetHeight}`;
  let size = '';
  const onResize = () => {
    if (sizeNow() === size) return;
    refit();
    size = sizeNow();
  };

  onResize();
  // Les lettres de secours, plus larges, peuvent faire refuser une page où les vraies tiennent.
  let here = true;
  if (!current) void document.fonts.ready.then(() => here && refit());
  addEventListener('resize', onResize);
  motion.addEventListener('change', refit);
  return () => {
    here = false;
    removeEventListener('resize', onResize);
    motion.removeEventListener('change', refit);
    stop();
  };
}

/** La piste de la scène : son contenu vient du serveur, son mouvement arrive après lui. */
export function HomeScene({className, children}: {className?: string; children: ReactNode}) {
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => runScene(track.current!), []);

  return (
    <div ref={track} data-scene="track" className={className}>
      {children}
    </div>
  );
}
