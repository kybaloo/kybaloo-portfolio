'use client';

import {useLayoutEffect} from 'react';

/**
 * `js` : JavaScript est là, la scène d'accueil peut réserver sa hauteur.
 * `scene-off` : elle ne démarrera pas, la page reste immobile et complète.
 *
 * Tâche 9 : retirer `scene-off` d'ici. La scène la posera elle-même en cas d'échec.
 */
const FLAGS = ['js', 'scene-off'];

const flag = (root: HTMLElement) => root.classList.add(...FLAGS);

/**
 * À poser dans `<head>`. Le script s'exécute avant le premier affichage ; changer
 * de langue fait recréer `<html>` par React, sans ses classes ni ses scripts :
 * l'effet les remet, toujours avant l'affichage.
 */
export function JsFlag() {
  useLayoutEffect(() => flag(document.documentElement), []);

  return (
    <script
      // Créé dans le navigateur, un script ne s'exécute pas, et React le signale.
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{
        __html: `document.documentElement.classList.add(${FLAGS.map((name) => JSON.stringify(name)).join()})`,
      }}
    />
  );
}
