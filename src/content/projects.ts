import type {StaticImageData} from 'next/image';
import carlosAttivi from './captures/carlos-attivi.webp';
import codarena from './captures/codarena.webp';
import djaiflow from './captures/djaiflow.webp';
import expoMit from './captures/expo-mit.webp';
import facamCollaboration from './captures/facam-collaboration.webp';
import facamEn from './captures/facam-conseil-en.webp';
import facamFr from './captures/facam-conseil-fr.webp';
import hybridCloudEn from './captures/hybrid-cloud-en.webp';
import hybridCloudFr from './captures/hybrid-cloud-fr.webp';
import issuesync from './captures/issuesync.webp';
import rarocEn from './captures/raroc-en.webp';
import rarocFr from './captures/raroc-fr.webp';
import smartloanEn from './captures/smartloan-en.webp';
import smartloanFr from './captures/smartloan-fr.webp';
import synergyEn from './captures/synergy-en.webp';
import synergyFr from './captures/synergy-fr.webp';
import type {Localized, Project} from './types';

/** Une image sans texte à traduire, la même dans les deux langues. */
const same = (image: StaticImageData): Localized<StaticImageData> => ({en: image, fr: image});

/**
 * Dans l'ordre de la page Work, dont chaque place a son format : voir `plate-layout.ts`. Un
 * projet passe à `published` quand il est confirmé, et dit alors son cadre (`context`) : les
 * questions ouvertes sont dans `docs/a-confirmer.local.md`, hors du dépôt. Mis en avant
 * (`featured`), il lui faut aussi un problème, une solution et un rôle : la construction
 * s'arrête sinon.
 */
