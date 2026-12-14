'use client';

import {usePathname} from 'next/navigation';
import {useLayoutEffect} from 'react';

/**
 * Un lien d'ancre (« Explore my work », « Aller au contenu ») ajoute à l'historique une entrée
 * que Next.js ne reconnaît pas. Y revenir changerait l'adresse sans changer la page, et sans
 * fermer l'aperçu ouvert entre-temps. Cette entrée lui est donc confiée dès qu'elle apparaît.
 */
export function AnchorHistory() {
  // Celui de Next.js, pas de `@/i18n/navigation` : à comparer à l'adresse, langue comprise.
  const shown = usePathname();

  // Dès l'affichage : `useEffect` attendrait la fin du passage, et Retour peut venir avant.
  useLayoutEffect(() => {
    // Le navigateur envoie aussi `popstate` quand un lien d'ancre est suivi.
    const adopt = () => {
      if (history.state !== null) return;
      // Next.js remplace `replaceState` : l'appeler suffit pour qu'il enregistre l'entrée, avec
      // la page affichée.
      if (location.pathname === shown) history.replaceState(null, '', location.href);
      // Lien suivi avant que React ait la main, retrouvé depuis une autre page : seule l'adresse
      // dit encore laquelle montrer.
      else location.reload();
    };
    addEventListener('popstate', adopt);
    return () => removeEventListener('popstate', adopt);
  }, [shown]);

  return null;
}
