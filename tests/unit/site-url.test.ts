import {afterEach, describe, expect, it, vi} from 'vitest';

async function siteUrlWith(env: Record<string, string>): Promise<string> {
  vi.resetModules();
  for (const name of ['NEXT_PUBLIC_SITE_URL', 'VERCEL', 'VERCEL_PROJECT_PRODUCTION_URL']) {
    vi.stubEnv(name, env[name] ?? '');
  }
  return (await import('@/lib/site')).siteUrl;
}

describe('adresse publique du site', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('sur Vercel, ne suit pas un domaine du projet qui n’est plus enregistré', async () => {
    // Vercel donne le plus court des domaines rattachés, même quand il ne répond plus.
    const vercel = {VERCEL: '1', VERCEL_PROJECT_PRODUCTION_URL: 'kybaloo.me'};
    expect(await siteUrlWith(vercel)).toBe('https://kybaloo.vercel.app');
  });

  it('préfère l’adresse choisie, sans barre finale', async () => {
    const chosen = {VERCEL: '1', NEXT_PUBLIC_SITE_URL: 'https://www.exemple.test/'};
    expect(await siteUrlWith(chosen)).toBe('https://www.exemple.test');
  });

  it('en local, celle du serveur de développement', async () => {
    expect(await siteUrlWith({})).toBe('http://localhost:3000');
  });
});
