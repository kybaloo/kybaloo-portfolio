'use client';

import type {ComponentProps} from 'react';
import {Link, usePathname} from '@/i18n/navigation';

/** Ce qu'un lien interne change quand il est dans le menu. */
export type InMenu = {
  /** Appelé à la place de la navigation quand le lien mène là où l'on est déjà. */
  onStay?: () => void;
  transitionTypes?: string[];
};

/** Valeur d'`aria-current` : la page elle-même, ou la section dont elle fait partie. */
export function sectionOf(pathname: string, href: string): 'page' | 'true' | undefined {
  if (pathname === href) return 'page';
  return href !== '/' && pathname.startsWith(`${href}/`) ? 'true' : undefined;
}

/** Lien de navigation : annonce et signale la page courante par `aria-current`. */
export function NavLink({href, onStay, ...props}: ComponentProps<typeof Link> & InMenu) {
  const current = sectionOf(usePathname(), String(href));
  return (
    <Link
      href={href}
      aria-current={current}
      onNavigate={(event) => {
        if (current !== 'page' || !onStay) return;
        event.preventDefault();
        onStay();
      }}
      {...props}
    />
  );
}
