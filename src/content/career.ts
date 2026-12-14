import type {Job, Localized, Status} from './types';

// Un poste passe à `published` quand il est confirmé. Les questions ouvertes sont dans
// `docs/a-confirmer.local.md`, hors du dépôt.
export const JOBS: Job[] = [
  {
    company: 'Ecobank Transnational',
    status: 'draft',
    from: '2024-11',
    role: {en: 'Web and SQL developer', fr: 'Développeur web et SQL'},
    facts: {
      en: [
        'Automated risk assessment for loan portfolios, with VBA and .NET',
        'SQL functions that compute the risk indicators',
        'Support for credit portfolio analysis',
      ],
      fr: [
        'Évaluation automatisée du risque des portefeuilles de prêts, avec VBA et .NET',
        'Fonctions SQL qui calculent les indicateurs de risque',
        'Appui à l’analyse des portefeuilles de crédit',
      ],
    },
  },
  {
    company: 'Ecobank Togo',
    status: 'draft',
    from: '2024-05',
    to: '2024-11',
    role: {en: 'Web developer', fr: 'Développeur web'},
    facts: {
      en: [
        'Ran the staff loan automation project',
        'Front end and back end, with ASP.NET Core MVC and jQuery',
        'Documentation and user guides',
      ],
      fr: [
        'Conduite du projet d’automatisation des prêts au personnel',
        'Interface et serveur, avec ASP.NET Core MVC et jQuery',
        'Documentation et guides utilisateurs',
      ],
    },
  },
  {
    company: 'Artifice Corporation',
    status: 'draft',
    from: '2023-05',
    to: '2024-02',
    role: {en: 'Web developer', fr: 'Développeur web'},
    facts: {
      en: [
        'Exhibition website, with Laravel and Vue.js',
        'Management platform for a startup incubator, with Laravel',
      ],
      fr: [
        'Site d’une exposition, avec Laravel et Vue.js',
        'Plateforme de gestion d’un incubateur de startups, avec Laravel',
      ],
    },
  },
  {
    company: 'XOTUFE-Group',
    status: 'draft',
    from: '2022-07',
    to: '2022-10',
    role: {en: 'Mobile developer', fr: 'Développeur mobile'},
    facts: {
      en: ['Vehicle booking mobile app built in a team, with Flutter'],
      fr: ['Application mobile de réservation de véhicules, en équipe, avec Flutter'],
    },
  },
  {
    company: 'NITCH-CORP',
    status: 'draft',
    from: '2022-07',
    to: '2024-03',
    role: {en: 'Full-stack developer', fr: 'Développeur full-stack'},
    facts: {
      en: [
        'Front end of a staff management application, with Angular',
        'Vehicle booking mobile app, with Flutter and Firebase',
      ],
      fr: [
        'Interface d’une application de gestion du personnel, avec Angular',
        'Application mobile de réservation de véhicules, avec Flutter et Firebase',
      ],
    },
  },
  {
    company: 'KY Digitals',
    status: 'draft',
    from: '2021-06',
    role: {en: 'Lead developer, independent', fr: 'Développeur principal, indépendant'},
    facts: {
      en: [
        'Web applications with React, Next.js and Express',
        'REST APIs between front end and back end',
        'Search visibility and performance, with server rendering',
      ],
      fr: [
        'Applications web avec React, Next.js et Express',
        'API REST entre l’interface et le serveur',
        'Référencement et performance, avec rendu côté serveur',
      ],
    },
  },
];

/**
 * Le parcours en deux phrases, en tête de la page About. Elles parlent des postes ci-dessus :
 * elles se publient avec eux.
 */
export const CAREER_SUMMARY: {status: Status; text: Localized} = {
  status: 'draft',
  text: {
    en: 'I started in 2021 with my own clients, on web and mobile. Since May 2024 I have worked inside a banking group: first on staff loan requests, now on loan portfolio risk.',
    fr: 'J’ai commencé en 2021 avec mes propres clients, sur le web et le mobile. Depuis mai 2024, je travaille au sein d’un groupe bancaire : d’abord sur les demandes de prêt du personnel, aujourd’hui sur le risque des portefeuilles de prêts.',
  },
};
