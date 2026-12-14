import {describe, expect, it} from 'vitest';
import {MAX_LENGTH, readValues, validate, type FieldId} from '@/modules/contact/schema';

const valid = {
  name: 'Ada',
  email: 'ada@example.com',
  subject: 'Hello',
  message: 'Two lines\nof text',
};
const check = (change: Partial<Record<FieldId, string>>) => validate({...valid, ...change});

describe('validate', () => {
  it('accepte un message complet, lignes du message comprises', () => {
    expect(validate(valid)).toBeUndefined();
  });

  it('demande chaque champ vide ou fait d’espaces', () => {
    expect(validate({name: '', email: ' ', subject: '\t', message: '\n'})).toEqual({
      name: 'required',
      email: 'required',
      subject: 'required',
      message: 'required',
    });
  });

  it.each([
    'a@b',
    'ada',
    'ada@example.',
    'ada@example.com.',
    'ada@example..com',
    'ada@.example.com',
    '@example.com',
    'a b@example.com',
    'a@b.c,d@e.f',
  ])('refuse l’adresse « %s »', (email) => {
    expect(check({email})).toEqual({email: 'email'});
  });

  it('accepte un sous-domaine', () => {
    expect(check({email: 'ada.l+site@mail.example.co.uk'})).toBeUndefined();
  });

  it('refuse une adresse suivie d’une seconde, ou d’un nom', () => {
    expect(check({email: 'ada@example.com, eve@example.com'})).toEqual({email: 'email'});
    expect(check({email: 'Ada <ada@example.com>'})).toEqual({email: 'email'});
  });

  it.each([
    ['name', 120],
    ['email', 254],
    ['subject', 160],
    ['message', 5000],
  ] as const)('arrête %s à %i caractères', (id, max) => {
    expect(MAX_LENGTH[id]).toBe(max);
    const tail = id === 'email' ? '@example.com' : '';
    const ofLength = (length: number) => 'a'.repeat(length - tail.length) + tail;
    expect(check({[id]: ofLength(max)})).toBeUndefined();
    expect(check({[id]: ofLength(max + 1)})).toEqual({[id]: 'too-long'});
  });

  // Un champ d'une ligne n'en contient jamais : seule une requête forgée en envoie.
  it.each(['\n', '\r', '\r\n', '\u2028'])('refuse un retour à la ligne (%j)', (br) => {
    expect(check({name: `Ada${br}Bcc: x`})).toEqual({name: 'required'});
    expect(check({subject: `Hello${br}Bcc: x`})).toEqual({subject: 'required'});
    expect(check({email: `ada@example.com${br}x`})).toEqual({email: 'email'});
  });
});

describe('readValues', () => {
  it('ne garde que les quatre champs, en texte', () => {
    const data = new FormData();
    data.set('name', 'Ada');
    data.set('email', new File(['x'], 'x.txt'));
    data.set('to', 'eve@example.com');
    expect(readValues(data)).toEqual({name: 'Ada', email: '', subject: '', message: ''});
  });

  it('compte un retour à la ligne pour un caractère, comme le navigateur', () => {
    const data = new FormData();
    data.set('message', 'a\r\nb');
    expect(readValues(data).message).toBe('a\nb');
  });
});
