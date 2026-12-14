import 'server-only';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {hasLocale} from 'next-intl';
import {ImageResponse} from 'next/og';
import type {CSSProperties} from 'react';
import {PALETTE} from '@/fil/palette';
import {ribbonSvg, type RibbonLayer} from '@/fil/ribbon';
import {routing, type Locale} from '@/i18n/routing';
import {posterEms} from '@/modules/case-study/poster';
import {SITE} from './site';

// Ce que chaque `opengraph-image.tsx` exporte tel quel. `alt` ne peut pas changer avec la
// langue sans perdre le rendu à la construction : il donne le nom, écrit sur chaque image, et
// le titre de la page accompagne toujours l'image.
export const alt = SITE.name;
export const size = {width: 1200, height: 630};
export const contentType = 'image/png';
export const generateStaticParams = () => routing.locales.map((locale) => ({locale}));

/** Couleurs de `globals.css` absentes de `PALETTE` ; `tokens.test.ts` les compare. */
export const SHARE_COLORS = {forest: '#1F5140', muted: '#A2ADA5', threadDeep: '#2C6B55'};

const MARGIN = 64;
/** Hauteur du ruban : il s'arrête au-dessus de la signature. */
const RIBBON_HEIGHT = 540;
/** Hauteur du titre, seul ou suivi d'une phrase. */
const TITLE_HEIGHT = {alone: 440, withCaption: 250};
/** Largeur d'un mot en italique, comparée au même mot en Archivo. */
const SERIF_WIDTH = 0.88;

/** Les fils du mot tissé, du plus large au plus fin, en cadratins. Voir `WovenWord`. */
const THREADS = [
  [0.17, SHARE_COLORS.threadDeep],
  [0.158, PALETTE.background],
  [0.122, PALETTE.ribbonCore],
  [0.11, PALETTE.background],
  [0.076, PALETTE.threadBright],
  [0.064, PALETTE.background],
  [0.034, PALETTE.mint],
  [0.022, PALETTE.background],
  [0, PALETTE.ivory],
] as const;

interface ShareImage {
  locale: Locale;
  /** Les lignes du titre. Le mot en italique s'écrit dans `<em>`, comme dans les messages. */
  lines: string[];
  /** Décalage de chaque ligne, en cadratins : l'escalier de la page. */
  steps?: number[];
  /** Texte dont naît le ruban : celui de la page, quand elle en a un. */
  seed: string;
  /** Phrase en italique sous le titre. */
  caption?: string;
  /** Comme la couverture d'un projet : fond forêt, nom écrit tel quel. */
  cover?: boolean;
  /** Tisse le mot en italique, comme sur l'accueil. */
  woven?: boolean;
  /** Le nom est déjà sur l'image : la signature ne garde que le métier. */
  named?: boolean;
}

/** Coupes fixes, car `ImageResponse` ne lit pas les polices variables. Lues sur le serveur. */
async function loadFonts() {
  const read = (file: string) => readFile(join(process.cwd(), 'src/fonts', file));
  const [archivo, newsreader] = await Promise.all([
    read('archivo-affiche-800.ttf'),
    read('newsreader-affiche-300.ttf'),
  ]);
  return [
    {name: 'Archivo', data: archivo, weight: 800 as const, style: 'normal' as const},
    {name: 'Newsreader', data: newsreader, weight: 300 as const, style: 'italic' as const},
  ];
}

/** « in <em>mind?</em> » : les morceaux d'une ligne, l'italique à part. */
const runsOf = (line: string) =>
  line
    .split(/(<em>.*?<\/em>)/)
    .filter(Boolean)
    .map((run) => ({text: run.replace(/<\/?em>/g, ''), serif: run.startsWith('<em>')}));

/** Largeur estimée d'une ligne, en cadratins. Un accent n'élargit pas sa lettre. */
const emsOf = (line: string) =>
  runsOf(line)
    .map(({text, serif}) => {
      const letters = text.normalize('NFD').replace(/\p{M}/gu, '');
      return posterEms(letters) * (serif ? SERIF_WIDTH : 1);
    })
    .reduce((sum, width) => sum + width);

const SERIF: CSSProperties = {fontFamily: 'Newsreader', fontStyle: 'italic'};

/**
 * Image de partage d'une page : son titre en escalier, traversé par son ruban. Le moteur de
 * rendu n'a ni grille ni `z-index` : ce qui est écrit après passe devant.
 */
