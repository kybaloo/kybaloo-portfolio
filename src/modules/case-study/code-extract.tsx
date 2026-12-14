import {cn} from 'cn';
import styles from './code-extract.module.css';

export interface Passage {
  /** Recopié du fichier, sans le retrait commun à ses lignes. */
  code: string;
  /** Ce qu'il faut y voir. */
  key: string;
}

/** Passages d'un vrai fichier, séparés par un filet. Une longue ligne se fait défiler. */
export function CodeExtract({
  file,
  passages,
  className,
}: {
  file: string;
  passages: Passage[];
  className?: string;
}) {
  return (
    // Au clavier, il faut pouvoir s'y poser pour le faire défiler.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div role="region" aria-label={file} tabIndex={0} className={cn(styles.extract, className)}>
      {passages.map(({code, key}) => {
        const at = code.indexOf(key);
        return (
          <pre key={code}>
            <code>
              <Muted text={code.slice(0, at)} />
              <b>{key}</b>
              {code.slice(at + key.length)}
            </code>
          </pre>
        );
      })}
    </div>
  );
}

/** Un commentaire en tête de passage est plus discret que le code. */
function Muted({text}: {text: string}) {
  const [, comment = '', rest] = /^(\/\/[^\n]*)?([^]*)$/.exec(text)!;
  return (
    <>
      {comment && <i>{comment}</i>}
      {rest}
    </>
  );
}
