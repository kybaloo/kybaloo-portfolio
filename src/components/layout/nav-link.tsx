'use client';

import type {ComponentProps} from 'react';
import {Link, usePathname} from '@/i18n/navigation';

/** Lien de navigation : annonce et signale la page courante par `aria-current`. */
export function NavLink({href, ...props}: ComponentProps<typeof Link>) {
  return <Link href={href} aria-current={usePathname() === href ? 'page' : undefined} {...props} />;
}
