'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';

/** Le tracé part quand le haut du schéma a franchi le tiers bas de l'écran. */
const START = '0px 0px -35% 0px';

/**
 * Fait tracer les liens d'un schéma à sa première apparition, par la feuille de style. Le
 * schéma est complet tant que l'observateur n'a pas dit qu'il est encore plus bas que l'écran :
 * un script absent ou un observateur muet ne cachent rien.
 */
export function Traced({children}: {children: ReactNode}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'waiting' | 'drawing'>();

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    let waiting = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (waiting) {
          if (!entry!.isIntersecting) return;
          setState('drawing');
        } else if (entry!.boundingClientRect.top >= innerHeight) {
          waiting = true;
          setState('waiting');
          return;
        }
        // Déjà à l'écran à l'arrivée, ou passé : il reste comme il est.
        observer.disconnect();
      },
      {rootMargin: START},
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  // Une fois tracé, plus aucune animation : changer de sens de lecture la rejouerait.
  useEffect(() => {
    if (state !== 'drawing') return;
    const lines = ref.current!.getAnimations({subtree: true});
    void Promise.allSettled(lines.map(({finished}) => finished)).then(() => setState(undefined));
  }, [state]);

  return (
    <div ref={ref} data-trace={state}>
      {children}
    </div>
  );
}
