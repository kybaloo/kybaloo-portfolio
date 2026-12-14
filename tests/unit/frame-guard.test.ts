import {describe, expect, it} from 'vitest';
import {createFrameGuard} from '@/fil/scene/guard';

type Guard = ReturnType<typeof createFrameGuard>;

/** Une image toutes les `ms` pendant `seconds`, à partir de `from` ; renvoie le dernier état. */
function run(guard: Guard, ms: number, seconds: number, from = 0) {
  let pace = guard.frame(from);
  for (let now = from + ms; now <= from + seconds * 1000; now += ms) pace = guard.frame(now);
  return pace;
}

describe('createFrameGuard', () => {
  it('laisse tous les fils à un appareil rapide', () => {
    expect(run(createFrameGuard(), 16, 10)).toBe('full');
  });

  it('attend deux mauvaises secondes de suite', () => {
    expect(run(createFrameGuard(), 30, 1.4)).toBe('full');
    expect(run(createFrameGuard(), 30, 3)).toBe('half');
  });

  it('fige le ruban si la moitié des fils ne suffit pas', () => {
    expect(run(createFrameGuard(), 30, 6)).toBe('frozen');
  });

  it('garde la moitié des fils quand elle suffit', () => {
    const guard = createFrameGuard();
    expect(run(guard, 30, 3)).toBe('half');
    expect(run(guard, 16, 10, 3000)).toBe('half');
  });

  it('ne compte pas un à-coup isolé', () => {
    const guard = createFrameGuard();
    // Toutes les 4 s, 800 ms sans image : une seconde ratée, puis trois bonnes.
    for (let start = 0; start < 40_000; start += 4000) {
      expect(run(guard, 16, 3.2, start)).toBe('full');
    }
  });

  it('compte en temps réel : peu d’images très lentes suffisent', () => {
    expect(run(createFrameGuard(), 400, 5)).toBe('half');
  });

  it('une pause ne compte pas, et remet les secondes à zéro', () => {
    const guard = createFrameGuard();
    expect(run(guard, 30, 1.8)).toBe('full'); // une mauvaise seconde, déjà
    guard.pause();
    // Une minute plus tard : le trou n'est pas une image lente, et il en faut deux autres.
    expect(run(guard, 30, 1.8, 60_000)).toBe('full');
    expect(run(guard, 30, 1.2, 61_830)).toBe('half');
  });

  it('une pause ne rend pas ses fils à un appareil lent', () => {
    const guard = createFrameGuard();
    run(guard, 30, 6);
    guard.pause();
    expect(run(guard, 16, 5, 60_000)).toBe('frozen');
  });
});
