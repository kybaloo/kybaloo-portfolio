import {describe, expect, it} from 'vitest';
import {LEGACY_REDIRECTS} from '@/lib/redirects';

describe('redirections des anciennes URLs', () => {
  const expected: Array<[string, string, boolean]> = [
    ['/about', '/en/about', true],
    ['/resume', '/en/about', true],
    ['/projects', '/en/work', true],
    ['/contact', '/en/contact', true],
    // Provisoire : deviendra /en/insights quand la section existera.
    // Temporaire (307) : une redirection permanente serait gardée par les navigateurs.
    ['/blog', '/en', false],
    ['/blog/:slug', '/en', false],
  ];

  it.each(expected)('redirige %s vers %s (permanent : %s)', (source, destination, permanent) => {
    const rule = LEGACY_REDIRECTS.find((r) => r.source === source);
    expect(rule, `règle manquante pour ${source}`).toBeDefined();
    expect(rule!.destination).toBe(destination);
    expect(rule!.permanent).toBe(permanent);
  });

  it('couvre les six anciennes URLs, sans doublon', () => {
    expect(LEGACY_REDIRECTS).toHaveLength(6);
    expect(new Set(LEGACY_REDIRECTS.map((r) => r.source)).size).toBe(6);
  });

  it('ne redirige pas /admin — il doit renvoyer 410', () => {
    expect(LEGACY_REDIRECTS.find((r) => r.source === '/admin')).toBeUndefined();
  });
});
