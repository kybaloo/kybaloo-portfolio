import {beforeEach, describe, expect, it, vi} from 'vitest';

const MINUTE = 60_000;

/** Une mémoire neuve par test. */
let allow: typeof import('@/modules/contact/rate-limit').allow;
let MAX_KEYS: number;
beforeEach(async () => {
  vi.resetModules();
  ({allow, MAX_KEYS} = await import('@/modules/contact/rate-limit'));
});

describe('allow', () => {
  it('laisse passer 5 messages par 10 minutes et par adresse', () => {
    for (let i = 0; i < 5; i++) expect(allow('a', i * MINUTE)).toBe(true);
    expect(allow('a', 5 * MINUTE)).toBe(false);
    expect(allow('b', 5 * MINUTE)).toBe(true);
  });

  it('rend une place dix minutes après chaque message, refus non comptés', () => {
    for (let i = 0; i < 5; i++) allow('a', i * MINUTE);
    expect(allow('a', 10 * MINUTE - 1)).toBe(false);
    expect(allow('a', 10 * MINUTE)).toBe(true);
    expect(allow('a', 10 * MINUTE)).toBe(false);
  });

  it('ne retient qu’un nombre borné d’adresses : la plus ancienne cède sa place', () => {
    for (let i = 0; i < 5; i++) allow('first', 0);
    for (let i = 1; i < MAX_KEYS; i++) allow(`a-${i}`, 1);
    expect(allow('first', 2)).toBe(false); // la voici la plus récente
    for (let i = 0; i < MAX_KEYS; i++) allow(`b-${i}`, 3);
    expect(allow('first', 4)).toBe(true);
  });
});
