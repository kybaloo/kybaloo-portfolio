/**
 * Champs du formulaire et leurs règles, partagés par le navigateur et le serveur. Écrits à la
 * main : une bibliothèque pèserait plus que le reste de la page pour quatre champs.
 */
export const FIELDS = ['name', 'email', 'subject', 'message'] as const;

export type FieldId = (typeof FIELDS)[number];
export type ErrorCode = 'required' | 'email' | 'too-long';
export type Values = Record<FieldId, string>;
export type Errors = Partial<Record<FieldId, ErrorCode>>;

export type ContactState =
  | {status: 'idle' | 'sent'}
  | {status: 'invalid'; errors: Errors; values: Values}
  | {status: 'failed'; reason: 'unavailable' | 'too-many'; values: Values};

export const MAX_LENGTH: Record<FieldId, number> = {
  name: 120,
  email: 254,
  subject: 160,
  message: 5000,
};

/** Champ piège : caché aux visiteurs, un robot le remplit. */
export const TRAP = 'website';

/** Une seule adresse, sans nom ni séparateur : elle devient l'adresse de réponse. */
const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[^\s@.,;:<>()[\]"\\]+(?:\.[^\s@.,;:<>()[\]"\\]+)+$/;
const LINE_BREAK = /[\n\v\f\r\u0085\u2028\u2029]/;

/** Les quatre champs, et rien d'autre de ce que la requête contient. */
export function readValues(data: FormData): Values {
  const read = (id: FieldId) => {
    const value = data.get(id);
    // Un formulaire envoie ses retours à la ligne sur deux caractères : la limite en compterait
    // plus que le visiteur.
    return typeof value === 'string' ? value.replaceAll('\r\n', '\n') : '';
  };
  return {
    name: read('name'),
    email: read('email'),
    subject: read('subject'),
    message: read('message'),
  };
}

export function errorOf(id: FieldId, value: string): ErrorCode | undefined {
  // Avant tout le reste : aucune expression ne parcourt un texte démesuré.
  if (value.length > MAX_LENGTH[id]) return 'too-long';
  const text = value.trim();
  if (!text) return 'required';
  if (id === 'email' && !EMAIL.test(text)) return 'email';
  // Un champ d'une ligne n'en contient jamais deux : la requête ne vient pas du formulaire.
  if (id !== 'message' && LINE_BREAK.test(text)) return 'required';
  return undefined;
}

/** Les erreurs, ou rien si le message peut partir. */
export function validate(values: Values): Errors | undefined {
  const errors: Errors = {};
  for (const id of FIELDS) {
    const error = errorOf(id, values[id]);
    if (error) errors[id] = error;
  }
  return Object.keys(errors).length > 0 ? errors : undefined;
}
