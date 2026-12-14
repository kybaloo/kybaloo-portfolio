/** Au-delà de cette part de sa hauteur, le panneau se ferme. */
const FAR = 0.3;
/** Vitesse à partir de laquelle un geste est un lancer, en px par ms. */
const THROWN = 0.4;
/** Un doigt immobile depuis plus longtemps, en ms, ne lance plus rien. */
const RESTED = 90;

interface Release {
  /** Distance parcourue vers le bas, en px. */
  distance: number;
  /** Hauteur du panneau, en px. */
  height: number;
  /** Vitesse vers le bas, en px par ms. */
  velocity: number;
  /** Temps depuis le dernier mouvement du doigt, en ms. */
  restMs: number;
}

/** Ce que devient le panneau quand le doigt le lâche. */
export function swipeOutcome({distance, height, velocity, restMs}: Release): 'close' | 'return' {
  const thrown = restMs <= RESTED && velocity > THROWN;
  return thrown || distance > height * FAR ? 'close' : 'return';
}

/** Durée de la sortie, en ms : le panneau garde l'élan du doigt, entre 140 et 260 ms. */
export function leaveDuration({distance, height, velocity}: Omit<Release, 'restMs'>): number {
  const slowest = 1.6;
  return Math.round(
    Math.max(140, Math.min(260, (height - distance) / Math.max(velocity, slowest))),
  );
}
