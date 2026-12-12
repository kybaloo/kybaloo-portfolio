import type {Domain} from './types';

// À confirmer pour les cinq domaines : `problem`, `action` et `tools`. Les textes
// sont une proposition de Claude : disent-ils bien ce que tu fais, avec tes mots ?
// Les outils viennent des CV et des projets : as-tu vraiment utilisé chacun d'eux ?
// Ils sont publiés parce que tu as validé la page ; relis-les avant la mise en ligne.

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
    tools: same([]),
    // À confirmer : as-tu d'autres missions de ce type ?
    seen: [
      {
        company: 'Ecobank Transnational',
        text: {
          en: 'Support for credit portfolio decisions, Ecobank Transnational',
          fr: 'Appui aux décisions sur les portefeuilles de crédit, Ecobank Transnational',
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
      en: ['REST APIs', 'data modelling', 'technical documentation'],
      fr: ['API REST', 'modélisation de données', 'documentation technique'],
    },
    seen: [{project: 'issuesync'}, {project: 'smartloan'}],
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
      'React',
      'Next.js',
      'Vue.js',
      'Angular',
      'Laravel',
      'ASP.NET Core',
      'Node.js',
      'Flutter',
    ]),
    seen: [
      {project: 'smartloan'},
      {project: 'univ-check'},
      {project: 'expo-mit'},
      {project: 'va-hire'},
    ],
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
    tools: same(['SQL Server', 'VBA', 'Excel', '.NET']),
    seen: [
      {
        company: 'Ecobank Transnational',
        text: {
          en: 'Loan portfolio risk indicators, Ecobank Transnational',
          fr: 'Indicateurs de risque des portefeuilles de prêts, Ecobank Transnational',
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
    tools: same(['Git', 'Docker', 'Jenkins']),
    // À confirmer : quel projet ou poste réel montre ce domaine ? Sans réponse, pas d'exemple.
    seen: [],
  },
];
