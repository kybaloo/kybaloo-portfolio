'use client';

import {useSyncExternalStore} from 'react';
import {usePathname} from '@/i18n/navigation';

function subscribe(onChange: () => void) {
  addEventListener('scroll', onChange, {passive: true});
  addEventListener('resize', onChange);
  return () => {
    removeEventListener('scroll', onChange);
    removeEventListener('resize', onChange);
  };
}

/**
 * Vrai quand la barre doit se réduire au nom et à Menu : dès 48 px de
 * défilement, ou un quart d'écran sur l'accueil, dont le titre remplit l'écran.
 */
export function useCompact(): boolean {
  const isHome = usePathname() === '/';
  return useSyncExternalStore(
    subscribe,
    () => scrollY > (isHome ? innerHeight / 4 : 48),
    () => false,
  );
}
