import gsap from 'gsap';
import type {RibbonPose} from './renderer';

/**
 * Temps du récit où chaque partie est entièrement là, sur les 92 de la ligne de temps.
 * `at` : celui où amener la scène quand le clavier l'atteint.
 */
export const BEATS = {
  pocket: {from: 0, to: 1, at: 0},
  domains: {from: 75, to: 92, at: 85},
} as const;

/**
 * Le récit de l'accueil, que le défilement fait avancer. Porté de
 * `docs/design/pages/fil-scene.js` ; les durées sont des parts du parcours, pas des secondes.
 *
 * Une partie qui n'est pas là est transparente, jamais `hidden` : un lecteur d'écran lit
 * toujours toute la page, et un lien atteint au clavier amène son temps (`mount.ts`).
 * Transparente, elle couvrirait encore les liens des autres : d'où `pointerEvents`.
 */
export function createStory(stage: HTMLElement, pose: RibbonPose): gsap.core.Timeline {
  const part = (name: string) => stage.querySelector(`[data-scene="${name}"]`)!;
  const all = (selector: string) => [...stage.querySelectorAll(selector)];

  const hero = part('hero');
  const pocket = part('pocket');
  const beyond = part('beyond');
  const domains = part('domains');
  const story = gsap.timeline({paused: true, defaults: {ease: 'none'}});

  // 1 → 2 : on entre dans le ruban, le titre redevient un plan
  story
    .to(pocket, {opacity: 0, duration: 6}, 1)
    .set(pocket, {pointerEvents: 'none'}, 5)
    .to(pose.calm, {pocket: 0, duration: 6}, 3)
    .to(pose, {zoom: 2.1, tilt: -0.06, twist: 1.5, duration: 34, ease: 'sine.inOut'}, 0);
  all('[data-line]').forEach((line, index) => {
    const away = [-38, 30, -26, 34][index];
    story.to(line, {xPercent: away, duration: 26, ease: 'power1.in'}, 0);
  });
  story
    .fromTo(
      all('[data-ink]'),
      {clipPath: 'inset(-20% -6% -30% -4%)'},
      {clipPath: 'inset(-20% -6% -30% 104%)', duration: 13, stagger: 1.4},
      4,
    )
    .to(hero, {scale: 1.22, duration: 26, ease: 'power1.in'}, 0)
    .to(hero, {opacity: 0, duration: 7}, 19)
    .to(pose, {front: 0.12, duration: 8}, 19)

    // 2 : au-delà du code
    .set(beyond, {opacity: 1, pointerEvents: 'auto'}, 25)
    .from(all('[data-word]'), {yPercent: 118, duration: 8, stagger: 2, ease: 'power3.out'}, 25)
    .to(pose.calm, {beyond: 1, duration: 6}, 28)
    .from(
      beyond.querySelector(':scope > p'),
      {opacity: 0, y: 24, duration: 6, ease: 'power2.out'},
      33,
    )
    .to(beyond, {opacity: 0, yPercent: -8, duration: 6, ease: 'power1.in'}, 50)
    .set(beyond, {pointerEvents: 'none'}, 54)
    .to(pose.calm, {beyond: 0, duration: 6}, 52)

    // 3 : les fils se rangent sur cinq lignes
    .to(pose, {order: 1, duration: 24, ease: 'sine.inOut'}, 48)
    .set(domains, {opacity: 1, pointerEvents: 'auto'}, 56)
    .from(
      all('[data-row] h3'),
      {clipPath: 'inset(-10% 100% -20% 0)', duration: 8, stagger: 1.6, ease: 'power2.out'},
      58,
    )
    .from(all('[data-row] p'), {opacity: 0, duration: 5, stagger: 1.6}, 63)
    // Un temps d'arrêt : les cinq lignes se lisent avant que la page ne reparte.
    .to({}, {duration: 14}, 78);

  return story;
}
