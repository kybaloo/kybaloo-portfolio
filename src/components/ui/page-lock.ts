import styles from './page-lock.module.css';

/** Bloque le défilement de la page tant que le panneau qui la porte est ouvert. */
export const pageLock = styles.lock;

/**
 * Vrai si une barre de défilement prend de la place : le panneau doit la lui garder. Faux sur
 * le serveur, qui n'affiche aucun panneau.
 */
export const hasScrollbar = () =>
  typeof window !== 'undefined' && innerWidth > document.documentElement.clientWidth;
