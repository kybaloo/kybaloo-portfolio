/**
 * Construit et teste le site deux fois : avec les brouillons, puis tel que le
 * public le verra. « @public » dans le titre d'un test le range dans la seconde
 * passe, et dans elle seule. Aucun message ne part : la première passe écrit à un
 * faux Resend, lancé ici, et la seconde n'a pas de formulaire.
 *
 *   npm run test:e2e                      les deux passes
 *   npm run test:e2e -- home -g "titre"   la première seulement, filtrée
 *
 * Pour rejouer un seul test « @public » : `npm run build`, `npm start`, puis
 * `npx playwright test -g "titre"`.
 */
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer as createHttpServer} from 'node:http';
import {createServer} from 'node:net';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const NEXT = fileURLToPath(import.meta.resolve('next/dist/bin/next'));
const PLAYWRIGHT = fileURLToPath(import.meta.resolve('@playwright/test/cli'));

const filters = process.argv.slice(2);
const PASSES = [
  {
    label: 'Avec brouillons',
    drafts: '1',
    contact: true,
    args: ['--grep-invert', '@public', ...filters],
  },
  // '0' et non une variable absente : `.env.local` pourrait la définir.
  {label: 'Version publique', drafts: '0', args: ['--grep', '@public']},
];

/** Sans valeur, et non absentes : `.env.local` pourrait porter les vraies. */
const NO_CONTACT = {RESEND_API_KEY: '', CONTACT_TO: '', CONTACT_FROM: '', RESEND_API_URL: ''};

const running = new Set();

/** Lance un outil sans passer par un terminal, pour pouvoir l'arrêter à coup sûr. */
function start(script, args, env, stdio = 'inherit') {
  const child = spawn(process.execPath, [script, ...args], {env: {...process.env, ...env}, stdio});
  running.add(child);
  child.once('exit', () => running.delete(child));
  return child;
}

/** SIGKILL : sur un arrêt poli, Next.js attend la fin des connexions ouvertes. */
const stop = (child) => child.kill('SIGKILL');

async function exitCode(child) {
  const [code] = await once(child, 'exit');
  return code ?? 1;
}

async function freePort() {
  const probe = createServer().listen(0);
  await once(probe, 'listening');
  const {port} = probe.address();
  probe.close();
  await once(probe, 'close');
  return String(port);
}

/**
 * Faux Resend, sur cette machine seulement. Il retient les messages reçus, que `GET` rend aux
 * tests. Un mot du sujet règle sa réponse : REFUSE, MUET (il ne répond jamais) ou LENT.
 */
async function fakeResend() {
  const received = [];
  const server = createHttpServer(async (request, response) => {
    response.setHeader('Content-Type', 'application/json');
    if (request.method !== 'POST') return response.end(JSON.stringify(received));

    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const message = JSON.parse(Buffer.concat(chunks).toString());
    received.push(message);
    if (message.subject.endsWith('MUET')) return;
    if (message.subject.endsWith('LENT')) await sleep(1_000);
    if (message.subject.endsWith('REFUSE')) response.statusCode = 403;
    response.end('{"id":"essai"}');
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  server.unref(); // il n'empêche pas le programme de finir
  return `http://127.0.0.1:${server.address().port}`;
}

async function answers(server, url) {
  const deadline = Date.now() + 60_000;
  while (running.has(server) && Date.now() < deadline) {
    try {
      await fetch(url, {signal: AbortSignal.timeout(5_000)});
      return;
    } catch {
      await sleep(200);
    }
  }
  throw new Error(`Le serveur de test ne répond pas sur ${url}`);
}

/**
 * Fait convertir d'avance les images des pages. `next start` ne finit parfois jamais celle qu'un
 * test abandonne en changeant de page : son adresse ne répond plus, et les tests suivants non plus.
 */
async function convertImages(url) {
  const read = async (path) => (await fetch(`${url}${path}`)).text();
  const pages = [...(await read('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, page]) => new URL(page).pathname)
    .filter((path) => path.startsWith('/en'));
  const images = new Set();
  for (const path of pages) {
    for (const [image] of (await read(path)).matchAll(/\/_next\/image\?[^"\s]+/g)) {
      images.add(image.replaceAll('&amp;', '&'));
    }
  }
  // Le format dépend de ce que le navigateur accepte : ici, ce que demande Chrome.
  const headers = {Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'};
  for (const image of images) await (await fetch(`${url}${image}`, {headers})).arrayBuffer();
  console.log(`[e2e] ${images.size} images converties`);
}

async function play({label, drafts, contact, args}) {
  const port = await freePort();
  const url = `http://localhost:${port}`;
  const env = {
    SHOW_DRAFTS: drafts,
    PLAYWRIGHT_BASE_URL: url,
    // Lu par le serveur et par les tests : sans lui, ceux du mode brouillon sont sautés.
    SANITY_PREVIEW_SECRET: process.env.SANITY_PREVIEW_SECRET ?? 'secret-factice-pour-les-tests',
    ...NO_CONTACT,
    // Lu à la construction par la page, puis par le serveur et par les tests.
    ...(contact && {
      RESEND_API_KEY: 'cle-factice',
      CONTACT_TO: 'contact@example.com',
      RESEND_API_URL: await fakeResend(),
    }),
  };

  console.log(`\n[e2e] ${label} : construction`);
  const built = await exitCode(start(NEXT, ['build'], env));
  if (built !== 0) return built;

  console.log(`\n[e2e] ${label} : tests sur ${url}`);
  const server = start(NEXT, ['start', '-p', port], env, ['ignore', 'ignore', 'inherit']);
  try {
    await answers(server, `${url}/robots.txt`);
    await convertImages(url);
    return await exitCode(start(PLAYWRIGHT, ['test', ...args], env));
  } finally {
    if (running.has(server)) {
      stop(server);
      // La construction suivante réécrit `.next`, que ce serveur tient encore.
      await once(server, 'exit');
    }
  }
}

for (const [signal, code] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
  ['SIGHUP', 129],
]) {
  process.on(signal, () => {
    running.forEach(stop);
    process.exit(code);
  });
}

// Comme `&&` dans `verify` : la première passe en échec arrête tout, et son
// rapport n'est pas écrasé par la suivante.
for (const pass of filters.length > 0 ? PASSES.slice(0, 1) : PASSES) {
  const code = await play(pass);
  if (code !== 0) {
    console.error(`\n[e2e] ${pass.label} : échec`);
    process.exit(code);
  }
}
console.log(
  filters.length > 0
    ? '\n[e2e] Tests filtrés réussis. La version publique n’a pas été testée.'
    : '\n[e2e] Les deux versions passent.',
);
