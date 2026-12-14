import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import {ViewTransition, type CSSProperties} from 'react';
import row from '@/components/home/actions.module.css';
import {buttonVariants} from '@/components/ui/button';
import type {Project} from '@/content/types';
import {RibbonImage} from '@/fil/ribbon-image';
import type {Locale} from '@/i18n/routing';
import styles from './cover.module.css';
import {posterEms} from './poster';

// D'une étude à l'autre, la page se fond comme partout : seul l'aperçu devient la couverture.
const PASSAGE = {etude: 'etude', default: 'none'};

export interface Fact {
  label: string;
  value: string;
}

/** Introduction de l'étude : le nom du projet traversé par ses fils, et sa fiche de faits. */
export function Cover({project, facts}: {project: Project; facts: Fact[]}) {
  const t = useTranslations('preview');
  const locale = useLocale() as Locale;
  const {slug, name, lead, links} = project;
  const out = [
    links.live && {href: links.live.url, text: links.live.label?.[locale] ?? t('live')},
    links.source && {href: links.source, text: t('source')},
  ].filter((link) => link !== undefined && link !== '');

  return (
    // Un seul élément : c'est lui que l'aperçu devient.
    <ViewTransition name="couverture" share={PASSAGE} default="none">
      <header data-part="introduction" className={cn(styles.cover, 'on-forest')}>
        <RibbonImage
          name={slug}
          tone="forest"
          layer="back"
          loading="eager"
          className={styles.ribbon}
        />
        <ViewTransition name="nom" share={PASSAGE} default="none">
          <h1 className={styles.name} style={{'--ems': posterEms(name)} as CSSProperties}>
            {name}
          </h1>
        </ViewTransition>
        <div data-passage="dessus" className={styles.front}>
          <RibbonImage
            name={slug}
            tone="forest"
            layer="front"
            loading="eager"
            className={styles.ribbon}
          />
        </div>

        <div className={styles.text}>
          <div className={styles.say}>
            <p className="text-lg">{lead[locale]}</p>
            {out.length > 0 && (
              <div className={cn(row.actions, styles.actions)}>
                {out.map(({href, text}, i) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener"
                    className={
                      i === 0
                        ? buttonVariants({variant: 'ivory'})
                        : buttonVariants({variant: 'link'})
                    }
                  >
                    {text}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Deux faits aux deux bords de la page ne se liraient pas ensemble. */}
          <dl className={cn(styles.facts, facts.length < 3 && styles.few)}>
            {facts.map(({label, value}) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>
    </ViewTransition>
  );
}
