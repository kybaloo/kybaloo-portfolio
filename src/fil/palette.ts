/**
 * Couleurs de `globals.css` répétées pour ce que les variables CSS
 * n'atteignent pas : barre du navigateur, ruban servi en SVG. Seul endroit du
 * code où le faire, avec les images de partage ; `tokens.test.ts` vérifie que
 * les valeurs restent les mêmes.
 */
export const PALETTE = {
  background: '#101512',
  mint: '#6CC3A2',
  mintLight: '#9FE3C8',
  /** Cœur du ruban sur fond nuit : `--thread`, une menthe éteinte. */
  ribbonCore: '#3f8a70',
  threadBright: '#55a98a',
  ivory: '#E9E8E0',
  acid: '#D6FF58',
} as const;
