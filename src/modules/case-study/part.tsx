import {cn} from 'cn';
import type {ReactNode} from 'react';

/** Les parties d'une étude de cas, dans l'ordre du brief. */
export const PARTS = [
  'introduction',
  'context',
  'problem',
  'objectives',
  'role',
  'solution',
  'architecture',
  'decisions',
  'implementation',
  'tradeoffs',
  'results',
  'lessons',
  'related',
] as const;

/**
 * Une partie de l'étude, avec son titre (`h2`). Sans contenu vérifié, elle ne se pose pas.
 * L'introduction est la couverture : voir `Cover`.
 */
export function Part({
  id,
  className,
  children,
}: {
  id: (typeof PARTS)[number];
  className?: string;
  children: ReactNode;
}) {
  return (
    <section data-part={id} className={className}>
      {children}
    </section>
  );
}

/** La largeur de lecture du site, dans une partie ou autour d'elle. */
export function Wrap({className, children}: {className?: string; children: ReactNode}) {
  return <div className={cn('mx-auto max-w-page px-gutter', className)}>{children}</div>;
}
