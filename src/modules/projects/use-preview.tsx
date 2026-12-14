'use client';

import {useSearchParams} from 'next/navigation';
import type {ComponentProps} from 'react';
import {Link} from '@/i18n/navigation';

const PARAM = 'preview';

/** Retour demandé, pas encore arrivé : un second geste reculerait d'une page de trop. */
let leaving = false;

/** Le dernier lien suivi vers un aperçu : une page peut citer deux fois le même projet. */
let opener: HTMLElement | null = null;

/** L'adresse de la page avec cet aperçu, sans ancre, ou sans aucun aperçu. Le reste ne change pas. */
function addressWith(slug: string | null): string {
  const {origin, pathname, search, hash} = location;
  const params = new URLSearchParams(search);
  if (slug === null) params.delete(PARAM);
  else params.set(PARAM, slug);
  const query = params.toString();
  return `${origin}${pathname}${query && `?${query}`}${slug === null ? hash : ''}`;
}

const shownSlug = () => new URLSearchParams(location.search).get(PARAM);

function openPreview(slug: string) {
  // Second clic d'un double clic : une seule entrée dans l'historique.
  if (shownSlug() === slug) return;
  const address = addressWith(slug);
  // La page d'où l'on part perd son ancre : y revenir ramènerait le lecteur à l'ancre, et non
  // à la ligne. Directement au navigateur : pour Next.js, la page n'a pas changé.
  if (location.hash) {
    const {pathname, search} = location;
    History.prototype.replaceState.call(history, history.state, '', pathname + search);
  }
  history.pushState({preview: true}, '', address);
}

function closePreview() {
  if (leaving || shownSlug() === null) return;
  // Venu d'un lien partagé ou d'un changement de langue, revenir en arrière quitterait la page.
  if (!history.state?.preview) return history.replaceState(null, '', addressWith(null));

  leaving = true;
  const arrived = () => {
    leaving = false;
    clearTimeout(late);
  };
  addEventListener('popstate', arrived, {once: true});
  // Si le navigateur abandonne ce retour, Fermer doit encore répondre.
  const late = setTimeout(arrived, 1000);
  history.back();
}

/** L'aperçu vit dans l'adresse. À lire dans un `<Suspense>`, sinon la page devient dynamique. */
export function usePreview() {
  return {slug: useSearchParams().get(PARAM), open: openPreview, close: closePreview};
}

/**
 * À qui rendre le focus quand l'aperçu se ferme : le lien suivi, sinon la ligne du projet ou,
 * si un filtre la cache, ce que la page désigne par `data-preview-fallback`. Le focus donné à
 * un élément caché se perd.
 */
export function focusAfterPreview(slug: string): HTMLElement | null {
  if (opener?.dataset.preview === slug && opener.getClientRects().length > 0) return opener;
  const visible = (selector: string) =>
    [...document.querySelectorAll<HTMLElement>(selector)].find(
      (el) => el.getClientRects().length > 0,
    );
  return (
    visible(`a[data-preview="${CSS.escape(slug)}"]`) ?? visible('[data-preview-fallback]') ?? null
  );
}

/**
 * Lien vers l'étude de cas, qu'un simple clic ouvre en aperçu. Nouvel onglet, clic du milieu
 * ou page sans JavaScript : c'est un lien comme un autre. Il n'emploie pas `usePreview`, qui
 * ferait disparaître l'index du HTML construit.
 */
export function PreviewLink({
  slug,
  ...props
}: {slug: string} & Omit<ComponentProps<typeof Link>, 'href' | 'onClick' | 'onNavigate'>) {
  return (
    <Link
      href={`/work/${slug}`}
      data-preview={slug}
      aria-haspopup="dialog"
      onClick={(event) => {
        opener = event.currentTarget;
      }}
      onNavigate={(event) => {
        event.preventDefault();
        openPreview(slug);
      }}
      {...props}
    />
  );
}
