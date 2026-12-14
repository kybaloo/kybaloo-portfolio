import type {Localized} from '@/content/types';
import type {DiagramProps} from '../diagram';

// Les nœuds et les liens suivent le chemin d'une issue dans le code du paquet issuesync 1.0.0.
// `init()`, qui va droit de lib/index.js à github.js, n'est pas dessiné.

const WORDS = {
  en: {
    labelA:
      'The terminal and your code both call lib/index.js, which uses issueService and syncService. syncService also calls issueService. Both go through github.js to reach the GitHub REST API.',
    captionA:
      'The terminal holds no logic of its own: it reads the options, calls the library and prints the result. Whatever it can do, a program can do too.',
    labelB:
      'For each source issue: if its title is among the hundred most recent issues of the target, it is skipped and reported. Otherwise missing labels are created, then the issue, with a reference to its source.',
    captionB:
      'The check comes before any write, against the hundred most recent issues of the target. An issue whose title is among them stops there; the others go through two steps, in this order.',
    hundred: '100 most recent',
    yes: 'yes',
    no: 'no',
    code: 'your code',
    programs: 'CI, web app, editor',
    lib: '3 functions',
    list: 'list, labels',
    copy: 'issues, comments',
    api: 'REST API',
    source: 'source issue',
    same: 'same title',
    target: 'in the target?',
    skipped: 'skipped',
    reported: 'and reported',
    missing: 'missing ones',
    created: 'new issue',
    origin: '+ source reference',
  },
  fr: {
    labelA:
      'Le terminal et votre code appellent lib/index.js, qui s’appuie sur issueService et syncService. syncService appelle aussi issueService. Les deux passent par github.js pour joindre l’API REST de GitHub.',
    captionA:
      'Le terminal n’a aucune logique à lui : il lit les options, appelle la bibliothèque et affiche le résultat. Tout ce qu’il sait faire, un programme peut le faire aussi.',
    labelB:
      'Pour chaque issue source : si son titre figure parmi les cent issues les plus récentes de la cible, elle est ignorée et signalée. Sinon, les labels manquants sont créés, puis l’issue, avec la référence de sa source.',
    captionB:
      'La vérification passe avant toute écriture, sur les cent issues les plus récentes de la cible. Une issue dont le titre s’y trouve s’arrête là ; les autres traversent deux étapes, dans cet ordre.',
    hundred: '100 plus récentes',
    yes: 'oui',
    no: 'non',
    code: 'votre code',
    programs: 'CI, web, éditeur',
    lib: '3 fonctions',
    list: 'liste, labels',
    copy: 'issues, commentaires',
    api: 'API REST',
    source: 'issue source',
    same: 'même titre',
    target: 'dans la cible ?',
    skipped: 'ignorée',
    reported: 'et signalée',
    missing: 'ceux qui manquent',
    created: 'nouvelle issue',
    origin: '+ référence source',
  },
};
type Words = (typeof WORDS)['en'];

/** Qui appelle qui. */
const architecture = (w: Words): DiagramProps => ({
  label: w.labelA,
  caption: w.captionA,
  nodes: {
    cli: {title: 'cli.js', note: 'terminal'},
    code: {title: w.code, note: w.programs},
    lib: {title: 'lib/index.js', note: w.lib},
    issues: {title: 'issueService', note: w.list},
    sync: {title: 'syncService', note: w.copy},
    github: {title: 'github.js', note: 'Octokit'},
    api: {title: 'GitHub', note: w.api},
  },
  links: [
    ['cli', 'lib'],
    ['code', 'lib'],
    ['lib', 'issues'],
    ['lib', 'sync'],
    ['sync', 'issues'],
    ['issues', 'github'],
    ['sync', 'github'],
    ['github', 'api'],
  ],
  wide: {
    width: 1400,
    height: 320,
    boxes: {
      cli: [1, 10, 250],
      code: [1, 232, 250],
      lib: [350, 121, 230],
      issues: [680, 10, 250],
      sync: [680, 232, 250],
      github: [1030, 121, 160],
      api: [1249, 121, 150],
    },
  },
  tall: {
    width: 340,
    height: 644,
    boxes: {
      cli: [1, 2, 150],
      code: [171, 2, 168],
      lib: [60, 140, 220],
      issues: [1, 278, 132],
      sync: [164, 278, 175],
      github: [70, 426, 200],
      api: [70, 564, 200],
    },
  },
});

/** Ce qui arrive à une issue. Pas de commentaires : en 1.0.0, leur copie échoue toujours. */
const journey = (w: Words): DiagramProps => ({
  label: w.labelB,
  caption: w.captionB,
  nodes: {
    source: {title: w.source},
    ask: {title: w.same, note: w.target, decision: true},
    skipped: {title: w.skipped, note: w.reported},
    labels: {title: 'labels', note: w.missing},
    created: {title: w.created, note: w.origin},
  },
  links: [
    ['source', 'ask'],
    ['ask', 'skipped'],
    ['ask', 'labels'],
    ['labels', 'created'],
  ],
  wide: {
    width: 1400,
    height: 284,
    boxes: {
      source: [1, 40, 210],
      ask: [374, 40, 240],
      skipped: [389, 196, 210],
      labels: [777, 40, 230],
      created: [1169, 40, 230],
    },
    notes: [
      [374, 22, w.hundred],
      [514, 163, w.yes],
      [682, 64, w.no],
    ],
  },
  tall: {
    width: 340,
    height: 508,
    boxes: {
      source: [70, 2, 200],
      ask: [70, 140, 200],
      skipped: [1, 290, 150],
      labels: [171, 290, 168],
      created: [171, 428, 168],
    },
    notes: [
      [186, 115, w.hundred],
      [52, 258, w.yes],
      [262, 258, w.no],
    ],
  },
});

export const DIAGRAMS: Localized<Record<'architecture' | 'journey', DiagramProps>> = {
  en: {architecture: architecture(WORDS.en), journey: journey(WORDS.en)},
  fr: {architecture: architecture(WORDS.fr), journey: journey(WORDS.fr)},
};
