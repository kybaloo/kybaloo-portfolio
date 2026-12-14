import {defineConfig} from 'vitest/config';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // next-intl importe « next/navigation » sans extension, que Node refuse.
    server: {deps: {inline: ['next-intl']}},
  },
  resolve: {
    alias: {'@': fileURLToPath(new URL('./src', import.meta.url))},
  },
});
