import codarena from './captures/codarena.webp';
import expoMit from './captures/expo-mit.webp';
import issuesync from './captures/issuesync.webp';
import vaHire from './captures/va-hire.webp';
import type {Project} from './types';

/**
 * Dans l'ordre de la page Work. Un projet passe à `published` quand Florentin a
 * répondu à son « À confirmer ». Mis en avant (`featured`), il lui faut aussi
 * un problème, une solution et un rôle : la construction s'arrête sinon.
 */
export const PROJECTS: Project[] = [
  {
    slug: 'expo-mit',
    name: 'Expo MIT 2023',
    // À confirmer : ton rôle exact (« full-stack » ici, « développeur web » dans
    // le parcours), et l'accord d'Artifice Corporation pour en parler.
    // À écrire : le problème et la solution.
    status: 'draft',
    featured: 4,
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
      image: expoMit,
      alt: {
        en: 'Home page of the Made in Togo Expo 2023 website',
        fr: 'Page d’accueil du site de l’expo Made in Togo 2023',
      },
    },
    links: {live: {url: 'https://expo.togopride.com'}},
  },
  {
    slug: 'issuesync',
    name: 'IssueSync',
    status: 'published',
    featured: 3,
    category: 'software',
    tagline: {
      en: 'Command line tool that syncs GitHub issues',
      fr: 'Outil en ligne de commande qui synchronise les issues GitHub',
    },
    lead: {
      en: 'A command line tool and Node.js library that lists GitHub issues and copies them from one repository to another.',
      fr: 'Un outil en ligne de commande et une bibliothèque Node.js qui listent les issues GitHub et les copient d’un dépôt à un autre.',
    },
    // À confirmer : est-ce bien ce problème qui t'a poussé à écrire l'outil ? Le texte
    // est une proposition de Claude, tirée du README. Relis-le avant la mise en ligne.
    problem: {
      en: 'Moving issues between repositories by hand loses their labels and their discussion.',
      fr: 'Déplacer des issues à la main fait perdre leurs labels et leur discussion.',
    },
    solution: {
      en: 'One tool that copies them from the terminal or inside a CI workflow, and skips the ones already there.',
      fr: 'Un seul outil les copie, depuis le terminal ou dans une chaîne d’intégration, et ignore celles qui existent déjà.',
    },
    role: {en: 'Author and only contributor', fr: 'Auteur et seul contributeur'},
    stack: ['Node.js', 'Octokit', 'yargs'],
    cover: {
      image: issuesync,
      alt: {
        en: 'IssueSync page on npm, with its installation command',
        fr: 'Page d’IssueSync sur npm, avec sa commande d’installation',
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
    slug: 'smartloan',
    name: 'SmartLoan',
    // À confirmer : ton rôle exact, et l'accord d'Ecobank pour en parler. S'agit-il
    // bien des prêts du personnel (CV en PDF), et non des clients (site en ligne) ?
    // À écrire : le problème et la solution.
    status: 'draft',
    featured: 1,
    category: 'finance',
    tagline: {
      en: 'Loan request automation for bank staff',
      fr: 'Automatisation des demandes de prêt du personnel',
    },
    lead: {
      en: 'A web application that automates staff loan requests at Ecobank Togo.',
      fr: 'Une application web qui automatise les demandes de prêt du personnel d’Ecobank Togo.',
    },
    role: {
      en: '.NET developer, front end and back end',
      fr: 'Développeur .NET, interface et serveur',
    },
    stack: ['ASP.NET Core MVC', 'jQuery', 'SQL Server'],
    links: {},
  },
  {
    slug: 'univ-check',
    name: 'Univ-Check',
    // À confirmer : ton rôle exact dans l'équipe, et si les noms et les chiffres de
    // la capture sont fictifs. Sans réponse, pas de capture : elle montre des noms.
    // À écrire : le problème et la solution.
    status: 'draft',
    featured: 2,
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
    slug: 'va-hire',
    name: 'VA-Hire',
    // À confirmer : ton rôle exact (aucun n'est connu), et ton droit d'en parler.
    status: 'draft',
    category: 'platforms',
    tagline: {
      en: 'Recruitment platform for IT professionals',
      fr: 'Plateforme de recrutement de professionnels de l’IT',
    },
    lead: {
      en: 'A platform for recruiting IT professionals and managing their assignments.',
      fr: 'Une plateforme de recrutement et de gestion de missions pour les professionnels de l’IT.',
    },
    stack: ['Node.js', 'Express', 'React', 'MongoDB'],
    cover: {
      image: vaHire,
      alt: {en: 'VA-Hire home page', fr: 'Page d’accueil de VA-Hire'},
    },
    links: {live: {url: 'https://va-hire.vercel.app/'}},
  },
  {
    slug: 'sapientia',
    name: 'Sapientia',
    // À confirmer : ton rôle exact, et ton droit d'en parler. Pas de capture :
    // elle montre une adresse e-mail. Le lien mène à une page de connexion.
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
    // À confirmer : ton rôle exact, l'accord d'Artifice Corporation pour en parler,
    // et le nom : le site écrit « COD'ARENA ».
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
      image: codarena,
      alt: {en: 'CodArena home page', fr: 'Page d’accueil de CodArena'},
    },
    links: {live: {url: 'https://codearena.ethiksolutions.com/'}},
  },
];
