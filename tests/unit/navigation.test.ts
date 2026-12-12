import {describe, expect, it} from 'vitest';
import {NAV} from '@/lib/site';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

describe('navigation', () => {
  it('liste les cinq pages dans l’ordre de la conception', () => {
    expect(NAV.map(({href}) => href)).toEqual(['/', '/work', '/about', '/expertise', '/contact']);
  });

  it('a un libellé par page dans chaque langue, et rien de plus', () => {
    const expected = ['menu', 'close', 'primaryLabel', ...NAV.map(({key}) => key)].sort();
    for (const {nav} of [en, fr]) expect(Object.keys(nav).sort()).toEqual(expected);
  });
});
