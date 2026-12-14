import type {Education} from './types';

// Du plus récent au plus ancien, sans dates tant qu'elles ne sont pas confirmées.
export const EDUCATION: Education[] = [
  {
    status: 'published',
    kind: {en: 'Master’s degree', fr: 'Master'},
    title: {
      en: 'Software architecture, ESGIS, Lomé',
      fr: 'Architecture de logiciels, ESGIS, Lomé',
    },
  },
  {
    status: 'published',
    kind: {en: 'Bachelor’s degree', fr: 'Licence'},
    title: {
      en: 'Software architecture, ESGIS, Lomé',
      fr: 'Architecture de logiciels, ESGIS, Lomé',
    },
  },
  {
    status: 'published',
    kind: {en: 'Training', fr: 'Formations'},
    title: {
      en: 'Agile and Scrum with PM-Coaching, data science with DataCamp',
      fr: 'Agile et Scrum avec PM-Coaching, data science avec DataCamp',
    },
  },
];
