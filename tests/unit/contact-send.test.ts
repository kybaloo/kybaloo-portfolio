import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

// `server-only` refuse de se charger hors de Next.js (voir sanity-env.test.ts).
vi.mock('server-only', () => ({}));

const request = vi.hoisted(() => ({address: ''}));
vi.mock('next/headers', () => ({
  headers: async () => new Headers({'x-forwarded-for': request.address}),
}));

const {submitContact} = await import('@/modules/contact/actions');
const {isContactConfigured} = await import('@/modules/contact/send');

const idle = {status: 'idle'} as const;
const form = (change: Record<string, string> = {}) => {
  const data = new FormData();
  const values = {name: 'Ada', email: 'ada@example.com', subject: 'Hi', message: 'Hello'};
  for (const [name, value] of Object.entries({...values, ...change})) data.set(name, value);
  return data;
};

const fetchMock = vi.fn<typeof fetch>();
const accepted = () => new Response('{"id":"x"}', {status: 200});
const body = (call = 0) => JSON.parse(String(fetchMock.mock.calls[call]![1]!.body));
const log = vi.spyOn(console, 'error').mockImplementation(() => {});
let visitors = 0;

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => accepted());
  log.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('RESEND_API_KEY', 'cle-factice');
  vi.stubEnv('CONTACT_TO', 'owner@example.com');
  vi.stubEnv('CONTACT_FROM', '');
  vi.stubEnv('RESEND_API_URL', '');
  // Une adresse par test : la limite de fréquence ne les relie pas.
  request.address = `198.51.100.${++visitors}`;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('submitContact', () => {
  it('rend les erreurs et le texte saisi, sans rien envoyer', async () => {
    expect(await submitContact(idle, form({email: 'a@b'}))).toEqual({
      status: 'invalid',
      errors: {email: 'email'},
      values: {name: 'Ada', email: 'a@b', subject: 'Hi', message: 'Hello'},
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('dit « sent » quand Resend accepte, après un seul appel en texte brut', async () => {
    const message = '<b>Hello</b>';
    expect(await submitContact(idle, form({message, to: 'eve@example.com'}))).toEqual({
      status: 'sent',
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.resend.com/emails');
    expect(body()).toMatchObject({
      reply_to: 'ada@example.com',
      to: [process.env.CONTACT_TO],
      subject: 'Hi',
    });
    expect(body().text).toContain(message);
    expect(body()).not.toHaveProperty('html');
  });

  it.each([
    ['refuse', () => Promise.resolve(new Response('{}', {status: 403}))],
    ['ne répond pas à temps', () => Promise.reject(new DOMException('', 'TimeoutError'))],
  ])('dit « failed » et garde le texte quand Resend %s', async (_, answer) => {
    fetchMock.mockImplementation(answer);
    expect(await submitContact(idle, form())).toEqual({
      status: 'failed',
      reason: 'unavailable',
      values: {name: 'Ada', email: 'ada@example.com', subject: 'Hi', message: 'Hello'},
    });
    // Le journal dit ce qui n'a pas marché, jamais qui écrivait ni quoi.
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls.flat().join(' ')).not.toMatch(/ada|hi\b|hello/i);
  });

  it.each(['RESEND_API_KEY', 'CONTACT_TO'])('sans %s, échoue sans rien envoyer', async (name) => {
    vi.stubEnv(name, undefined);
    expect(isContactConfigured()).toBe(false);
    expect((await submitContact(idle, form())).status).toBe('failed');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('répond « sent » au champ piège rempli, sans rien envoyer', async () => {
    expect(await submitContact(idle, form({website: 'http://spam'}))).toEqual({status: 'sent'});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('arrête le sixième message d’une même adresse', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await submitContact(idle, form())).status).toBe('sent');
    }
    expect(await submitContact(idle, form())).toMatchObject({
      status: 'failed',
      reason: 'too-many',
      values: {message: 'Hello'},
    });
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('ne croit pas une adresse ajoutée par le visiteur devant la vraie', async () => {
    const real = request.address;
    for (let i = 0; i < 5; i++) {
      request.address = `203.0.113.${i}, ${real}`;
      await submitContact(idle, form());
    }
    request.address = `203.0.113.99, ${real}`;
    expect(await submitContact(idle, form())).toMatchObject({reason: 'too-many'});
  });

  it('donne la même clé au même message : un second essai n’arrive pas deux fois', async () => {
    await submitContact(idle, form());
    await submitContact(idle, form());
    await submitContact(idle, form({message: 'Other'}));
    const keys = fetchMock.mock.calls.map(([, init]) =>
      new Headers(init!.headers).get('idempotency-key'),
    );
    expect(keys[0]).toMatch(/^.{1,256}$/);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});
