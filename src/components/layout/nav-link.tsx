'use client';

import type {ComponentProps} from 'react';
import {Link, usePathname} from '@/i18n/navigation';

/** Ce qu'un lien interne change quand il est dans le menu. */
export type InMenu = {
  /** Appelé à la place de la navigation quand le lien mène là où l'on est déjà. */
  onStay?: () => void;
  transitionTypes?: string[];
};

/** Lien de navigation : annonce et signale la page courante par `aria-current`. */
export function NavLink({href, onStay, ...props}: ComponentProps<typeof Link> & InMenu) {
  const current = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      onNavigate={(event) => {
        if (!current || !onStay) return;
        event.preventDefault();
        onStay();
      }}
      {...props}
    />
  );
}
