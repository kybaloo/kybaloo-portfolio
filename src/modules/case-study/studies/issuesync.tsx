import {cn} from 'cn';
import {useTranslations} from 'next-intl';
import {buttonVariants} from '@/components/ui/button';
import {getProject} from '@/content';
import type {Localized} from '@/content/types';
import type {Locale} from '@/i18n/routing';
import {Choices} from '../choices';
import {CodeExtract, type Passage} from '../code-extract';
import {Command} from '../command';
import {Cover} from '../cover';
import {Diagram} from '../diagram';
import {Install} from '../install';
import {Limits} from '../limits';
import {Part, Wrap} from '../part';
import {Statement} from '../statement';
import {DIAGRAMS} from './issuesync-diagrams';

// Chaque phrase a été vérifiée dans le paquet publié, issuesync 1.0.0. À relire à chaque
// nouvelle version : la copie des commentaires, par exemple, échoue dans celle-ci.

const EN = {
  facts: {
    role: 'Author, only contributor',
    released: 'June 2025, version 1.0.0',
    licence: 'MIT, open source',
  },
  context:
    'A project lives in an internal repository and in the one its client sees, or gets forked. The code moves easily. Its issues stay behind.',
  objectives: {
    title: 'What the tool had to do',
    list: [
      'List and filter the issues of a repository, by state and by label.',
      'Copy them elsewhere with their labels and comments.',
      'Run a second time without creating everything twice.',
      'Work from a terminal as well as from code.',
    ],
  },
  command: {
    title: 'One command does it',
    text: 'Here, a team shares with its client only the issues that concern them.',
    notes: [
      'Copy, and leave the source untouched',
      'Where the issues are',
      'Where they go',
      'Only these ones',
      'Without comments: see the limits',
    ],
  },
  architecture: 'One library, two ways in',
  journey: 'What happens to one issue',
  choices: {
    title: 'The choices, and their price',
    list: [
      {
        title: 'The title is the identity',
        gives: 'No database and no state file. The copy can run again from any machine.',
        costs:
          'A renamed issue is copied a second time. So is an issue whose copy is no longer among the hundred most recent of the target.',
      },
      {
        title: 'Every copy keeps its origin',
        gives: 'A reference to the source issue, at the bottom of its text.',
        costs: 'The copy belongs to the account that creates it, not to the original author.',
      },
      {
        title: 'Labels come first',
        gives:
          'Missing labels are created with their colour and description, so the issue arrives already sorted.',
        costs: 'More calls to the GitHub API for each labelled issue.',
      },
    ],
  },
  code: {
    title: 'In the code',
    text: 'Two passages keep the promise: no duplicates among the hundred most recent issues of the target, and no lost origin.',
    link: 'Open the file',
  },
  limits: {
    title: 'What it does not do yet',
    list: [
      {
        name: 'Comments',
        text: (
          <>
            Version 1.0.0 does not copy them: that step fails, and stops the run after the first new
            issue. The <Option /> option leaves it out.
          </>
        ),
      },
      {
        name: 'Very large repositories',
        text: 'Each run reads the hundred most recent issues of the source: beyond that, filter by label. It compares them with the hundred most recent of the target: beyond that, an issue can be copied twice.',
      },
      {
        name: 'Pull requests',
        text: 'GitHub lists them among the issues: they count towards each hundred, and are copied as issues.',
      },
      {name: 'Issue state', text: 'A closed issue arrives open in the target repository.'},
    ],
  },
  release: 'Version 1.0.0 has been on npm since June 2025.',
  token: (
    <>
      It needs a GitHub token, read from the <code>GITHUB_TOKEN</code> variable or a{' '}
      <code>.env</code> file.
    </>
  ),
};

