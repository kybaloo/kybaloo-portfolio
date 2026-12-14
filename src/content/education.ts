import type {Education} from './types';

// Du plus récent au plus ancien. Un brouillon se publie quand il est confirmé.
export const EDUCATION: Education[] = [
  {
    status: 'draft',
    period: {en: '2023 to 2025', fr: '2023 à 2025'},
    title: {
      en: 'Master’s degree in software architecture, ESGIS, Lomé',
      fr: 'Master en architecture logicielle, ESGIS, Lomé',
    },
  },
  {
    status: 'draft',
    period: {en: '2020 to 2023', fr: '2020 à 2023'},
    title: {
      en: 'Bachelor’s degree in software engineering, ESGIS, Lomé',
      fr: 'Licence en génie logiciel, ESGIS, Lomé',
    },
  },
];
