import {cn} from 'cn';
import {useLocale, useTranslations} from 'next-intl';
import {Fact, Facts} from '@/components/layout/facts';
import {buttonVariants} from '@/components/ui/button';
import {getProject} from '@/content';
import type {Domain} from '@/content/types';
import {DrawOnce} from '@/fil/draw-once';
import {RibbonImage} from '@/fil/ribbon-image';
import type {Locale} from '@/i18n/routing';
import {PreviewLink} from '@/modules/projects/use-preview';
import styles from './domain-section.module.css';

/** Un domaine : son dessin, puis le problème, ce que je fais, avec quoi et où. */
export function DomainSection({domain}: {domain: Domain}) {
  const t = useTranslations('expertise');
  const locale = useLocale() as Locale;
  const {id, name, problem, action, tools, seen} = domain;

  // `company` ne s'affiche jamais : il ne sert qu'à masquer l'exemple d'un poste en brouillon.
  const examples = seen.flatMap(({project: slug, text}) => {
    const project = slug && getProject(slug);
    if (project) {
      return (
        <li key={slug}>
          <PreviewLink
            slug={project.slug}
            className={cn(
              buttonVariants({variant: 'link'}),
              'shrink font-normal wrap-anywhere whitespace-normal',
            )}
          >
            {project.name}
          </PreviewLink>
        </li>
      );
    }
    return text ? <li key={text.en}>{text[locale]}</li> : [];
  });

  return (
    <section aria-labelledby={id} className={styles.domain}>
      <DrawOnce threshold={0.12} className={styles.drawing}>
        {/* Paresseux, même le premier : sinon l'accueil, qui précharge cette page, le télécharge. */}
        <RibbonImage name={`domaine-${id}`} />
      </DrawOnce>
      <div className={cn(styles.text, 'mx-auto max-w-page px-gutter')}>
        {/* L'ancre est sur le titre : c'est lui qui arrive sous la barre. */}
        <h2 id={id} className={styles.name}>
          {name[locale]}
        </h2>
        <Facts className={styles.facts}>
          <Fact label={t('problem')}>{problem[locale]}</Fact>
          <Fact label={t('action')}>{action[locale]}</Fact>
          {tools[locale].length > 0 && <Fact label={t('tools')}>{tools[locale].join(', ')}</Fact>}
          {examples.length > 0 && (
            <Fact label={t('seen')}>
              <ul className={styles.seen}>{examples}</ul>
            </Fact>
          )}
        </Facts>
      </div>
    </section>
  );
}
