'use client';

import {Dialog as DialogPrimitive} from '@base-ui/react/dialog';
import {clsx} from 'cn/lite';
import {useLocale, useTranslations} from 'next-intl';
import {useEffect, useState, type CSSProperties, type MouseEvent} from 'react';
import {Button, buttonVariants} from '@/components/ui/button';
import {Dialog, DialogClose, DialogPortal, DialogTrigger} from '@/components/ui/dialog';
import {hasScrollbar, pageLock} from '@/components/ui/page-lock';
import {usePathname} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import {NAV, SITE} from '@/lib/site';
import {LanguageSwitch} from './language-switch';
import {NavLink, sectionOf} from './nav-link';
import styles from './site-menu.module.css';

type Menu = {
  /** `lifted` : la page a changé sous le rideau, qui se lève pour la découvrir. */
  phase: 'closed' | 'open' | 'lifted';
  /** Page d'où le menu a été ouvert : elle y reste en italique tant qu'il se lève. */
  page: string;
  /** Vrai si une barre de défilement prend de la place : il faut la lui garder. */
  scrollbar: boolean;
};

// Changer de langue remonte toute la page, barre comprise. Le nouveau menu
// commence alors ouvert, pour lever le rideau que l'ancien avait baissé.
let covering: Menu | null = null;

/** Bouton Menu et son panneau plein écran. */
export function SiteMenu() {
  const t = useTranslations('nav');
  const tLinks = useTranslations('links');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const [menu, setMenu] = useState<Menu>(
    covering ?? {phase: 'closed', page: pathname, scrollbar: false},
  );
  const {phase, page, scrollbar} = menu;
  const close = () => setMenu({...menu, phase: 'closed'});

  // Lien suivi ou bouton Retour : quitter la page referme le menu.
  if (phase === 'open' && page !== pathname) setMenu({...menu, phase: 'lifted'});

  const onOpenChange = (open: boolean) => {
    if (!open) return close();
    setMenu({phase: 'open', page: pathname, scrollbar: hasScrollbar()});
  };

  // Retour ou Suivant vers la même page : seuls le paramètre ou l'ancre changent, donc aucune
  // page n'arrive pour refermer le menu.
  useEffect(() => {
    if (phase !== 'open') return;
    const {pathname} = location;
    const onMove = () => {
      if (location.pathname === pathname) setMenu((menu) => ({...menu, phase: 'closed'}));
    };
    addEventListener('popstate', onMove);
    return () => removeEventListener('popstate', onMove);
  }, [phase]);

  useEffect(() => {
    if (!covering) return;
    const frame = requestAnimationFrame(() => setMenu((menu) => ({...menu, phase: 'lifted'})));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    covering = menu.phase === 'open' ? menu : null;
  }, [menu]);

  // La lecture reprend en haut de la nouvelle page, pas au bouton Menu.
  useEffect(() => {
    if (phase === 'lifted') document.getElementById('main')?.focus({preventScroll: true});
  }, [phase]);

  const inMenu = {
    onStay: close,
    // Le rideau fait le passage : `PageTransition` ignore ce type.
    transitionTypes: ['menu'],
  };
  const footLink = buttonVariants({variant: 'link'});

  // Dès qu'il se ferme, le panneau n'écoute plus : le second clic d'un double clic
  // déplacerait le focus ou changerait encore de page. Il garde ces clics pour lui,
  // sinon ils iraient à la page qu'il couvre encore.
  const ignoreWhenClosing = (event: MouseEvent) => {
    if (phase === 'open') return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    // `trap-focus` : le verrou du défilement est dans la feuille de style.
    <Dialog open={phase === 'open'} onOpenChange={onOpenChange} modal="trap-focus">
      {/* Sans JavaScript, il ne servirait à rien : le pied de page a les mêmes liens. */}
      <DialogTrigger
        render={
          <Button
            variant="ivory"
            size="sm"
            className="@max-[20rem]:ml-auto @max-[15rem]:px-[18px] noscript:hidden"
          />
        }
      >
        {t('menu')}
      </DialogTrigger>

      <DialogPortal>
        <DialogPrimitive.Popup
          aria-label={t('menu')}
          data-scrollbar={scrollbar || undefined}
          finalFocus={phase !== 'lifted'}
          onMouseDownCapture={ignoreWhenClosing}
          onClickCapture={ignoreWhenClosing}
          className={clsx(pageLock, styles.panel, phase === 'lifted' && styles.lifted, 'on-forest')}
        >
          <div className={styles.inner}>
            <div className={styles.top}>
              <span className={styles.name}>{SITE.name}</span>
              <DialogClose render={<Button variant="ivory" size="sm" />}>{t('close')}</DialogClose>
            </div>

            <nav aria-label={t('primaryLabel')} className={styles.nav}>
              <ul>
                {NAV.map(({href, key}, index) => (
                  <li key={href} style={{'--index': index} as CSSProperties}>
                    <NavLink href={href} aria-current={sectionOf(page, href)} {...inMenu}>
                      {t(key)}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className={styles.foot}>
              <a href={`mailto:${SITE.email}`} className={footLink}>
                {tLinks('email')}
              </a>
              <a href={SITE.linkedin} target="_blank" rel="noopener" className={footLink}>
                LinkedIn
              </a>
              <a href={SITE.github} target="_blank" rel="noopener" className={footLink}>
                GitHub
              </a>
              {SITE.cv && (
                <a href={SITE.cv[locale]} download className={footLink}>
                  {tLinks('cv')}
                </a>
              )}
              <span>{SITE.location}</span>
              <div className={styles.language}>
                <LanguageSwitch {...inMenu} />
              </div>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
