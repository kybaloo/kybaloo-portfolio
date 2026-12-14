import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import {LEGACY_REDIRECTS} from './src/lib/redirects';

// Les messages sont analysés à la construction : le navigateur n'a pas à télécharger
// l'analyseur, 10 Ko compressés sur chaque page. `t.raw` n'est plus possible.
const withNextIntl = createNextIntlPlugin({
  requestConfig: './src/i18n/request.ts',
  experimental: {
    messages: {path: './messages', format: 'json', locales: 'infer', precompile: true},
  },
});

const securityHeaders = [
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'X-Frame-Options', value: 'SAMEORIGIN'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()'},
];

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Variables d'environnement de repli pour la compilation (notamment sur Vercel et CI)
  // lorsque les secrets Sanity ne sont pas encore définis dans les variables de projet.
  env: {
    NEXT_PUBLIC_SANITY_PROJECT_ID: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'ci000000',
    NEXT_PUBLIC_SANITY_DATASET: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
    SANITY_API_READ_TOKEN: process.env.SANITY_API_READ_TOKEN || 'ci-placeholder-token',
    // Pas de repli pour SANITY_REVALIDATE_SECRET : écrit ici, il serait public, et n'importe qui
    // pourrait signer un appel à /api/revalidate. Sans elle, la route répond « non configuré ».
  },

  // Le paquet `sanity` (et `@sanity/vision`) est un monolithe pensé pour un
  // bundle client unique : son export racine tire des hooks React (via
  // `swr`) même dans les chemins jamais exécutés côté serveur. Importé
  // depuis sanity.config.ts par un Server Component (studio/page.tsx),
  // Turbopack résout sinon ce paquet sous la condition `react-server`, où
  // `swr` n'expose plus l'export par défaut attendu — le build échoue avant
  // même d'atteindre le rendu. Le marquer externe fait résoudre ces paquets
  // en Node classique (condition `require`/`import`), qu'ils gèrent bien.
  serverExternalPackages: ['sanity', '@sanity/vision'],

  experimental: {
    // Sans src/app/layout.tsx (le groupe (site) sert de racine pour porter
    // <html lang> par locale), Next.js n'a pas de racine HTML à utiliser
    // pour les chemins qui échappent complètement au routage (notFound()
    // profond, ou aucune route ne correspond du tout) : il retombe sur une
    // coquille interne générique, sans lang ni style. Ce flag active
    // app/global-not-found.tsx comme racine dédiée à ce cas précis, sans
    // toucher au routage i18n ni au rendu statique de /fr et /en.
    globalNotFound: true,
  },

  async redirects() {
    return [...LEGACY_REDIRECTS];
  },

  async headers() {
    return [{source: '/:path*', headers: securityHeaders}];
  },
};

export default withNextIntl(nextConfig);
