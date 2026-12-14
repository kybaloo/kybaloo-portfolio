/** `half` : un fil sur deux. `frozen` : le ruban ne bouge plus de lui-même. */
export type Pace = 'full' | 'half' | 'frozen';

export interface FrameGuard {
  /** À appeler à chaque image dessinée, avec l'heure en ms. */
  frame(now: number): Pace;
  /** Rien n'est dessiné : le temps qui passe n'est pas une image lente. */
  pause(): void;
}

/** Au-delà, en ms par image, l'appareil ne suit pas. */
const SLOW = 24;
/** Mise en route et changement d'allure : des images lentes y sont normales. */
const WARM_UP = 500;

/**
 * Allège le ruban quand l'appareil peine : deux secondes de suite trop lentes, et il
 * perd un fil sur deux ; deux autres, et il se fige. La durée est comptée en temps
 * réel, pas en images, et un à-coup isolé ne compte pas. Ce qui est perdu ne revient
 * pas : le ruban hésiterait sans fin entre deux allures.
 */
export function createFrameGuard(): FrameGuard {
  let pace: Pace = 'full';
  /** Heure à partir de laquelle on compte. Absente après une pause. */
  let from: number | undefined;
  let second = 0;
  let frames = 0;
  let slowSeconds = 0;

  const restart = (now: number) => {
    from = now + WARM_UP;
    frames = 0;
    slowSeconds = 0;
  };

  return {
    frame(now) {
      if (pace === 'frozen') return pace;
      if (from === undefined) {
        restart(now);
        return pace;
      }
      if (now <= from) return pace;

      if (frames++ === 0) second = now;
      const elapsed = now - second;
      if (elapsed <= 1000) return pace;

      const average = elapsed / (frames - 1);
      frames = 0;
      slowSeconds = average > SLOW ? slowSeconds + 1 : 0;
      if (slowSeconds > 1) {
        pace = pace === 'full' ? 'half' : 'frozen';
        restart(now);
      }
      return pace;
    },
    pause() {
      from = undefined;
    },
  };
}
