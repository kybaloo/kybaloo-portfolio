import type {Job, Localized, Status} from './types';

// Du plus récent au plus ancien ; une courte mission suit le poste pendant lequel elle a eu lieu.
// Un poste passe à `published` quand il est confirmé. Les questions ouvertes sont dans
// `docs/a-confirmer.local.md`, hors du dépôt.
export const JOBS: Job[] = [
  {
    company: 'FACAM Stairway Togo',
    status: 'published',
    from: '2025-12',
    to: '2026-11',
    role: {en: 'IT, data and support manager', fr: 'Responsable IT, data et support'},
    facts: {
      en: [
        'IT and data initiatives, from the business need to the tool in use',
        'Design and development of SYNERGY, the internal ERP',
        'Automation of purchasing and supply chain processes',
        'User support, access management and deployments',
      ],
      fr: [
        'Initiatives IT et data, du besoin métier à l’outil utilisé',
        'Conception et développement de SYNERGY, l’ERP interne',
        'Automatisation des processus achats et supply chain',
        'Support aux utilisateurs, gestion des accès et déploiements',
      ],
    },
  },
  {
    company: 'LONATO',
    status: 'published',
    from: '2026-07',
    to: '2026-08',
    role: {
      en: 'Assistant trainer, Android development',
      fr: 'Assistant formateur en développement Android',
    },
    facts: {
      en: [
        'Training in Android development with Kotlin, at the IT department',
        'Support for the participants in their practice',
      ],
      fr: [
        'Formation au développement Android avec Kotlin, à la direction des systèmes d’information',
        'Accompagnement des participants dans la pratique',
      ],
    },
  },
  {
    company: 'Ecobank Transnational Incorporated',
    status: 'published',
    from: '2024-11',
    to: '2025-11',
    role: {en: 'Portfolio analyst, intern', fr: 'Analyste portefeuille, stagiaire'},
    facts: {
      en: [
        'Automation of risk calculations, with Visual Basic and SQL',
        'Regulatory capital calculations, under Basel II and Basel III',
        'SQL functions and data pipelines for risk reporting',
      ],
      fr: [
        'Automatisation des calculs de risque, avec Visual Basic et SQL',
        'Calculs de capital réglementaire, selon Bâle II et Bâle III',
        'Fonctions SQL et flux de données pour le reporting des risques',
      ],
    },
  },
  {
    company: 'Ecobank Togo',
    status: 'published',
    from: '2024-05',
    to: '2024-11',
    role: {en: 'Web developer, intern', fr: 'Développeur web, stagiaire'},
    facts: {
      en: [
        'SmartLoan, the staff loan application, built in a team',
        'Front end and back end, with ASP.NET Core MVC, ADO.NET and jQuery',
        'Unit tests, technical documentation and user guide',
      ],
      fr: [
        'SmartLoan, l’application des prêts au personnel, en équipe',
        'Interface et serveur, avec ASP.NET Core MVC, ADO.NET et jQuery',
        'Tests unitaires, documentation technique et guide utilisateur',
      ],
    },
  },
  {
    company: 'Artifice Corporation',
    status: 'published',
    from: '2023-05',
    to: '2024-02',
    role: {en: 'Web developer', fr: 'Développeur web'},
    facts: {
      en: [
        'Web application for an exhibition, with Laravel and Vue.js',
        'Management application for a startup incubator, with Laravel',
      ],
      fr: [
        'Application web pour une exposition, avec Laravel et Vue.js',
        'Application de gestion d’un incubateur de startups, avec Laravel',
      ],
    },
  },
  {
    company: 'XOTUFE-Group',
    status: 'published',
    from: '2022-07',
    to: '2022-10',
    role: {en: 'Mobile developer', fr: 'Développeur mobile'},
    facts: {
      en: ['Work on a vehicle booking mobile app, with Flutter'],
      fr: ['Travail sur une application mobile de réservation de véhicules, avec Flutter'],
    },
  },
  {
    company: 'NITCH-CORP',
    status: 'published',
    from: '2022-07',
    to: '2024-03',
    role: {en: 'Full-stack developer, independent', fr: 'Développeur full-stack, indépendant'},
    facts: {
      en: [
        'Front end of a staff management application',
        'Vehicle booking mobile app, with Flutter and Firebase',
        'Project planning and deadlines',
      ],
      fr: [
        'Interface d’une application de gestion du personnel',
        'Application mobile de réservation de véhicules, avec Flutter et Firebase',
        'Planification et suivi des délais',
      ],
    },
  },
  {
    company: 'KY Digitals',
    status: 'published',
    from: '2021-06',
    role: {en: 'Web developer, independent', fr: 'Développeur web, indépendant'},
    facts: {
      en: [
        'Websites and applications for clients',
        'React, Next.js and Express, with REST APIs',
        'Search visibility and performance',
      ],
      fr: [
        'Sites et applications pour des clients',
        'React, Next.js et Express, avec des API REST',
        'Référencement et performance',
      ],
    },
  },
];

/**
 * Le parcours en deux phrases, en tête de la page About. Elles parlent des postes ci-dessus :
 * elles se publient avec eux.
 */
export const CAREER_SUMMARY: {status: Status; text: Localized} = {
  status: 'published',
  text: {
    en: 'I started in 2021 with my own clients, on web and mobile. I then worked on staff loans and portfolio risk inside the Ecobank group, before leading IT and data initiatives at FACAM Stairway Togo.',
    fr: 'J’ai commencé en 2021 avec mes propres clients, sur le web et le mobile. J’ai ensuite travaillé sur les prêts au personnel et le risque des portefeuilles au sein du groupe Ecobank, avant de piloter des initiatives IT et data chez FACAM Stairway Togo.',
  },
};
