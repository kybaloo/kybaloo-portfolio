import {expect, it} from 'vitest';
import {leaveDuration, swipeOutcome} from '@/modules/projects/swipe';

it('le panneau se ferme au-delà de 30 % de sa hauteur', () => {
  const still = {height: 1000, velocity: 0, restMs: 0};
  expect(swipeOutcome({...still, distance: 310})).toBe('close');
  expect(swipeOutcome({...still, distance: 290})).toBe('return');
  // Loin, il se ferme même si le doigt s'est arrêté.
  expect(swipeOutcome({...still, distance: 310, restMs: 500})).toBe('close');
});

it('il se ferme aussi sur un lancer de plus de 0,4 px par ms', () => {
  const short = {distance: 100, height: 1000};
  expect(swipeOutcome({...short, velocity: 0.5, restMs: 10})).toBe('close');
  expect(swipeOutcome({...short, velocity: 0.3, restMs: 10})).toBe('return');
  // Un lancer vers le haut n'en est pas un.
  expect(swipeOutcome({...short, velocity: -0.5, restMs: 10})).toBe('return');
});

it('un doigt arrêté avant de lâcher ne lance rien', () => {
  const thrown = {distance: 100, height: 1000, velocity: 0.5};
  expect(swipeOutcome({...thrown, restMs: 95})).toBe('return');
  expect(swipeOutcome({...thrown, restMs: 90})).toBe('close');
});

it('la sortie garde l’élan du doigt, entre 140 et 260 ms', () => {
  expect(leaveDuration({distance: 350, height: 750, velocity: 0})).toBe(250);
  expect(leaveDuration({distance: 350, height: 750, velocity: 2})).toBe(200);
  expect(leaveDuration({distance: 100, height: 1000, velocity: 0.5})).toBe(260);
  expect(leaveDuration({distance: 350, height: 750, velocity: 8})).toBe(140);
});
