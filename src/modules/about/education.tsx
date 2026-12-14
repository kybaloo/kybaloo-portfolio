import {useLocale, useTranslations} from 'next-intl';
import {Fact, Facts} from '@/components/layout/facts';
import {getEducation} from '@/content';
import type {Locale} from '@/i18n/routing';

/** Formation et langues. Tant qu'aucun diplôme n'est confirmé, seulement les langues. */
export function Education() {
  const t = useTranslations('about.learning');
  const locale = useLocale() as Locale;
  const education = getEducation();
  const alone = education.length === 0;

  return (
    <section className="mx-auto grid max-w-page gap-x-6 gap-y-8 px-gutter py-section-lg md:grid-cols-[5fr_7fr]">
      <h2 className="text-2xl">{t(alone ? 'languages' : 'title')}</h2>
      <Facts>
        {education.map(({kind, title}) => (
          <Fact key={kind.en} label={kind[locale]}>
            {title[locale]}
          </Fact>
        ))}
        {alone ? (
          (['french', 'english', 'spanish'] as const).map((language) => (
            <Fact key={language} label={t(`${language}.name`)}>
              {t(`${language}.level`)}
            </Fact>
          ))
        ) : (
          <Fact label={t('languages')}>{t('levels')}</Fact>
        )}
      </Facts>
    </section>
  );
}
