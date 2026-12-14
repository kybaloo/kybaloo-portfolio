import type {Locale} from '@/i18n/routing';

type Site = {
  name: string;
  role: Record<Locale, string>;
  location: string;
  github: string;
  linkedin: string;
  npm: string;
  email: string;
  /** CV à télécharger, un par langue. Le lien ne s'affiche que s'il est défini. */
  cv?: Record<Locale, string>;
};

export const SITE: Readonly<Site> = {
  name: 'Florentin Tchangai',
  role: {
    en: 'Software engineer and solution architect',
    fr: 'Ingénieur logiciel et architecte de solutions',
  },
  location: 'Lomé, Togo',
  github: 'https://github.com/kybaloo',
  linkedin: 'https://linkedin.com/in/kybaloo',
  npm: 'https://www.npmjs.com/~kybaloo',
  email: 'tchangaiflorentin6@gmail.com',
};

/** Pages du site, dans l'ordre de la barre. `key` est aussi la clé du libellé dans `nav`. */
export const NAV = [
  {href: '/', key: 'home'},
  {href: '/work', key: 'work'},
  {href: '/about', key: 'about'},
  {href: '/expertise', key: 'expertise'},
  {href: '/contact', key: 'contact'},
] as const;

/**
 * URL canonique. Sur Vercel, l'adresse du projet et non VERCEL_PROJECT_PRODUCTION_URL : celle-ci
 * donne le plus court des domaines rattachés, même quand il n'est plus enregistré. Avec un domaine
 * qui répond, définir NEXT_PUBLIC_SITE_URL. `||` et non `??` : copiée de `.env.example`, une
 * variable est vide plutôt qu'absente.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL ? 'https://kybaloo.vercel.app' : 'http://localhost:3000')
).replace(/\/$/, '');