const FR: typeof EN = {
  facts: {
    role: 'Auteur, seul contributeur',
    released: 'Juin 2025, version 1.0.0',
    licence: 'MIT, open source',
  },
  context:
    'Un projet vit dans un dépôt interne et dans celui que voit son client, ou donne naissance à un fork. Le code suit facilement. Les issues, elles, restent derrière.',
  objectives: {
    title: 'Ce que l’outil devait faire',
    list: [
      'Lister et filtrer les issues d’un dépôt, par état et par label.',
      'Les copier ailleurs avec leurs labels et leurs commentaires.',
      'Pouvoir être relancé sans tout créer en double.',
      'S’utiliser dans un terminal comme dans du code.',
    ],
  },
  command: {
    title: 'Une seule commande',
    text: 'Ici, une équipe partage avec son client les seules issues qui le concernent.',
    notes: [
      'Copier, sans toucher à la source',
      'D’où viennent les issues',
      'Où elles vont',
      'Celles-ci seulement',
      'Sans les commentaires : voir les limites',
    ],
  },
  architecture: 'Une bibliothèque, deux entrées',
  journey: 'Le trajet d’une issue',
  choices: {
    title: 'Les choix, et leur prix',
    list: [
      {
        title: 'Le titre sert d’identité',
        gives:
          'Ni base de données, ni fichier d’état. On peut relancer la copie depuis n’importe quelle machine.',
        costs:
          'Une issue renommée est copiée une seconde fois. Une issue dont la copie n’est plus parmi les cent plus récentes de la cible l’est aussi.',
      },
      {
        title: 'Chaque copie garde son origine',
        gives: 'La référence de l’issue source, en bas de son texte.',
        costs: 'La copie appartient au compte qui la crée, pas à l’auteur d’origine.',
      },
      {
        title: 'Les labels d’abord',
        gives:
          'Les labels manquants sont créés avec leur couleur et leur description, puis l’issue arrive déjà classée.',
        costs: 'Des appels de plus à l’API de GitHub pour chaque issue qui porte un label.',
      },
    ],
  },
  code: {
    title: 'Dans le code',
    text: 'Deux passages tiennent la promesse : ne pas créer de doublon parmi les cent issues les plus récentes de la cible, et ne pas perdre l’origine.',
    link: 'Ouvrir le fichier',
  },
  limits: {
    title: 'Ce qu’il ne fait pas encore',
    list: [
      {
        name: 'Les commentaires',
        text: (
          <>
            La version 1.0.0 ne les copie pas : cette étape échoue, et arrête la copie après la
            première nouvelle issue. L’option <Option /> la retire.
          </>
        ),
      },
      {
        name: 'Les très gros dépôts',
        text: 'Chaque passage lit les cent issues les plus récentes de la source : au-delà, il faut filtrer par label. Il les compare aux cent plus récentes de la cible : au-delà, une issue peut être copiée deux fois.',
      },
      {
        name: 'Les pull requests',
        text: 'GitHub les range parmi les issues : elles comptent dans les cent, et sont copiées comme des issues.',
      },
      {name: 'L’état des issues', text: 'Une issue fermée arrive ouverte dans le dépôt cible.'},
    ],
  },
  release: 'La version 1.0.0 est sur npm depuis juin 2025.',
  token: (
    <>
      Il lui faut un jeton GitHub, lu dans la variable <code>GITHUB_TOKEN</code> ou dans un fichier{' '}
      <code>.env</code>.
    </>
  ),
};

const TEXT: Localized<typeof EN> = {en: EN, fr: FR};

const COMMAND = [
  'issuesync sync',
  '--source-owner internal --source-repo app',
  '--target-owner client --target-repo app',
  '--labels client-visible',
  '--no-sync-comments',
];

function Option() {
  // D'un bloc tant qu'elle tient sur une ligne : sinon elle se couperait à un tiret. La classe
  // `inline-block`, elle, prendrait aussi la largeur de notre espacement `block`.
  return (
    <code className="inline-flex max-w-full text-[0.95em] wrap-anywhere">--no-sync-comments</code>
  );
}

// lib/services/syncService.js, lignes 104 à 108, puis 121 à 125 : signe pour signe.
const PASSAGES: Passage[] = [
  {
    code: [
      '// Skip if issue already exists in target (by title)',
      'if (targetIssuesTitles.includes(issue.title)) {',
      '  skippedIssues.push(issue);',
      '  continue;',
      '}',
    ].join('\n'),
    key: 'targetIssuesTitles.includes(issue.title)',
  },
  {
    code: [
      'body: `${',
      '  issue.body || ""',
      '}\\n\\n---\\n*Synchronized from ${sourceOwner}/${sourceRepo}#${',
      '  issue.number',
      '}*`,',
    ].join('\n'),
    key: '*Synchronized from ${sourceOwner}/${sourceRepo}#${\n  issue.number\n}*',
  },
];

