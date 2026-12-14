export type Redirect = {source: string; destination: string; permanent: boolean};

/**
 * Anciennes URLs du site pré-refonte. Elles sont déjà indexées : les
 * supprimer sans redirection ferait perdre le référencement acquis.
 * `permanent: true` fait émettre un 308, `false` un 307. Next conserve la
 * chaîne de requête de l'ancienne URL.
 *
 * `/admin` est absent volontairement : la ressource est supprimée, pas
 * déplacée, elle répond 410.
 */
export const LEGACY_REDIRECTS: readonly Redirect[] = [
  {source: '/about', destination: '/en/about', permanent: true},
  {source: '/resume', destination: '/en/about', permanent: true},
  {source: '/projects', destination: '/en/work', permanent: true},
  {source: '/contact', destination: '/en/contact', permanent: true},
  // Provisoire : deviendra /en/insights quand la section existera. Temporaire,
  // car une redirection permanente serait gardée en mémoire par les navigateurs.
  {source: '/blog', destination: '/en', permanent: false},
  {source: '/blog/:slug', destination: '/en', permanent: false},
] as const;