export const PROJECTS: Project[] = [
  {
    slug: 'synergy',
    name: 'SYNERGY',
    status: 'published',
    featured: 1,
    category: 'transformation',
    tagline: {
      en: 'Internal ERP, from sales to finance',
      fr: 'ERP interne, des ventes à la finance',
    },
    lead: {
      en: 'An internal platform that connects sales, purchasing, stock, production and finance at FACAM Stairway Togo.',
      fr: 'Une plateforme interne qui relie les ventes, les achats, les stocks, la production et la finance de FACAM Stairway Togo.',
    },
    context: {
      en: 'Professional project at FACAM Stairway Togo. Its code and its data stay private.',
      fr: 'Projet professionnel chez FACAM Stairway Togo. Son code et ses données restent privés.',
    },
    problem: {
      en: 'A sale touches stock, production, purchasing and cash. When each department works on its own, nobody sees the whole chain.',
      fr: 'Une vente touche les stocks, la production, les achats et la trésorerie. Quand chaque service travaille de son côté, personne ne voit toute la chaîne.',
    },
    solution: {
      en: 'One modular application on a shared database. Each department has its module, and each role sees what it needs.',
      fr: 'Une seule application modulaire, sur une base de données commune. Chaque service a son module, et chaque rôle voit ce qui le concerne.',
    },
    role: {
      en: 'IT, data and support manager. I led the design and development.',
      fr: 'Responsable IT, data et support. J’ai piloté la conception et le développement.',
    },
    contributions: {
      en: [
        'Needs of each department, then process modelling',
        'Modular architecture, data model, roles and permissions',
        'Deployments and user support',
      ],
      fr: [
        'Recueil des besoins de chaque service, puis modélisation des processus',
        'Architecture modulaire, modèle de données, rôles et permissions',
        'Déploiements et support aux utilisateurs',
      ],
    },
    stack: ['Next.js', 'NestJS', 'PostgreSQL', 'Prisma', 'Docker'],
    cover: {
      image: {en: synergyEn, fr: synergyFr},
      alt: {
        en: 'Five sheets, sales, purchasing, stock, production and finance, linked by one thread',
        fr: 'Cinq feuilles, ventes, achats, stock, production et finance, reliées par un seul fil',
      },
      illustration: true,
    },
    links: {},
  },
  {
    slug: 'facam-collaboration',
    name: 'FACAM Collaboration',
    status: 'published',
    category: 'platforms',
    tagline: {
      en: 'Supplier portal for an industrial manufacturer',
      fr: 'Portail fournisseurs d’un industriel',
    },
    lead: {
      en: 'A site where FACAM Stairway Togo shows suppliers the raw materials it needs, with their requirements, and receives their partnership requests.',
      fr: 'Un site où FACAM Stairway Togo présente aux fournisseurs les matières premières dont elle a besoin, avec leurs exigences, et reçoit leurs demandes de partenariat.',
    },
    context: {
      en: 'Professional project at FACAM Stairway Togo, in production.',
      fr: 'Projet professionnel chez FACAM Stairway Togo, en ligne.',
    },
    role: {en: 'Website development', fr: 'Développement du site'},
    stack: ['Next.js', 'React'],
    cover: {
      image: same(facamCollaboration),
      alt: {
        en: 'The raw materials FACAM Stairway needs, on a laptop, and its partnership form on a phone',
        fr: 'Les matières premières recherchées par FACAM Stairway sur un ordinateur, et son formulaire de partenariat sur un téléphone',
      },
    },
    links: {live: {url: 'https://collaboration.facamstairwaytogo.com/'}},
  },
  {
    slug: 'smartloan',
    name: 'SmartLoan',
    status: 'published',
    featured: 2,
    category: 'finance',
    tagline: {
      en: 'Loan request automation for bank staff',
      fr: 'Automatisation des demandes de prêt du personnel',
    },
    lead: {
      en: 'A web application that handles staff loan requests at Ecobank Togo, from the simulation to the approval.',
      fr: 'Une application web qui traite les demandes de prêt du personnel d’Ecobank Togo, de la simulation à la validation.',
    },
    context: {
      en: 'Professional project, built in a team during my internship at Ecobank Togo.',
      fr: 'Projet professionnel, réalisé en équipe pendant mon stage chez Ecobank Togo.',
    },
    problem: {
      en: 'A staff loan needs a simulation, a complete file and several approvals. Without a shared tool, each step is checked and chased by hand.',
      fr: 'Un prêt au personnel demande une simulation, un dossier complet et plusieurs validations. Sans outil commun, chaque étape se vérifie et se relance à la main.',
    },
    solution: {
      en: 'One application simulates the loan within the allowed share of the salary, prepares the file and takes it through its approvals.',
      fr: 'Une seule application simule le prêt dans la limite de la quotité cessible, prépare le dossier et le conduit dans son circuit de validation.',
    },
    role: {
      en: 'Web developer, front end and back end, in a team',
      fr: 'Développeur web, interface et serveur, au sein d’une équipe',
    },
    contributions: {
      en: [
        'Interface and server, with ASP.NET Core MVC and jQuery',
        'Data access, with ADO.NET and SQL Server',
        'Unit tests, technical documentation and user guide',
      ],
      fr: [
        'Interface et serveur, avec ASP.NET Core MVC et jQuery',
        'Accès aux données, avec ADO.NET et SQL Server',
        'Tests unitaires, documentation technique et guide utilisateur',
      ],
    },
    stack: ['ASP.NET Core MVC', 'C#', 'ADO.NET', 'SQL Server', 'jQuery'],
    cover: {
      image: {en: smartloanEn, fr: smartloanFr},
      alt: {
        en: 'A loan simulation over 24 months, and the four steps of a request, from the request to the decision',
        fr: 'Une simulation de prêt sur 24 mois, et les quatre étapes d’une demande, jusqu’à la décision',
      },
      illustration: true,
    },
    links: {},
  },
  {
    slug: 'facam-conseil',
    name: 'FACAM Conseil',
    status: 'published',
    category: 'platforms',
    tagline: {
      en: 'Bilingual website for a consulting firm',
      fr: 'Site bilingue d’un cabinet de conseil',
    },
    lead: {
      en: 'The website of FACAM Conseil, a consulting firm that works with private and public organisations in Africa and Europe.',
      fr: 'Le site de FACAM Conseil, un cabinet qui accompagne des organisations privées et publiques en Afrique et en Europe.',
    },
    context: {en: 'Client work, in production.', fr: 'Projet client, en ligne.'},
    role: {en: 'Website development', fr: 'Développement du site'},
    stack: ['Next.js', 'React'],
    cover: {
      image: {en: facamEn, fr: facamFr},
      alt: {
        en: 'Home page of FACAM Conseil, on a laptop and on a phone',
        fr: 'Page d’accueil de FACAM Conseil, sur un ordinateur et sur un téléphone',
      },
    },
    links: {live: {url: 'https://www.facamconseil.com/'}},
  },
  {
    slug: 'carlos-attivi',
    name: 'Carlos Attivi',
    status: 'published',
    category: 'platforms',
    tagline: {
      en: 'Website of an entrepreneur and author',
      fr: 'Site d’un entrepreneur et auteur',
    },
    lead: {
      en: 'The website of Carlos Attivi, entrepreneur, author and speaker: his background, his book, his projects and a way to reach him.',
      fr: 'Le site de Carlos Attivi, entrepreneur, auteur et conférencier : son parcours, son livre, ses projets et un moyen de le joindre.',
    },
    context: {
      en: 'Client work, built with KY Digitals. This version is online at a temporary address.',
      fr: 'Projet client, réalisé avec KY Digitals. Cette version est en ligne à une adresse provisoire.',
    },
    role: {en: 'Website development', fr: 'Développement du site'},
    stack: ['Next.js', 'React'],
    cover: {
      image: same(carlosAttivi),
      alt: {
        en: 'Home page of Carlos Attivi’s website, on a phone and on a laptop',
        fr: 'Page d’accueil du site de Carlos Attivi, sur un téléphone et sur un ordinateur',
      },
    },
    links: {live: {url: 'https://spectacular-custard-56dc5f.netlify.app/'}},
  },
  {
    slug: 'djaiflow',
    name: 'DjaiFlow',
    status: 'published',
    featured: 3,
    category: 'finance',
    tagline: {
      en: 'Personal finance, from the bank to mobile money',
      fr: 'Finances personnelles, de la banque au mobile money',
    },
    lead: {
      en: 'A web application to follow your money in one place: bank accounts, cash and mobile money.',
      fr: 'Une application web pour suivre son argent au même endroit : comptes bancaires, espèces et mobile money.',
    },
    context: {
      en: 'Independent project, in development.',
      fr: 'Projet indépendant, en cours de développement.',
    },
    problem: {
      en: 'The same money moves between a bank account, cash and mobile money. A bank statement only tells part of the story.',
      fr: 'Le même argent passe d’un compte bancaire aux espèces et au mobile money. Un relevé bancaire n’en raconte qu’une partie.',
    },
    solution: {
      en: 'One journal for income, expenses and transfers, then budgets, savings goals and debts between people, in CFA francs, euros and dollars.',
      fr: 'Un seul journal pour les revenus, les dépenses et les transferts, puis des budgets, des objectifs d’épargne et les dettes entre personnes, en francs CFA, en euros et en dollars.',
    },
    role: {en: 'Design and development', fr: 'Conception et développement'},
    stack: ['Next.js', 'React', 'TypeScript', 'Prisma', 'PostgreSQL', 'Better Auth'],
    cover: {
      image: same(djaiflow),
      alt: {
        en: 'Three phones show DjaiFlow: what is left to spend, the days within budget and a savings goal',
        fr: 'Trois téléphones montrent DjaiFlow : le reste à vivre, les jours dans le budget et un objectif d’épargne',
      },
    },
    links: {live: {url: 'https://djaiflow.vercel.app'}},
  },
  {
    slug: 'raroc',
    name: 'RAROC',
    status: 'published',
    category: 'data',
    tagline: {
      en: 'Loan portfolio risk, calculated automatically',
      fr: 'Le risque des portefeuilles de prêts, calculé automatiquement',
    },
    lead: {
      en: 'Automated calculations of risk indicators and regulatory capital, at Ecobank Transnational Incorporated.',
      fr: 'Des calculs automatisés d’indicateurs de risque et de capital réglementaire, chez Ecobank Transnational Incorporated.',
    },
    context: {
      en: 'Professional work, during my internship as a portfolio analyst. No figure here comes from the bank.',
      fr: 'Travail professionnel, pendant mon stage d’analyste portefeuille. Aucun chiffre ne vient ici de la banque.',
    },
    problem: {
      en: 'RAROC compares what a portfolio earns with the risk it carries. Worked out by hand, it takes time and leaves room for error.',
      fr: 'Le RAROC compare ce qu’un portefeuille rapporte au risque qu’il porte. Calculé à la main, il prend du temps et laisse place à l’erreur.',
    },
    solution: {
      en: 'SQL functions compute the indicators, and Visual Basic automates the calculations and the reports in Excel.',
      fr: 'Des fonctions SQL calculent les indicateurs, et Visual Basic automatise les calculs et les rapports dans Excel.',
    },
    role: {en: 'Portfolio analyst, intern', fr: 'Analyste portefeuille, stagiaire'},
    contributions: {
      en: [
        'SQL functions for the risk indicators',
        'Regulatory capital calculations, under Basel II and Basel III',
        'Data pipelines for risk reporting',
      ],
      fr: [
        'Fonctions SQL pour les indicateurs de risque',
        'Calculs de capital réglementaire, selon Bâle II et Bâle III',
        'Flux de données pour le reporting des risques',
      ],
    },
    stack: ['SQL', 'Visual Basic', 'Excel'],
    cover: {
      image: {en: rarocEn, fr: rarocFr},
      alt: {
        en: 'A grid of risk levels with one cell in orange, and an SQL query that computes the RAROC',
        fr: 'Une grille de niveaux de risque, avec une case orange, et une requête SQL qui calcule le RAROC',
      },
      illustration: true,
    },
    links: {},
  },
  {
    slug: 'hybrid-cloud',
    name: 'Hybrid Cloud AI',
    status: 'published',
    category: 'infrastructure',
    tagline: {
      en: 'Predicting the load to prepare the capacity',
      fr: 'Prédire la charge pour préparer la capacité',
    },
    lead: {
      en: 'A proof of concept that predicts the load of a hybrid cloud, to prepare the capacity before it is needed.',
      fr: 'Une preuve de concept qui prédit la charge d’un cloud hybride, pour préparer la capacité avant le besoin.',
    },
    context: {
      en: 'Proof of concept for my final-year thesis. It does not run in production.',
      fr: 'Preuve de concept pour mon mémoire de fin d’études. Elle ne tourne pas en production.',
    },
    problem: {
      en: 'Capacity added once the load is there arrives too late. Capacity kept in reserve is paid for nothing.',
      fr: 'Une capacité ajoutée quand la charge est là arrive trop tard. Une capacité gardée en réserve se paie pour rien.',
    },
    solution: {
      en: 'Random Forest and XGBoost models predict the load, an API serves the predictions, and Prometheus and Grafana show what happens.',
      fr: 'Des modèles Random Forest et XGBoost prédisent la charge, une API sert les prédictions, et Prometheus et Grafana montrent ce qui se passe.',
    },
    role: {en: 'Design and development', fr: 'Conception et développement'},
    stack: ['FastAPI', 'PostgreSQL', 'Docker', 'Kubernetes', 'Terraform', 'AWS', 'Grafana'],
    cover: {
      image: {en: hybridCloudEn, fr: hybridCloudFr},
      alt: {
        en: 'A load curve, measured then predicted, with the capacity that follows it',
        fr: 'Une courbe de charge, mesurée puis prédite, avec la capacité qui la suit',
      },
      illustration: true,
    },
    links: {},
  },
  {
    slug: 'va-hire',
    name: 'VA-Hire',
    status: 'published',
    category: 'platforms',
    tagline: {
      en: 'Marketplace for IT professionals',
      fr: 'Place de marché des professionnels de l’IT',
    },
    lead: {
      en: 'A marketplace where project owners and IT professionals find each other.',
      fr: 'Une place de marché où porteurs de projets et professionnels de l’IT se trouvent.',
    },
    context: {
      en: 'Personal project, in development. The code of the API is public.',
      fr: 'Projet personnel, en cours de développement. Le code de l’API est public.',
    },
    solution: {
      en: 'One API behind the profiles, the projects and the messages, with sign-in handled by Auth0.',
      fr: 'Une seule API derrière les profils, les projets et les messages, avec une connexion confiée à Auth0.',
    },
    role: {en: 'Design and development', fr: 'Conception et développement'},
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'Socket.IO', 'Auth0'],
    // Ni lien ni capture du site : sa page d'accueil est à corriger d'abord.
    links: {source: 'https://github.com/kybaloo/va-hire-backend'},
  },
  {
    slug: 'issuesync',
    name: 'IssueSync',
    status: 'published',
    featured: 4,
    category: 'software',
    tagline: {
      en: 'Command line tool that syncs GitHub issues',
      fr: 'Outil en ligne de commande qui synchronise les issues GitHub',
    },
    lead: {
      en: 'A command line tool and Node.js library that lists GitHub issues and copies them from one repository to another.',
      fr: 'Un outil en ligne de commande et une bibliothèque Node.js qui listent les issues GitHub et les copient d’un dépôt à un autre.',
    },
    context: {en: 'Personal project, open source.', fr: 'Projet personnel, au code ouvert.'},
    problem: {
      en: 'Moving issues between repositories by hand means recreating each one, with its labels.',
      fr: 'Déplacer des issues à la main, c’est recréer chacune d’elles, avec ses labels.',
    },
    solution: {
      en: 'One tool copies them with their labels, from the terminal or inside a CI workflow. It skips the titles it finds among the hundred most recent issues of the target.',
      fr: 'Un seul outil les copie avec leurs labels, depuis le terminal ou dans une chaîne d’intégration. Il ignore les titres qu’il trouve parmi les cent issues les plus récentes de la cible.',
    },
    role: {en: 'Author and only contributor', fr: 'Auteur et seul contributeur'},
    stack: ['Node.js', 'Octokit', 'yargs'],
    cover: {
      image: same(issuesync),
      alt: {
        en: 'IssueSync help page in a terminal, with its options',
        fr: 'Page d’aide d’IssueSync dans un terminal, avec ses options',
      },
    },
    links: {
      live: {
        url: 'https://www.npmjs.com/package/issuesync',
        label: {en: 'View on npm', fr: 'Voir sur npm'},
      },
      source: 'https://github.com/kybaloo/issuesync',
    },
  },
  {
    slug: 'expo-mit',
    name: 'Expo MIT 2023',
    status: 'draft',
    category: 'platforms',
    tagline: {
      en: 'Website for the Made in Togo exhibition',
      fr: 'Site de l’exposition Made in Togo',
    },
    lead: {
      en: 'Website for the Made in Togo 2023 exhibition, built at Artifice Corporation.',
      fr: 'Site de l’exposition Made in Togo 2023, réalisé chez Artifice Corporation.',
    },
    role: {en: 'Full-stack developer', fr: 'Développeur full-stack'},
    stack: ['Laravel', 'Livewire', 'Vue.js'],
    cover: {
      image: same(expoMit),
      alt: {
        en: 'Home page of the Made in Togo Expo 2023 website',
        fr: 'Page d’accueil du site de l’expo Made in Togo 2023',
      },
    },
    links: {live: {url: 'https://expo.togopride.com'}},
  },
  {
    slug: 'univ-check',
    name: 'Univ-Check',
    status: 'draft',
    category: 'platforms',
    tagline: {
      en: 'Attendance tracking for universities',
      fr: 'Suivi des présences à l’université',
    },
    lead: {
      en: 'A web client for tracking attendance at a university, with roles, schedules and secure sign-in.',
      fr: 'Une interface web pour suivre les présences à l’université, avec rôles, emplois du temps et connexion sécurisée.',
    },
    role: {en: 'Frontend developer', fr: 'Développeur frontend'},
    stack: ['Next.js', 'React', 'Tailwind CSS'],
    links: {source: 'https://github.com/kybaloo/attendance-management-ui'},
  },
  {
    slug: 'sapientia',
    name: 'Sapientia',
    status: 'draft',
    category: 'platforms',
    tagline: {
      en: 'Back office for an online quiz game',
      fr: 'Administration d’un jeu de quiz en ligne',
    },
    lead: {
      en: 'The back office of an online quiz game: user management and activity monitoring.',
      fr: 'L’administration d’un jeu de quiz en ligne : gestion des utilisateurs et suivi de l’activité.',
    },
    role: {en: 'Frontend developer', fr: 'Développeur frontend'},
    stack: ['Next.js'],
    links: {live: {url: 'https://quiz-game-web-seven.vercel.app/'}},
  },
  {
    slug: 'codarena',
    name: 'CodArena',
    status: 'draft',
    category: 'platforms',
    tagline: {
      en: 'Management platform for a startup incubator',
      fr: 'Plateforme de gestion d’un incubateur de startups',
    },
    lead: {
      en: 'A web application for managing a startup incubator, built at Artifice Corporation.',
      fr: 'Une application web de gestion d’un incubateur de startups, réalisée chez Artifice Corporation.',
    },
    role: {en: 'Web developer', fr: 'Développeur web'},
    stack: ['Laravel'],
    cover: {
      image: same(codarena),
      alt: {en: 'CodArena home page', fr: 'Page d’accueil de CodArena'},
    },
    links: {live: {url: 'https://codearena.ethiksolutions.com/'}},
  },
];
