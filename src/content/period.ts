import type {Locale} from '@/i18n/routing';
import type {Job, Localized} from './types';

const WORDS: Localized<{since: string; to: string}> = {
  en: {since: 'Since', to: 'to'},
  fr: {since: 'Depuis', to: 'à'},
};

/** « Since November 2024 », « May to November 2024 », « Mai 2023 à février 2024 ». */
export function formatPeriod({from, to}: Pick<Job, 'from' | 'to'>, locale: Locale): string {
  const {since, to: until} = WORDS[locale];
  const month = (value: Job['from'], withYear: boolean) =>
    new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: withYear ? 'numeric' : undefined,
      timeZone: 'UTC',
    }).format(new Date(`${value}-01T00:00:00Z`));

  if (!to) return `${since} ${month(from, true)}`;
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  const period =
    from === to ? month(from, true) : `${month(from, !sameYear)} ${until} ${month(to, true)}`;
  // Les mois français s'écrivent en minuscules, sauf en tête de ligne.
  return period.charAt(0).toUpperCase() + period.slice(1);
}
