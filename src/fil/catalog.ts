import 'server-only';
import {getProjects} from '@/content';
import {
  ribbonSvg,
  ribbonShape,
  ribbonUrl,
  SHAPES,
  type RibbonLayer,
  type RibbonTone,
} from './ribbon';

export interface RibbonFile {
  name: string;
  tone: RibbonTone;
  layer?: RibbonLayer;
  /** Texte dont dépend le dessin : changer le nom du fichier ne change pas le ruban. */
  seed: string;
}

/** Pages dont le pied porte son propre ruban de fin. */
const END_PAGES = ['work', 'about', 'expertise'];

/**
 * Les rubans connus, sans variantes. Pour en ajouter (les domaines, tâche 15),
 * ajouter une ligne ici : la route et ses pages statiques suivent.
 */
function ribbonNames(): {name: string; seed: string}[] {
  return [
    {name: 'accueil', seed: 'accueil'},
    {name: 'about', seed: 'Florentin Tchangai'},
    ...END_PAGES.map((page) => ({name: `fin-${page}`, seed: `fin ${page}`})),
    // Le nom du projet, pas son identifiant : c'est lui qui a servi aux maquettes.
    ...getProjects().flatMap(({slug, name}) => [
      {name: slug, seed: name},
      {name: `${slug}-motif`, seed: name},
    ]),
  ];
}

/** Chaque fichier servi : chaque ruban, dans les deux tons, entier ou en deux calques. */
export function ribbonFiles(): Map<string, RibbonFile> {
  const files = new Map<string, RibbonFile>();
  for (const {name, seed} of ribbonNames()) {
    for (const tone of ['night', 'forest'] as const) {
      for (const layer of [undefined, 'back', 'front'] as const) {
        files.set(ribbonUrl(name, {tone, layer}).replace(/^\/fil\//, ''), {
          name,
          tone,
          layer,
          seed,
        });
      }
    }
  }
  return files;
}

export function renderRibbonFile({name, tone, layer, seed}: RibbonFile): string {
  return ribbonSvg(seed, {
    ...SHAPES[ribbonShape(name)],
    tone,
    frontOnly: layer === 'front',
    backOnly: layer === 'back',
  });
}
