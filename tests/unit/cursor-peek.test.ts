import {expect, it, vi} from 'vitest';
import {hideCursorPeek} from '@/modules/projects/cursor-peek';

// Rien ne l'appelle encore : le site ne la contient pas, et le test du navigateur envoie
// lui-même cet événement. Une vraie ouverture remplacera les deux.
it('hideCursorPeek envoie l’événement que l’image attend', () => {
  const sent = vi.fn<(event: Event) => boolean>();
  vi.stubGlobal('dispatchEvent', sent);
  hideCursorPeek();
  vi.unstubAllGlobals();
  expect(sent.mock.calls.map(([{type}]) => type)).toEqual(['cursor-peek:hide']);
});
