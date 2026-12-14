const LIMIT = 5;
const WINDOW = 10 * 60_000;
/** Adresses retenues au plus : une attaque ne remplit pas la mémoire du serveur. */
export const MAX_KEYS = 1000;

/** Heures des derniers messages de chaque adresse. `Map` garde l'ordre d'arrivée. */
const sent = new Map<string, number[]>();

/**
 * 5 messages par 10 minutes et par adresse. Retenu dans la mémoire d'un serveur, et l'hébergeur
 * en lance plusieurs : cette limite ralentit un robot, elle ne l'arrête pas.
 */
export function allow(key: string, now: number): boolean {
  const recent = (sent.get(key) ?? []).filter((time) => now - time < WINDOW);
  const allowed = recent.length < LIMIT;
  if (allowed) recent.push(now);

  // Remise en fin de liste : la première adresse est toujours celle qui se tait depuis le plus
  // longtemps.
  sent.delete(key);
  if (sent.size >= MAX_KEYS) sent.delete(sent.keys().next().value!);
  sent.set(key, recent);
  return allowed;
}
