// `next-env.d.ts` n'est pas versionné : sans cette ligne, `tsc` ne connaît pas
// les imports `.webp` sur une copie neuve du dépôt, celle de GitHub par exemple.
/// <reference types="next/image-types/global" />
import type {StaticImageData} from 'next/image';
import type {Locale} from '@/i18n/routing';

export type Localized<T = string> = Record<Locale, T>;

/** Un brouillon n'apparaît jamais en production : voir `draftsVisible`. */
export type Status = 'published' | 'draft';

/** Catégories du brief, dans l'ordre des filtres. */
export const CATEGORIES = [
  'finance',
  'platforms',
  'software',
  'infrastructure',
  'data',
  'transformation',
] as const;
export type CategoryId = (typeof CATEGORIES)[number];

export type DomainId = 'strategy' | 'architecture' | 'software' | 'data' | 'infrastructure';

export interface Project {
  slug: string;
  name: string;
  status: Status;
  /** Rang sur l'accueil. Absent : le projet n'y est pas. */
  featured?: number;
  category: CategoryId;
  tagline: Localized;
  lead: Localized;
  /** Le cadre : professionnel, client, personnel ou preuve de concept. Exigé pour publier. */
  context?: Localized;
  problem?: Localized;
  solution?: Localized;
  role?: Localized;
  contributions?: Localized<string[]>;
  stack: string[];
  /**
   * Mise en scène faite par `npm run vitrines`, importée et jamais dans `public/`. Sans elle,
   * le projet montre son motif de fils. `illustration` : un dessin aux données fictives, et non
   * une capture ; la page le dit.
   */
  cover?: {image: Localized<StaticImageData>; alt: Localized; illustration?: true};
  links: {live?: {url: string; label?: Localized}; source?: string};
}

export interface Job {
  company: string;
  status: Status;
  /** Mois de début, '2024-11'. */
  from: `${number}-${number}`;
  /** Mois de fin. Absent : poste en cours. */
  to?: `${number}-${number}`;
  role: Localized;
  facts: Localized<string[]>;
}

export interface Domain {
  id: DomainId;
  name: Localized;
  /** Phrase de l'accueil. */
  line: Localized;
  problem: Localized;
  action: Localized;
  tools: Localized<string[]>;
  /**
   * Où je l'ai fait. Chaque exemple désigne un projet par son `slug` ou un poste
   * par le nom exact de son entreprise : s'il est en brouillon, l'exemple est masqué.
   */
  seen: {project?: string; company?: string; text?: Localized}[];
}

export interface Education {
  status: Status;
  /** « Master », « Licence », « Formations » : le libellé de la ligne. */
  kind: Localized;
  title: Localized;
}
