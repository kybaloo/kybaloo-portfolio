import {describe, expect, it} from 'vitest';
import {routing} from '@/i18n/routing';
import fr from '../../messages/fr.json';
import en from '../../messages/en.json';

describe('routage i18n', () => {
  it('sert l’anglais par défaut et toujours avec préfixe', () => {
    expect(routing.locales).toEqual(['en', 'fr']);
    expect(routing.defaultLocale).toBe('en');
    // `localePrefix` accepte la forme courte ou l'objet `{mode}` : on
    // normalise pour ne pas dépendre de ce que `defineRouting` conserve.
    const localePrefix = routing.localePrefix;
    const prefix =
      localePrefix == null
        ? undefined
        : typeof localePrefix === 'string'
          ? localePrefix
          : localePrefix.mode;
    expect(prefix).toBe('always');
  });

  it('garde les mêmes chemins dans les deux langues (aucun pathnames)', () => {
    expect('pathnames' in routing && routing.pathnames).toBeFalsy();
  });
});

describe('messages', () => {
  /** Aplatit un objet imbriqué en paires [chemin pointé, valeur]. */
  function entries(value: unknown, prefix = ''): Array<[string, string]> {
    if (typeof value !== 'object' || value === null) return [[prefix, String(value)]];
    return Object.entries(value).flatMap(([k, v]) => entries(v, prefix ? `${prefix}.${k}` : k));
  }

  it('expose exactement les mêmes clés en français et en anglais', () => {
    const keys = (o: unknown) =>
      entries(o)
        .map(([k]) => k)
        .sort();
    expect(keys(fr)).toEqual(keys(en));
  });

  it('ne garde pas de clé de navigation sans usage', () => {
    expect('writing' in en.nav).toBe(false);
    expect('writing' in fr.nav).toBe(false);
  });

  it('ne laisse aucune valeur vide dans les deux langues', () => {
    for (const messages of [fr, en]) {
      expect(entries(messages).filter(([, v]) => v.trim() === '')).toEqual([]);
    }
  });
});
