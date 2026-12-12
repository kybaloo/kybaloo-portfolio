// Importé par un composant client, ce module enverrait les brouillons au navigateur.
import 'server-only';
import {routing} from '@/i18n/routing';
import {JOBS} from './career';
import {DOMAINS} from './domains';
import {PROJECTS} from './projects';
import {
  CATEGORIES,
  type CategoryId,
  type Domain,
  type Job,
  type Project,
  type Status,
} from './types';
import {contentErrors} from './validate';

const errors = contentErrors(PROJECTS);
if (errors.length > 0) throw new Error(`Contenu à corriger :\n${errors.join('\n')}`);

/** Vrai en développement, sur un aperçu Vercel ou avec `SHOW_DRAFTS=1`. Jamais en production. */
export function draftsVisible(env: NodeJS.ProcessEnv): boolean {
  if (env.VERCEL_ENV === 'production') return false;
  return env.NODE_ENV !== 'production' || env.VERCEL_ENV === 'preview' || env.SHOW_DRAFTS === '1';
}

const isVisible = ({status}: {status: Status}) =>
  status === 'published' || draftsVisible(process.env);

export function getProjects(): Project[] {
  return PROJECTS.filter(isVisible);
}

/** Les projets de l'accueil, selon leur rang. */
export function getFeaturedProjects(): Project[] {
  return getProjects()
    .filter(({featured}) => featured !== undefined)
    .sort((a, b) => a.featured! - b.featured!);
}

export function getProject(slug: string): Project | undefined {
  return getProjects().find((project) => project.slug === slug);
}

/** Le projet qui suit, en boucle ; aucun si le projet est inconnu ou seul. */
export function getNextProject(slug: string): Project | undefined {
  const projects = getProjects();
  const index = projects.findIndex((project) => project.slug === slug);
  if (index === -1 || projects.length === 1) return undefined;
  return projects[(index + 1) % projects.length];
}

/** Les catégories qui ont au moins un projet. */
export function getCategories(): CategoryId[] {
  const used = new Set(getProjects().map(({category}) => category));
  return CATEGORIES.filter((category) => used.has(category));
}

/** Du poste le plus récent au plus ancien. À dates égales, l'ordre du fichier est gardé. */
export function getCareer(): Job[] {
  return JOBS.filter(isVisible).sort((a, b) => b.from.localeCompare(a.from));
}

/** Les cinq domaines, sans les exemples qui citent un projet ou une entreprise en brouillon. */
export function getDomains(): Domain[] {
  const hidden = [
    ...PROJECTS.filter((project) => !isVisible(project)).map(({name}) => name),
    ...JOBS.filter((job) => !isVisible(job)).map(({company}) => company),
  ];
  const isShown = ({project, text}: Domain['seen'][number]) =>
    (!project || getProject(project)) &&
    !hidden.some((name) => routing.locales.some((locale) => text?.[locale].includes(name)));

  return DOMAINS.map((domain) => ({...domain, seen: domain.seen.filter(isShown)}));
}
