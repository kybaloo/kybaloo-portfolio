import {describe, expect, it} from 'vitest';
import type {Project} from '@/content/types';
import {previewOf} from '@/modules/projects/preview';

const image = {
  src: '/capture.webp',
  width: 1400,
  height: 875,
  blurDataURL: 'data:image/webp;base64,AAAA',
};
const full: Project = {
  slug: 'essai',
  name: 'Essai',
  status: 'draft',
  featured: 1,
  category: 'software',
  tagline: {en: 'tagline en', fr: 'tagline fr'},
  lead: {en: 'lead en', fr: 'lead fr'},
  context: {en: 'context en', fr: 'context fr'},
  problem: {en: 'problem en', fr: 'problem fr'},
  solution: {en: 'solution en', fr: 'solution fr'},
  role: {en: 'role en', fr: 'role fr'},
  contributions: {en: ['one', 'two'], fr: ['un', 'deux']},
  stack: ['Node.js', 'yargs'],
  cover: {
    image: {en: {...image, src: '/capture-en.webp'}, fr: image},
    alt: {en: 'alt en', fr: 'alt fr'},
    illustration: true,
  },
  links: {
    live: {url: 'https://example.com', label: {en: 'label en', fr: 'label fr'}},
    source: 'https://example.com/source',
  },
};
const bare: Project = {
  slug: 'nu',
  name: 'Nu',
  status: 'published',
  category: 'platforms',
  tagline: {en: 'tagline en', fr: 'tagline fr'},
  lead: {en: 'lead en', fr: 'lead fr'},
  stack: ['PHP'],
  links: {},
};

describe('ce que l’aperçu envoie au navigateur', () => {
  it('les rubriques dans l’ordre de la conception, dans une seule langue', () => {
    expect(previewOf(full, 'fr', true)).toEqual({
      slug: 'essai',
      name: 'Essai',
      category: 'software',
      lead: 'lead fr',
      facts: [
        {key: 'context', text: 'context fr'},
        {key: 'problem', text: 'problem fr'},
        {key: 'solution', text: 'solution fr'},
        {key: 'role', text: 'role fr'},
        {key: 'contributions', text: ['un', 'deux']},
        {key: 'stack', text: 'Node.js, yargs'},
      ],
      cover: {
        src: '/capture.webp',
        width: 1400,
        height: 875,
        alt: 'alt fr',
        illustration: true,
      },
      study: true,
      live: {url: 'https://example.com', label: 'label fr'},
      source: 'https://example.com/source',
    });
  });

  it('rien de plus que ce qu’il montre', () => {
    const sent = JSON.stringify(previewOf(full, 'en', true));
    for (const hidden of ['draft', 'featured', 'tagline', ' fr', 'blurDataURL']) {
      expect(sent, hidden).not.toContain(hidden);
    }
  });

  it('une rubrique sans texte n’existe pas, un lien sans adresse non plus', () => {
    expect(JSON.parse(JSON.stringify(previewOf(bare, 'en', false)))).toEqual({
      slug: 'nu',
      name: 'Nu',
      category: 'platforms',
      lead: 'lead en',
      facts: [{key: 'stack', text: 'PHP'}],
      study: false,
    });
    const blank = previewOf(
      {...bare, problem: {en: ' ', fr: ' '}, contributions: {en: [], fr: []}, stack: []},
      'en',
      false,
    );
    expect(blank.facts).toEqual([]);
  });
});
