import 'server-only';
import {createHash} from 'node:crypto';
import type {Values} from './schema';

/** Au-delà, le visiteur a sa réponse : le message n'est pas parti. */
const TIMEOUT = 8000;
/** Expéditeur d'essai de Resend : il n'écrit qu'au titulaire du compte, sans domaine à vérifier. */
const TEST_SENDER = 'Portfolio <onboarding@resend.dev>';

/** Sans ces deux variables, la page ne montre que l'adresse e-mail. */
export function isContactConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO);
}

/** Un seul appel, sans nouvel essai. `ok` seulement si Resend a accepté le message. */
export async function sendMessage({name, email, subject, message}: Values): Promise<{ok: boolean}> {
  if (!isContactConfigured()) {
    console.error('[contact] RESEND_API_KEY ou CONTACT_TO manque : rien n’est envoyé');
    return {ok: false};
  }

  // `||` et non `??` : copiée de `.env.example`, une variable est vide plutôt qu'absente.
  const body = JSON.stringify({
    from: process.env.CONTACT_FROM || TEST_SENDER,
    to: [process.env.CONTACT_TO],
    reply_to: email,
    subject,
    // Texte brut : rien de ce que le visiteur écrit n'est interprété.
    text: `${message}\n\n${name}\n${email}`,
  });

  try {
    // RESEND_API_URL ne sert qu'aux tests : scripts/e2e.mjs y met un faux Resend.
    const url = process.env.RESEND_API_URL || 'https://api.resend.com';
    const response = await fetch(`${url}/emails`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        // Accepté après le délai, puis renvoyé par le visiteur : Resend reconnaît le même message
        // et ne le livre qu'une fois.
        'Idempotency-Key': createHash('sha256').update(body).digest('hex'),
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT),
    });
    // Le code seulement : la réponse de Resend peut citer une adresse.
    if (!response.ok) console.error(`[contact] Resend refuse le message : ${response.status}`);
    return {ok: response.ok};
  } catch (error) {
    console.error(`[contact] Resend ne répond pas : ${error instanceof Error ? error.name : '?'}`);
    return {ok: false};
  }
}
