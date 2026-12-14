import type {CSSProperties} from 'react';
import styles from './woven-word.module.css';

/**
 * Quatre fils concentriques, du plus large au plus fin. Chacun est un contour de
 * couleur que le contour suivant, couleur du fond, vient évider.
 */
const THREADS = [
  [0.17, '--thread-deep'],
  [0.158, '--background'],
  [0.122, '--thread'],
  [0.11, '--background'],
  [0.076, '--thread-bright'],
  [0.064, '--background'],
  [0.034, '--primary'],
  [0.022, '--background'],
  [0, '--foreground'],
] as const;

/** Le mot accentué du titre d'accueil, et lui seul : des lettres que le fil dessine. */
export function WovenWord({children}: {children: string}) {
  return (
    <em className={styles.word}>
      <span className={styles.baseline}>
        <svg className={styles.threads}>
          {THREADS.map(([width, color]) => (
            <text
              key={width}
              style={
                {
                  '--thread-width': `${width}em`,
                  '--thread-color': `var(${color})`,
                } as CSSProperties
              }
            >
              {children}
            </text>
          ))}
        </svg>
      </span>
      <span className={styles.space}>{children}</span>
    </em>
  );
}
