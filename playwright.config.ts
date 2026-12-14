import {defineConfig, devices} from '@playwright/test';

// `npm run test:e2e` (scripts/e2e.mjs) construit le site, lance le serveur et
// donne son adresse. Seul, `npx playwright test` vise un serveur déjà lancé ou,
// avec PLAYWRIGHT_BASE_URL, un aperçu Vercel.
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', {open: 'never'}]] : 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    // Chrome headless n'a pas d'environnement de bureau dont déduire une
    // locale : sans ce réglage, il envoie systématiquement
    // "Accept-Language: en-US" (sur cette machine comme dans une CI Linux
    // sans locale configurée), ce qui fait échouer la négociation de
    // langue attendue par le premier test (racine -> /fr) indépendamment
    // de la plateforme. Fixer la locale du navigateur à fr-FR rend ce test
    // déterministe sans toucher au routage i18n lui-même.
    locale: 'fr-FR',
  },
  projects: [
    {
      name: 'chromium',
      use: {...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome'},
    },
  ],
});
