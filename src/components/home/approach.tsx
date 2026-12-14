import {cn} from 'cn';
import {useTranslations} from 'next-intl';
import styles from './approach.module.css';
import run from './run.module.css';

const STEPS = ['understand', 'define', 'design', 'build', 'improve'] as const;

/** La méthode en cinq verbes. Le fil, emmêlé au premier, est droit au dernier. */
export function Approach() {
  const t = useTranslations('home.approach');

  return (
    <section>
      <h2 data-thread="heading" className={cn('title-section', run.title)}>
        {t.rich('title', {em: (chunks) => <em>{chunks}</em>})}
      </h2>
      <ol className={styles.steps}>
        {STEPS.map((step) => (
          <li key={step} data-thread="step" className={cn(run.columns, styles.step)}>
            <h3>{t(`${step}.name`)}</h3>
            <p className={run.detail}>{t(`${step}.text`)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
