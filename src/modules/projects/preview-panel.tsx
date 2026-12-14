'use client';

import {Dialog as DialogPrimitive} from '@base-ui/react/dialog';
import {clsx} from 'cn/lite';
import {useTranslations} from 'next-intl';
import Image from 'next/image';
import {
  useEffect,
  useRef,
  useState,
  ViewTransition,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {Button, buttonVariants} from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import {hasScrollbar, pageLock} from '@/components/ui/page-lock';
import {RibbonImage} from '@/fil/ribbon-image';
import {Link} from '@/i18n/navigation';
import {hideCursorPeek} from './cursor-peek';
import type {Preview} from './preview';
import styles from './project-preview.module.css';
import {focusAfterPreview, usePreview} from './use-preview';
import {useSwipeToClose} from './use-swipe-to-close';

/** Le second clic d'un double clic sur une ligne tombe ici : il ne doit rien fermer ni suivre. */
const ignoreSecondClick = (event: MouseEvent) => {
  if (event.detail < 2) return;
  event.preventDefault();
  event.stopPropagation();
};

export function PreviewPanel({previews}: {previews: Preview[]}) {
  const {slug, close} = usePreview();
  const current = previews.find((preview) => preview.slug === slug);
  // Le dernier projet montré reste à l'écran le temps que le panneau se ferme.
  const [shown, setShown] = useState<{preview: Preview; scrollbar: boolean}>();
  if (current && current !== shown?.preview) {
    setShown({preview: current, scrollbar: hasScrollbar()});
  }
  const veil = useRef<HTMLDivElement>(null);
  const open = current !== undefined;

  return (
    // `trap-focus` : le verrou du défilement est dans la feuille de style.
    <Dialog
      open={open}
      modal="trap-focus"
      onOpenChange={(_, {reason, event}) => {
        const second = reason === 'outside-press' && (event as UIEvent).detail > 1;
        if (!second) close();
      }}
    >
      {shown && (
        <DialogPortal>
          {/* Cliqué pendant qu'il s'efface, le voile prendrait le focus que la ligne vient de
              retrouver. */}
          <DialogOverlay
            ref={veil}
            className={styles.veil}
            onMouseDown={(event) => event.preventDefault()}
          />
          <DialogPrimitive.Popup
            data-scrollbar={shown.scrollbar || undefined}
            finalFocus={() => focusAfterPreview(shown.preview.slug)}
            onClickCapture={ignoreSecondClick}
            className={clsx(pageLock, styles.sheet)}
          >
            <Sheet
              key={shown.preview.slug}
              preview={shown.preview}
              open={open}
              close={close}
              veil={veil}
            />
          </DialogPrimitive.Popup>
        </DialogPortal>
      )}
    </Dialog>
  );
}

interface SheetProps {
  preview: Preview;
  open: boolean;
  close: () => void;
  veil: RefObject<HTMLDivElement | null>;
}

function Sheet({preview, open, close, veil}: SheetProps) {
  const tNav = useTranslations('nav');
  const tCategories = useTranslations('categories');
  const t = useTranslations('preview');
  const handle = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const {slug, name, category, lead, facts, cover, study, live, source} = preview;

  useSwipeToClose({veil, handle, content}, open, close);
  // Le voile est maintenant devant la page : la souris ne peut plus rappeler l'image.
  useEffect(() => {
    hideCursorPeek();
  }, []);

  return (
    // Un seul élément, de la taille du panneau : c'est lui qui devient la couverture de l'étude.
    <ViewTransition name="couverture" share="etude" default="none">
      <div ref={content} data-preview-content className={styles.content}>
        <div className={styles.close}>
          <DialogClose render={<Button variant="ivory" size="sm" />}>{tNav('close')}</DialogClose>
        </div>

        <div ref={handle} className={styles.cover}>
          <span aria-hidden className={styles.grab} />
          {cover ? (
            <Image
              src={cover.src}
              width={cover.width}
              height={cover.height}
              alt={cover.alt}
              loading="eager"
              draggable={false}
              sizes="(max-width: 819px) 100vw, (max-width: 1226px) 62vw, 760px"
            />
          ) : (
            <RibbonImage name={`${slug}-motif`} loading="eager" className={styles.motif} />
          )}
        </div>

        <div className={styles.text}>
          <ViewTransition name="nom" share="etude" default="none">
            <DialogTitle className={styles.title}>{name}</DialogTitle>
          </ViewTransition>
          <p className={styles.category}>{tCategories(category)}</p>
          <DialogDescription className={styles.lead}>{lead}</DialogDescription>
          {cover?.illustration && <p className={styles.note}>{t('illustration')}</p>}

          {facts.length > 0 && (
            <dl className={styles.facts}>
              {facts.map(({key, text}) => (
                <div key={key}>
                  <dt>{t(key)}</dt>
                  <dd>
                    {Array.isArray(text) ? (
                      <ul>
                        {text.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      text
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {(study || live || source) && (
            <div className={styles.actions}>
              {study && (
                <Link
                  href={`/work/${slug}`}
                  transitionTypes={['etude']}
                  className={buttonVariants({className: 'py-3 text-center'})}
                >
                  {t('study')}
                </Link>
              )}
              {live && <OutLink href={live.url}>{live.label ?? t('live')}</OutLink>}
              {source && <OutLink href={source}>{t('source')}</OutLink>}
            </div>
          )}
        </div>
      </div>
    </ViewTransition>
  );
}

/** Lien vers un autre site. */
function OutLink({href, children}: {href: string; children: ReactNode}) {
  return (
    <a href={href} target="_blank" rel="noopener" className={buttonVariants({variant: 'link'})}>
      {children}
    </a>
  );
}
