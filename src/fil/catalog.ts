import 'server-only';
import {getProjects} from '@/content';
import {
  ribbonSvg,
  type RibbonOptions,
  ribbonShape,
  ribbonUrl,
  hasPhoneVariant,
  SHAPES,
  type RibbonLayer,
  type RibbonTone,
} from './ribbon';

export interface RibbonFile {
  name: string;
  tone: RibbonTone;
  layer?: RibbonLayer;
  phone: boolean;
  /** Texte dont dépend le dessin : changer le nom du fichier ne change pas le ruban. */
  seed: string;
}

/** Pages dont le pied porte son propre ruban de fin. */
const END_PAGES = ['work', 'about', 'expertise'];

const FIXED = [
  {name: 'accueil', seed: 'accueil'},
  {name: 'about', seed: 'Florentin Tchangai'},
  ...END_PAGES.map((page) => ({name: `fin-${page}`, seed: `fin ${page}`})),
];

/** Fin de nom qui appartient au schéma des fichiers : un identifiant ne peut pas la porter. */
const SCHEME_ENDINGS = /-(motif|suite|foret|tel|avant|arriere)$/;

/**
 * Les rubans connus, sans variantes. Pour en ajouter (les domaines, tâche 15),
 * ajouter une ligne ici : la route et ses pages statiques suivent.
 * Lève une erreur si deux noms se confondent : un nom écraserait l'autre en silence.
 */
export function ribbonNames(
  projects: {slug: string; name: string}[] = getProjects(),
): {name: string; seed: string}[] {
  for (const {slug} of projects) {
    if (slug.startsWith('fin-') || SCHEME_ENDINGS.test(slug)) {
      throw new Error(
        `Ruban : l’identifiant « ${slug} » empiète sur le schéma des noms de fichiers`,
      );
    }
  }
  const names = [
    ...FIXED,
    // Le nom du projet, pas son identifiant : c'est lui qui a servi aux maquettes.
    ...projects.flatMap(({slug, name}) => [
      {name: slug, seed: name},
      {name: `${slug}-motif`, seed: name},
      {name: `${slug}-suite`, seed: name},
    ]),
  ];
  const seen = new Set<string>();
  for (const {name} of names) {
    if (seen.has(name)) throw new Error(`Ruban : le nom « ${name} » est pris deux fois`);
    seen.add(name);
  }
  return names;
}

/** Chaque fichier servi : chaque ruban, dans les deux tons, entier ou en deux calques. */
export function ribbonFiles(): Map<string, RibbonFile> {
  const files = new Map<string, RibbonFile>();
  for (const {name, seed} of ribbonNames()) {
    for (const tone of ['night', 'forest'] as const) {
      for (const phone of hasPhoneVariant(name) ? [false, true] : [false]) {
        for (const layer of [undefined, 'back', 'front'] as const) {
          files.set(ribbonUrl(name, {tone, layer, phone}).replace(/^\/fil\//, ''), {
            name,
            tone,
            layer,
            phone,
            seed,
          });
        }
      }
    }
  }
  return files;
}

export function renderRibbonFile({name, tone, layer, phone, seed}: RibbonFile): string {
  const {phoneThreads, ...shape}: RibbonOptions & {phoneThreads?: number} =
    SHAPES[ribbonShape(name)];
  return ribbonSvg(seed, {
    ...shape,
    threads: phone && phoneThreads ? phoneThreads : shape.threads,
    tone,
    layer,
  });
}
