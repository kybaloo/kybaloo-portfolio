import type {Domain} from './types';

/** Des noms d'outils, identiques dans les deux langues. */
const same = (tools: string[]): Domain['tools'] => ({en: tools, fr: tools});

export const DOMAINS: Domain[] = [
  {
    id: 'strategy',
    name: {en: 'Technology strategy', fr: 'Stratégie technologique'},
    line: {
      en: 'Turning business goals into a technology roadmap.',
      fr: 'Traduire des objectifs métier en feuille de route technique.',
    },
    problem: {
      en: 'The business knows where it wants to go. The systems in place do not follow, and nobody agrees on what to change first.',
      fr: 'L’entreprise sait où elle va. Les systèmes en place ne suivent pas, et personne ne s’accorde sur ce qu’il faut changer d’abord.',
    },
    action: {
      en: 'Map what exists, compare the options with their cost, then order the work so that each step is useful on its own.',
      fr: 'Cartographier l’existant, comparer les options avec leur coût, puis ordonner le travail pour que chaque étape serve déjà.',
    },
    tools: {
      en: ['Needs analysis', 'process mapping', 'data governance', 'Agile and Scrum'],
      fr: [
        'Analyse des besoins',
        'cartographie des processus',
        'gouvernance des données',
        'Agile et Scrum',
      ],
    },
    seen: [
      {project: 'synergy'},
      {
        company: 'FACAM Stairway Togo',
        text: {
          en: 'IT and data initiatives, FACAM Stairway Togo',
          fr: 'Initiatives IT et data, FACAM Stairway Togo',
        },
      },
    ],
  },
  {
    id: 'architecture',
    name: {en: 'Solution architecture', fr: 'Architecture de solutions'},
    line: {
      en: 'Deciding how the pieces fit before anyone builds them.',
      fr: 'Décider comment les pièces s’assemblent avant de les construire.',
    },
    problem: {
      en: 'Several tools, each with its own version of the truth. Every change breaks something elsewhere.',
      fr: 'Plusieurs outils, chacun avec sa version de la vérité. Chaque changement casse autre chose ailleurs.',
    },
    action: {
      en: 'Set the boundaries between the parts, choose how they talk to each other, and write down the trade-offs.',
      fr: 'Poser les limites entre les pièces, choisir comment elles se parlent, et écrire les compromis.',
    },
    tools: {
      en: ['REST APIs', 'data modelling', 'roles and permissions', 'technical documentation'],
      fr: [
        'API REST',
        'modélisation de données',
        'rôles et permissions',
        'documentation technique',
      ],
    },
    seen: [{project: 'synergy'}, {project: 'issuesync'}],
  },
  {
    id: 'software',
    name: {en: 'Software engineering', fr: 'Ingénierie logicielle'},
    line: {
      en: 'Building the product, shipping it and maintaining it.',
      fr: 'Construire le produit, le livrer et le maintenir.',
    },
    problem: {
      en: 'A process still lives in emails, spreadsheets and paper forms.',
      fr: 'Un processus vit encore dans des e‑mails, des tableurs et des formulaires papier.',
    },
    action: {
      en: 'Build the application end to end: interface, server, database and documentation.',
      fr: 'Construire l’application de bout en bout : interface, serveur, base de données et documentation.',
    },
    tools: same([
      'TypeScript',
      'React',
      'Next.js',
      'Vue.js',
      'Node.js',
      'NestJS',
      'Laravel',
      'ASP.NET Core',
      'Flutter',
    ]),
    seen: [{project: 'smartloan'}, {project: 'djaiflow'}, {project: 'facam-conseil'}],
  },
  {
    id: 'data',
    name: {en: 'Data and analytics', fr: 'Données et analyse'},
    line: {
      en: 'Turning raw data into something a business can act on.',
      fr: 'Transformer des données brutes en éléments de décision.',
    },
    problem: {
      en: 'The numbers exist, but in files that no two people read the same way.',
      fr: 'Les chiffres existent, mais dans des fichiers que chacun lit à sa façon.',
    },
    action: {
      en: 'Bring the data together, compute the indicators in SQL, and present them so that a decision can be made.',
      fr: 'Rassembler les données, calculer les indicateurs en SQL, et les présenter pour qu’une décision soit possible.',
    },
    tools: same(['SQL', 'SQL Server', 'PostgreSQL', 'Excel', 'Visual Basic', 'Power BI']),
    seen: [
      {project: 'raroc'},
      {
        company: 'Ecobank Transnational Incorporated',
        text: {
          en: 'Data pipelines for risk reporting, Ecobank Transnational Incorporated',
          fr: 'Flux de données pour le reporting des risques, Ecobank Transnational Incorporated',
        },
      },
    ],
  },
  {
    id: 'infrastructure',
    name: {en: 'Infrastructure and systems', fr: 'Infrastructure et systèmes'},
    line: {
      en: 'Keeping it all running, secure and observable.',
      fr: 'Tout garder en marche, sécurisé et observable.',
    },
    problem: {
      en: 'It works on one machine, and nobody knows what happens when it stops.',
      fr: 'Tout marche sur une seule machine, et personne ne sait ce qui se passe quand elle s’arrête.',
    },
    action: {
      en: 'Make releases repeatable, watch what runs, and keep access under control.',
      fr: 'Rendre les mises en production reproductibles, surveiller ce qui tourne, et maîtriser les accès.',
    },
    tools: {
      en: [
        'Git',
        'Docker',
        'GitHub Actions',
        'AWS',
        'Kubernetes and Grafana, in a proof of concept',
      ],
      fr: ['Git', 'Docker', 'GitHub Actions', 'AWS', 'Kubernetes et Grafana, en preuve de concept'],
    },
    seen: [
      {project: 'hybrid-cloud'},
      {
        company: 'FACAM Stairway Togo',
        text: {
          en: 'Deployments and access management, FACAM Stairway Togo',
          fr: 'Déploiements et gestion des accès, FACAM Stairway Togo',
        },
      },
    ],
  },
];
