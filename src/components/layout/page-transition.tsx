import {ViewTransition, type ReactNode} from 'react';

// `etude` : l'aperçu devient la couverture, la page ne se fond pas en plus.
// `menu` : le rideau du menu découvre déjà la page.
const PASSAGE = {etude: 'none', menu: 'none', default: 'page'};

/**
 * Passage d'une page à l'autre. À poser dans chaque `page.tsx`, jamais dans un
 * `layout` : celui-ci reste en place, et rien ne se déclencherait.
 */
export function PageTransition({children}: {children: ReactNode}) {
  return (
    <ViewTransition default="none" enter={PASSAGE} exit={PASSAGE}>
      {/* Un seul élément : autour de plusieurs, le navigateur crée autant de morceaux. */}
      <div data-passage="page">{children}</div>
    </ViewTransition>
  );
}
