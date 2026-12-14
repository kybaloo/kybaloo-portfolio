import styles from './command.module.css';

/** Une commande annotée, une option par ligne. La première ligne porte son nom. */
export function Command({lines}: {lines: {code: string; note: string}[]}) {
  return (
    <div className={styles.command}>
      <ol className="mx-auto max-w-page px-gutter">
        {lines.map(({code, note}) => (
          <li key={code} className={styles.line}>
            <code>{code}</code>
            <span className={styles.note}>{note}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
