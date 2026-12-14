// Met les captures en scène : une page HTML par projet, photographiée en WebP.
//   npm run vitrines                  toutes les scènes
//   npm run vitrines -- djaiflow      une seule
// Une scène est rendue une fois par langue si elle contient un texte ou une capture traduits.
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import sharp from 'sharp';

const here = new URL('./', import.meta.url);
const out = new URL('../../src/content/captures/', import.meta.url);

/** Le ruban du site : chaque projet garde le sien. */
const {outputFiles} = await build({
  entryPoints: [fileURLToPath(new URL('../../src/fil/ribbon.ts', here))],
  bundle: true,
  format: 'esm',
  write: false,
});
const {ribbonSvg} = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`
);

function ribbon(attributes) {
  const read = (name) => attributes.match(new RegExp(`data-${name}="([^"]*)"`))?.[1];
  const svg = ribbonSvg(read('ruban'), {
    width: 1200,
    height: 800,
    threads: Number(read('fils') ?? 60),
    amplitude: Number(read('ampleur') ?? 0.3),
    tone: 'forest',
  });
  const ink = read('encre');
  const inked = ink ? svg.replace(/stroke="#[^"]+"/g, `stroke="${ink}"`) : svg;
  return `<div class="ruban" style="opacity: ${read('opacite') ?? 1}">${inked}</div>`;
}

/** Une grille de carreaux du vert éteint au vert vif : les mêmes teintes à chaque rendu. */
function tiles(size) {
  const [rows, columns] = size.split('x').map(Number);
  const tints = ['#202b24', '#234739', '#2c6b55', '#3f8a70', '#6cc3a2', '#9fe3c8'];
  return Array.from({length: rows * columns}, (_, i) => {
    const [row, column] = [Math.floor(i / columns), i % columns];
    const wave = Math.sin(column * 0.8 + row * 0.55) + Math.sin(column * 0.35 - row * 1.1);
    const tint = i === 4 * columns + 2 ? '#e2683c' : tints[Math.round(((wave + 2) / 4) * 5)];
    return `<i style="height: 42px; background: ${tint}"></i>`;
  }).join('');
}

const draw = (scene) =>
  scene
    .replace(/<i\s+(data-ruban[^>]*)><\/i>/g, (_, attributes) => ribbon(attributes))
    .replace(/(<div\s+data-carreaux="([^"]*)"[^>]*>)/g, (_, open, size) => open + tiles(size));

const pageOf = (
  scene,
  locale,
) => `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
<base href="${here}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=IBM+Plex+Mono&family=Inter:wght@400..700&family=Newsreader:ital,opsz,wght@1,72,300&display=block">
<link rel="stylesheet" href="vitrines.css"></head>
<body>${draw(scene)}</body></html>`;

const asked = process.argv.slice(2);
const names = readdirSync(new URL('scenes/', here))
  .map((file) => file.replace('.html', ''))
  .filter((name) => asked.length === 0 || asked.includes(name));

const browser = await chromium.launch({channel: 'chrome'});
const page = await browser.newPage({
  viewport: {width: 1200, height: 800},
  deviceScaleFactor: 2,
});
for (const name of names) {
  const scene = readFileSync(new URL(`scenes/${name}.html`, here), 'utf8');
  const translated = /\slang="/.test(scene);
  for (const locale of translated ? ['en', 'fr'] : ['en']) {
    // Depuis un fichier : une page `about:blank` n'a pas le droit de lire les captures.
    await page.goto(new URL('vide.html', here).href);
    await page.setContent(pageOf(scene, locale), {waitUntil: 'networkidle'});
    await page.evaluate(() => document.fonts.ready);
    const file = `${name}${translated ? `-${locale}` : ''}.webp`;
    const {size} = await sharp(await page.screenshot())
      .webp({quality: 82})
      .toFile(fileURLToPath(new URL(file, out)));
    console.log(`${file} : ${Math.round(size / 1024)} Ko`);
  }
}
await browser.close();
