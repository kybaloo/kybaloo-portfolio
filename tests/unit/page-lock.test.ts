import {expect, it} from 'vitest';
import {hasScrollbar} from '@/components/ui/page-lock';

// Une page rendue à la demande ouvre l'aperçu dès le serveur, où il n'y a pas de fenêtre.
it('hasScrollbar répond aussi sur le serveur', () => {
  expect(typeof window).toBe('undefined');
  expect(hasScrollbar()).toBe(false);
});
