import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';

const root = new URL('../../', import.meta.url);
const abs = (p: string) => new URL(p, root);

/** Fichiers de texte sous un dossier ; un dossier absent (pas encore créé) est ignoré. */
function textFilesUnder(dir: string): string[] {
  const base = abs(dir);
  if (!existsSync(base)) return [];
  return readdirSync(base, {recursive: true})
    .map(String)
    .map((f) => join(dir, f))
    .filter((f) => statSync(abs(f)).isFile() && /\.(json|m?[jt]sx?|mdx?)$/.test(f));
}

// Pas le CSS, où « 400ms » est une durée.
const SCANNED = ['messages', 'scripts', 'src/content', 'src/lib', 'src/modules/case-study/studies'];
const files = [...SCANNED.flatMap(textFilesUnder), 'README.md'];

function filesMatching(pattern: RegExp): string[] {
  return files.filter((f) => pattern.test(readFileSync(abs(f), 'utf8')));
}

describe('affirmations non vérifiées', () => {
  it('ne sert ni CV, ni portrait, ni capture non validés', () => {
    const served = existsSync(abs('public'))
      ? readdirSync(abs('public'), {recursive: true}).map(String)
      : [];
    expect(served.filter((f) => /\.(pdf|txt|png|jpe?g|webp)$/i.test(f))).toEqual([]);
  });

  it('parcourt bien des fichiers', () => {
    expect(files).toContain(join('messages', 'en.json'));
    expect(files).toContain(join('src/lib', 'site.ts'));
  });

  const BANNED = [
    /99[.,]9 ?%/,
    /400 ?ms/,
    /50 ?M\$|\$ ?50/,
    /\b(40|98|100) ?%/,
    /Technology Architect/i,
    /GraphQL/i,
    /Commander/,
  ];
  it.each(BANNED)('%s n’apparaît nulle part', (pattern) => {
    expect(filesMatching(pattern)).toEqual([]);
  });
});
