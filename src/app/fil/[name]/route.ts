import {renderRibbonFile, ribbonFiles} from '@/fil/catalog';

// Tous les rubans sont écrits à la construction ; un nom inconnu répond 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return [...ribbonFiles().keys()].map((name) => ({name}));
}

export async function GET(_request: Request, {params}: {params: Promise<{name: string}>}) {
  const file = ribbonFiles().get((await params).name);
  if (!file) return new Response('Not found', {status: 404});
  return new Response(renderRibbonFile(file), {
    headers: {
      'Content-Type': 'image/svg+xml',
      // Une journée pour les navigateurs, un an pour le CDN, vidé à chaque déploiement.
      'Cache-Control': 'public, max-age=86400, s-maxage=31536000',
    },
  });
}
