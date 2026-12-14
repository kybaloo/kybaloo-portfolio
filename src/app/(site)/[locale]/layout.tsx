import type {Metadata, Viewport} from 'next';
import {hasLocale} from 'next-intl';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {VisualEditing} from 'next-sanity/visual-editing';
import {draftMode} from 'next/headers';
import {notFound} from 'next/navigation';
import {SiteFrame} from '@/components/layout/site-frame';
import {draftsVisible} from '@/content';
import {PALETTE} from '@/fil/palette';
import {routing} from '@/i18n/routing';
import {fontVariables} from '@/lib/fonts';
import {JsFlag} from '@/lib/js-flag';
import {SITE, siteUrl} from '@/lib/site';
import {SanityLive} from '@/sanity/lib/live';
import '@/styles/globals.css';

export const viewport: Viewport = {themeColor: PALETTE.background, colorScheme: 'dark'};

// Toute autre valeur est une adresse inconnue (/foo.txt, une page absente) :
// Next.js sert alors `global-not-found.tsx`. Le réglage vaut pour toutes les
// pages de ce dossier. Un `notFound()` levé ici ou dans une page répondrait bien
// 404, mais avec un corps vide tant que JavaScript n'a pas pris la main.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

/** Ce que toutes les pages partagent. Le reste vient de `pageMetadata`, page par page. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;

  const t = await getTranslations({locale, namespace: 'meta'});

  return {
    metadataBase: new URL(siteUrl),
    // Pour les pages qu'il contient ; l'accueil, au même niveau, écrit son titre en entier.
    title: {default: SITE.name, template: t('template')},
    authors: [{name: SITE.name, url: siteUrl}],
    creator: SITE.name,
    // Un aperçu montre les brouillons : aucun moteur ne doit le garder.
    ...(draftsVisible(process.env) && {robots: {index: false, follow: false}}),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  // Jamais vrai, puisque `dynamicParams` refuse déjà les autres valeurs. Next.js
  // type le paramètre en `string` : ce test en fait une `Locale` pour TypeScript.
  if (!hasLocale(routing.locales, locale)) notFound();

  // Indispensable pour que les pages restent rendues statiquement.
  setRequestLocale(locale);

  const {isEnabled: isDraft} = await draftMode();

  return (
    // `JsFlag` ajoute des classes à `<html>` avant que React n'arrive.
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <JsFlag />
      </head>
      <body id="top" className="flex min-h-svh flex-col">
        <SiteFrame>{children}</SiteFrame>
        {isDraft && (
          <>
            {/*
              `SanityLive` ouvre sa connexion au montage, quelle que soit la
              valeur de `includeDrafts` : ce prop ne filtre que le contenu
              des événements reçus, pas l'établissement de la connexion elle-
              même (voir node_modules/next-sanity/dist/SanityLive.js). Le
              monter inconditionnellement enverrait donc une requête vers
              l'API Sanity et chargerait son bundle client pour chaque
              visiteur anonyme, alors que le site est statique et revalidé
              par webhook — la mise à jour en direct ne sert qu'à la
              prévisualisation.
            */}
            <SanityLive includeDrafts />
            <VisualEditing />
          </>
        )}
      </body>
    </html>
  );
}