export async function shareImage({
  locale,
  lines,
  steps = lines.map((_, index) => index * 0.9),
  seed,
  caption,
  cover = false,
  woven = false,
  named = false,
}: ShareImage): Promise<Response> {
  // Next.js ignore `dynamicParams` pour ces images, et le proxy laisse passer une adresse qui
  // contient un point : chaque langue inventée dessinerait et garderait une image de plus.
  if (!hasLocale(routing.locales, locale)) return new Response('Not found', {status: 404});

  const title = cover ? lines : lines.map((line) => upperCase(line));
  const leading = locale === 'fr' ? 0.99 : 0.88; // en français, la place des accents
  const height = caption ? TITLE_HEIGHT.withCaption : TITLE_HEIGHT.alone;
  const fontSize = Math.floor(
    Math.min(
      height / (title.length * leading),
      ...title.map((line, index) => (size.width - 2 * MARGIN) / (steps[index]! + emsOf(line))),
    ),
  );

  const ribbon = (layer: RibbonLayer) => {
    const box = {width: size.width, height: RIBBON_HEIGHT};
    const svg = ribbonSvg(seed, {...box, tone: cover ? 'forest' : 'night', layer});
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt=""
        src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`}
        {...box}
        style={{position: 'absolute', top: 0, left: 0}}
      />
    );
  };

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: size.width,
        height: size.height,
        padding: `0 ${MARGIN}px 44px`,
        backgroundColor: cover ? SHARE_COLORS.forest : PALETTE.background,
        color: PALETTE.ivory,
        fontFamily: 'Archivo',
      }}
    >
      {ribbon('back')}
      <div style={{flexGrow: 1}} />
      <div style={{display: 'flex', flexDirection: 'column', fontSize, lineHeight: leading}}>
        {title.map((line, index) => (
          <div
            key={line}
            style={{
              display: 'flex',
              marginLeft: steps[index]! * fontSize,
              letterSpacing: '-0.035em',
              whiteSpace: 'pre',
            }}
          >
            {runsOf(line).map(({text, serif}) => (
              <Run key={text} serif={serif} fontSize={fontSize} cover={cover} woven={woven}>
                {text}
              </Run>
            ))}
          </div>
        ))}
      </div>
      {ribbon('front')}
      {caption && (
        <div
          style={{
            ...SERIF,
            maxWidth: 860,
            marginTop: 26,
            marginLeft: 170,
            fontSize: 66,
            lineHeight: 1.02,
            letterSpacing: '-0.02em',
            textWrap: 'balance',
          }}
        >
          {caption}
        </div>
      )}
      <div style={{flexGrow: 1}} />
      <div style={{display: 'flex', fontSize: 27, letterSpacing: '-0.01em'}}>
        {!named && <span style={{marginRight: 16}}>{SITE.name}</span>}
        <span style={{color: cover ? PALETTE.mintLight : SHARE_COLORS.muted}}>
          {SITE.role[locale]}
        </span>
      </div>
    </div>,
    {...size, fonts: await loadFonts()},
  );
}

/** En capitales, sauf l'italique. */
const upperCase = (line: string) =>
  runsOf(line)
    .map(({text, serif}) => (serif ? `<em>${text}</em>` : text.toUpperCase()))
    .join('');

function Run({
  children,
  serif,
  fontSize,
  cover,
  woven,
}: {
  children: string;
  serif: boolean;
  fontSize: number;
  cover: boolean;
  woven: boolean;
}) {
  if (!serif) return <span>{children}</span>;

  const style = {
    ...SERIF,
    fontSize: fontSize * 1.12,
    letterSpacing: '-0.04em',
    color: cover ? PALETTE.ivory : PALETTE.mint,
  };
  if (!woven) return <span style={style}>{children}</span>;
  return (
    <div style={{...style, display: 'flex', position: 'relative'}}>
      {THREADS.map(([width, color], index) => (
        <span
          key={width}
          style={{
            // Le premier tient la place du mot, les autres se posent dessus.
            ...(index > 0 && {position: 'absolute', top: 0, left: 0}),
            color,
            WebkitTextStroke: `${width * style.fontSize}px ${color}`,
          }}
        >
          {children}
        </span>
      ))}
    </div>
  );
}
