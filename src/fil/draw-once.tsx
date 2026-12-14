'use client';

import {useEffect, useRef, type CSSProperties, type ReactNode} from 'react';

/**
 * Délai, en ms, de toutes les animations posées sous `<DrawOnce>`. Passé ce temps, le dessin
 * se trace de lui-même : un script ou un observateur muet ne cache rien.
 */
const PATIENCE = 3000;

/**
 * Joue une seule fois, à sa première apparition, l'animation CSS de ce qu'il contient. La
 * feuille de style l'écrit sous `html.js` et hors mouvement réduit, avec `var(--patience)` pour
 * délai et `backwards` pour l'attendre caché. Ailleurs, tout est complet.
 */
export function DrawOnce({
  threshold,
  className,
  children,
}: {
  /** Part visible qui lance l'animation. */
  threshold: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Celles qui n'ont pas commencé : partie seule, une animation n'est pas rejouée.
    const waiting = ref
      .current!.getAnimations({subtree: true})
      .filter((animation) => animation.effect?.getComputedTiming().progress === 0);
    if (waiting.length === 0) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Cette première réponse prouve que l'observateur marche : on peut l'attendre.
        if (!entry!.isIntersecting) return waiting.forEach((animation) => animation.pause());
        observer.disconnect();
        for (const animation of waiting) {
          animation.currentTime = PATIENCE;
          animation.play();
        }
      },
      {threshold},
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [threshold]);

  return (
    <div ref={ref} className={className} style={{'--patience': `${PATIENCE}ms`} as CSSProperties}>
      {children}
    </div>
  );
}
