/**
 * Construit et teste le site deux fois : avec les brouillons, puis tel que le
 * public le verra. « @public » dans le titre d'un test le range dans la seconde
 * passe, et dans elle seule.
 *
 *   npm run test:e2e                      les deux passes
 *   npm run test:e2e -- home -g "titre"   la première seulement, filtrée
 *
 * Pour rejouer un seul test « @public » : `npm run build`, `npm start`, puis
 * `npx playwright test -g "titre"`.
 */
import {spawn} from 'node:child_process';
import {once} from 'node:events';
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
    args: ['--grep-invert', '@public', ...filters],
  },
  // '0' et non une variable absente : `.env.local` pourrait la définir.
  {label: 'Version publique', drafts: '0', args: ['--grep', '@public']},
];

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

async function play({label, drafts, args}) {
  const port = await freePort();
  const url = `http://localhost:${port}`;
  const env = {
    SHOW_DRAFTS: drafts,
    PLAYWRIGHT_BASE_URL: url,
    // Lu par le serveur et par les tests : sans lui, ceux du mode brouillon sont sautés.
    SANITY_PREVIEW_SECRET: process.env.SANITY_PREVIEW_SECRET ?? 'secret-factice-pour-les-tests',
  };

  console.log(`\n[e2e] ${label} : construction`);
  const built = await exitCode(start(NEXT, ['build'], env));
  if (built !== 0) return built;

  console.log(`\n[e2e] ${label} : tests sur ${url}`);
  const server = start(NEXT, ['start', '-p', port], env, ['ignore', 'ignore', 'inherit']);
  try {
    await answers(server, `${url}/robots.txt`);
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
