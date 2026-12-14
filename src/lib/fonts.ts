import {Archivo, IBM_Plex_Mono, Inter} from 'next/font/google';
import localFont from 'next/font/local';

// Les deux polices de titre sont en `block` : le titre reste invisible le temps
// du chargement, plutôt que de changer de largeur sous les yeux.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'block',
});

// Sous-ensemble latin de `family=Newsreader:ital,opsz,wght@1,72,300` (Google
// Fonts) : 24 Ko, contre 143 pour la police variable dont une seule coupe sert.
const newsreader = localFont({
  src: '../fonts/newsreader-affiche-300-italique.woff2',
  weight: '300',
  style: 'italic',
  variable: '--font-newsreader',
  display: 'block',
  adjustFontFallback: 'Times New Roman',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-plex',
  display: 'swap',
  preload: false,
});

/** Classes à poser sur <html> pour exposer les quatre familles en CSS. */
export const fontVariables = [archivo, newsreader, inter, plexMono]
  .map((font) => font.variable)
  .join(' ');
