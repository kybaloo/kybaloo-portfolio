export default {
  printWidth: 100,
  singleQuote: true,
  bracketSpacing: false,
  trailingComma: 'all',
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/styles/globals.css',
  overrides: [
    {
      // Les extraits d'un plan sont datés : sans cela, leurs classes seraient
      // triées selon le thème du jour et chaque changement de thème les casserait.
      files: 'docs/superpowers/**/*.md',
      options: {embeddedLanguageFormatting: 'off'},
    },
  ],
};
