'use client';

import {useLayoutEffect} from 'react';
import {routing} from '@/i18n/routing';

/**
 * Ce que la page retient de sa scène d'accueil. Sur `window`, et non sur `<html>` : changer
 * de langue fait recréer `<html>` par React, sans ses classes.
 */
export interface SceneFlag {
  /** La page est immobile et complète : la classe `scene-off` est posée. */
  off: boolean;
  /** Elle n'est pas arrivée, ou l'appareil ne sait pas la dessiner : plus d'essai. */
  failed: boolean;
  /** Passe de la page animée à la page immobile, ou l'inverse, sans déplacer le lecteur. */
  setOff(off: boolean): void;
  fail(): void;
  /** Laisse 4 s à la scène pour dessiner. Sans effet si le délai court déjà. */
  wait(): void;
  /** Elle a dessiné, ou plus personne ne l'attend. */
  settle(): void;
}

declare global {
  interface Window {
    homeScene?: SceneFlag;
  }
}

const HOMES = routing.locales.map((locale) => `/${locale}`);

/**
 * `js` : JavaScript est là, la scène d'accueil réserve sa hauteur.
 * `scene-off` : elle n'aura pas lieu, la page reste immobile et complète.
 *
 * Écrite telle quelle dans la page : elle ne peut rien appeler d'extérieur. Le délai part
 * d'ici, et non du composant de la scène : si aucun fichier n'arrive, aucun composant ne
 * s'exécute, et quatre écrans resteraient vides.
 */
function flag(homes: string[]) {
  const {classList} = document.documentElement;
  classList.add('js');
  if (window.homeScene) {
    classList.toggle('scene-off', window.homeScene.off);
    return;
  }

  const delay = 4000;
  let timer: number | undefined;
  let wasHidden = false;

  const scene: SceneFlag = {
    off: false,
    failed: false,
    setOff(off) {
      if (off === scene.off) return;
      scene.off = off;
      const track = document.querySelector('[data-scene="track"]');
      const before = track?.getBoundingClientRect();
      document.documentElement.classList.toggle('scene-off', off);
      if (!track || !before) return;
      // Plus bas que la scène, le lecteur garde son texte sous les yeux. Dans la scène, il
      // garde sa place dans le récit.
      const after = track.getBoundingClientRect();
      const share = Math.min(1, Math.max(0, -before.top / (before.height - innerHeight)));
      const bottom =
        before.bottom < innerHeight
          ? before.bottom
          : innerHeight + (1 - share) * (after.height - innerHeight);
      scrollBy({top: after.bottom - bottom, behavior: 'instant'});
    },
    fail() {
      scene.failed = true;
      scene.settle();
      scene.setOff(true);
    },
    wait() {
      timer ??= window.setTimeout(check, delay);
    },
    settle() {
      window.clearTimeout(timer);
      timer = undefined;
    },
  };

  // Caché, un onglet ne charge pas tout et n'affiche rien : le délai repart quand on y revient.
  document.addEventListener('visibilitychange', () => (wasHidden = true));
  function check() {
    timer = undefined;
    if (document.hidden || wasHidden) {
      wasHidden = document.hidden;
      scene.wait();
    } else {
      scene.fail();
    }
  }

  window.homeScene = scene;
  // Économie de données : la page est immobile tout de suite, sans attendre les scripts.
  const {connection} = navigator as Navigator & {connection?: {saveData?: boolean}};
  if (connection?.saveData) scene.setOff(true);
  else if (homes.includes(location.pathname.replace(/\/$/, ''))) scene.wait();
}

/**
 * À poser dans `<head>`. Le script s'exécute avant le premier affichage ; après un
 * changement de langue, l'effet remet les classes, toujours avant l'affichage.
 */
export function JsFlag() {
  useLayoutEffect(() => flag(HOMES), []);

  return (
    <script
      // Créé dans le navigateur, un script ne s'exécute pas, et React le signale.
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{__html: `(${flag})(${JSON.stringify(HOMES)})`}}
    />
  );
}