const SECTION = 'pt-section-lg';

export function IssueSyncStudy({locale}: {locale: Locale}) {
  const t = useTranslations('study');
  const tPreview = useTranslations('preview');
  const text = TEXT[locale];
  const diagrams = DIAGRAMS[locale];
  const project = getProject('issuesync')!;

  return (
    <>
      <Cover
        project={project}
        facts={[
          {label: t('role'), value: text.facts.role},
          {label: t('released'), value: text.facts.released},
          {label: t('licence'), value: text.facts.licence},
          {label: t('builtWith'), value: project.stack.join(', ')},
        ]}
      />

      {/* Deux phrases qui se passent de titre à l'œil, mais pas au lecteur d'écran. */}
      <Part id="context" className={SECTION}>
        <Wrap className="grid gap-x-6 md:grid-cols-2">
          <h2 className="sr-only">{tPreview('context')}</h2>
          <p className="text-lg md:col-start-2">{text.context}</p>
        </Wrap>
      </Part>
      <Part id="problem" className="pt-8">
        <Wrap>
          <h2 className="sr-only">{tPreview('problem')}</h2>
          <Statement>{project.problem![locale]}</Statement>
        </Wrap>
      </Part>

      <Part id="objectives" className="pt-block">
        <Wrap className="grid gap-x-6 gap-y-8 md:grid-cols-2">
          <h2 className="text-xl">{text.objectives.title}</h2>
          <ul>
            {text.objectives.list.map((goal) => (
              <li key={goal} className="border-t py-3.5 last:border-b">
                {goal}
              </li>
            ))}
          </ul>
        </Wrap>
      </Part>

      <Part id="solution" className={SECTION}>
        <Wrap className="grid gap-x-6 gap-y-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <h2 className="text-2xl">{text.command.title}</h2>
          <p className="self-end text-muted-foreground">{text.command.text}</p>
        </Wrap>
        <Command lines={COMMAND.map((code, i) => ({code, note: text.command.notes[i]!}))} />
      </Part>

      <Part id="architecture" className={SECTION}>
        <Wrap>
          <h2 className="text-2xl">{text.architecture}</h2>
          <Diagram {...diagrams.architecture} />
          <h2 className={cn('text-2xl', SECTION)}>{text.journey}</h2>
          <Diagram {...diagrams.journey} />
        </Wrap>
      </Part>

      <Part id="decisions" className={SECTION}>
        <Wrap>
          <h2 className="text-2xl">{text.choices.title}</h2>
          <Choices choices={text.choices.list} />
        </Wrap>
      </Part>

      <Part id="implementation" className={SECTION}>
        <Wrap className="grid gap-x-6 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className="text-2xl">{text.code.title}</h2>
            <p className="mt-6 text-muted-foreground">{text.code.text}</p>
            <a
              href="https://github.com/kybaloo/issuesync/blob/master/lib/services/syncService.js"
              target="_blank"
              rel="noopener"
              className={cn(buttonVariants({variant: 'link'}), 'mt-4')}
            >
              {text.code.link}
            </a>
          </div>
          <CodeExtract file="syncService.js" passages={PASSAGES} />
        </Wrap>
      </Part>

      <Part id="tradeoffs" className={SECTION}>
        <Wrap>
          <h2 className="text-2xl">{text.limits.title}</h2>
          <Limits limits={text.limits.list} />
        </Wrap>
      </Part>

      {/* Hors des parties du brief : ni résultat, ni leçon, seulement de quoi l'essayer. */}
      <section className={SECTION}>
        <Wrap>
          <Statement as="h2">{text.release}</Statement>
          <Install command="npm install -g issuesync" />
          <p className="mt-4 max-w-[66ch] text-muted-foreground">{text.token}</p>
        </Wrap>
      </section>
    </>
  );
}
