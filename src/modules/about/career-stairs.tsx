import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import type {CSSProperties} from 'react';
import {getCareer} from '@/content';
import {formatPeriod} from '@/content/period';
import {DrawOnce} from '@/fil/draw-once';
import type {Locale} from '@/i18n/routing';
import {careerScale, yearMarks, type JobScale} from './career-scale';
import styles from './career-stairs.module.css';

/** Les cinq fils d'un faisceau, du premier au dernier. Le troisième le mène. */
const STRANDS = [-2, -1, 0, 1, 2];

/**
 * Le parcours en escalier, à l'échelle du temps, puis le détail des postes. Tout est dans la
 * page : le dessin n'attend aucun script. Sans poste publié, pas de section.
 */
export function CareerStairs({now}: {now: Date}) {
  const t = useTranslations('about');
  const locale = useLocale() as Locale;
  const career = getCareer();
  if (career.length === 0) return null;

  // L'escalier descend dans l'ordre des débuts ; le détail garde celui du parcours.
  const jobs = career.toReversed().sort((a, b) => a.from.localeCompare(b.from));
  const scale = careerScale(jobs, now);
  const longest = Math.max(...scale.map(({start, end}) => (end === null ? 0 : end - start)));

  return (
    <section className={styles.career}>
      <div className="mx-auto max-w-page px-gutter">
        <h2 id="career" className="title-section">
          {t.rich('career', {
            year: jobs[0]!.from.slice(0, 4),
            em: (chunks) => <em>{chunks}</em>,
          })}
        </h2>

        <DrawOnce threshold={0.2} className={styles.stairs}>
          <div aria-hidden className={styles.years}>
            {yearMarks(jobs, now).map(({year, at}) => (
              <span key={year} style={{'--start': at} as CSSProperties}>
                {year}
              </span>
            ))}
          </div>
          <ol>
            {jobs.map(({company, from, to}, index) => (
              <li
                key={`${company} ${from}`}
                className={cn(styles.job, !to && styles.current)}
                style={placeOf(scale[index]!, longest)}
              >
                <div>
                  <p className={styles.company}>{company}</p>
                  <p className={styles.period}>{formatPeriod({from, to}, locale)}</p>
                </div>
                <Thread current={!to} />
              </li>
            ))}
          </ol>
        </DrawOnce>

        <ol className={styles.detail}>
          {career.map(({company, from, role, facts}) => (
            <li key={`${company} ${from}`}>
              <div>
                <h3>{company}</h3>
                <p className={styles.role}>{role[locale]}</p>
              </div>
              <ul className={styles.facts}>
                {facts[locale].map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** `--length` : sur téléphone, la durée comparée à celle du plus long poste terminé. */
const placeOf = ({start, end}: JobScale, longest: number) =>
  ({
    '--start': start,
    '--end': end ?? 1,
    '--length': end === null ? 1 : (end - start) / (longest || 1),
  }) as CSSProperties;

/** Le faisceau d'un poste : couché sur un grand écran, debout sur téléphone. */
function Thread({current}: {current: boolean}) {
  return (
    <>
      <svg aria-hidden className={styles.thread}>
        {STRANDS.map((k) => {
          const [loose, tight] = [20 + k * 9, 20 + k * 3.4];
          // Celui du milieu est droit d'un bout à l'autre.
          if (k === 0) return <line key={k} className={styles.lead} x2="100%" y1="20" y2="20" />;
          return (
            <g key={k}>
              <path d={`M0 ${loose}C26 ${loose} 30 ${tight} 62 ${tight}`} />
              <line x1="62" x2="100%" y1={tight} y2={tight} />
            </g>
          );
        })}
        {!current && (
          <circle
            className={styles.node}
            style={{'--at': 'var(--end)'} as CSSProperties}
            cx="100%"
            cy="20"
            r="10"
          />
        )}
      </svg>
      <svg aria-hidden className={cn(styles.thread, styles.phone)}>
        {STRANDS.map((k) => (
          <line
            key={k}
            className={k === 0 ? styles.lead : undefined}
            x1={12 + k * 4}
            x2={12 + k * 4}
            y2="100%"
          />
        ))}
        <circle
          className={styles.node}
          style={{'--at': 'var(--start)'} as CSSProperties}
          cx="12"
          r="10"
        />
      </svg>
    </>
  );
}
