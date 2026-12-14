import {cn} from 'cn';
import type {ReactNode} from 'react';
import styles from './facts.module.css';

/** Liste de faits d'une page : un libellé, une réponse, un filet. */
export function Facts({className, children}: {className?: string; children: ReactNode}) {
  return <dl className={cn(styles.facts, className)}>{children}</dl>;
}

export function Fact({label, children}: {label: string; children: ReactNode}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
