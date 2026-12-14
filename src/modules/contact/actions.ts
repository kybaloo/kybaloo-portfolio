'use server';

import {headers} from 'next/headers';
import {allow} from './rate-limit';
import {readValues, TRAP, validate, type ContactState, type Values} from './schema';
import {sendMessage} from './send';

/**
 * L'adresse du visiteur. Vercel écrit lui-même `x-forwarded-for` et écarte ce que le visiteur y
 * aurait mis. Derrière un autre hébergeur, qui ajouterait l'adresse à la suite, seule la dernière
 * est de lui : c'est elle qui compte. Elle ne sert qu'à la limite de fréquence.
 */
async function visitorAddress(): Promise<string> {
  const forwarded = (await headers()).get('x-forwarded-for') ?? '';
  return forwarded.split(',').at(-1)!.trim().slice(0, 64);
}

/**
 * Reçoit le formulaire. N'importe qui peut l'appeler sans passer par la page : rien de ce qui
 * arrive n'est cru, et la réponse ne dit rien du serveur.
 */
export async function submitContact(
  _previous: ContactState,
  data: FormData,
): Promise<ContactState> {
  // La réponse d'un vrai envoi : le robot n'apprend pas que le piège existe.
  if (data.get(TRAP)) {
    // Sans rien de son contenu : si un navigateur remplissait ce champ tout seul, cela se verrait.
    console.warn('[contact] champ piège rempli : message écarté');
    return {status: 'sent'};
  }

  const values = readValues(data);
  const errors = validate(values);
  if (errors) return {status: 'invalid', errors, values};
  if (!allow(await visitorAddress(), Date.now())) {
    return {status: 'failed', reason: 'too-many', values};
  }

  const message: Values = {
    name: values.name.trim(),
    email: values.email.trim(),
    subject: values.subject.trim(),
    message: values.message.trim(),
  };
  const {ok} = await sendMessage(message);
  return ok ? {status: 'sent'} : {status: 'failed', reason: 'unavailable', values};
}
