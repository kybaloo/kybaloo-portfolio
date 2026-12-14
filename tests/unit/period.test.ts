import {describe, expect, it} from 'vitest';
import {formatPeriod} from '@/content/period';

describe('formatPeriod', () => {
  it.each([
    [{from: '2024-11'}, 'Since November 2024', 'Depuis novembre 2024'],
    // Même année : elle n'est écrite qu'une fois.
    [{from: '2024-05', to: '2024-11'}, 'May to November 2024', 'Mai à novembre 2024'],
    [{from: '2023-05', to: '2024-02'}, 'May 2023 to February 2024', 'Mai 2023 à février 2024'],
    [{from: '2022-07', to: '2022-07'}, 'July 2022', 'Juillet 2022'],
  ] as const)('%o', (period, en, fr) => {
    expect(formatPeriod(period, 'en')).toBe(en);
    expect(formatPeriod(period, 'fr')).toBe(fr);
  });
});
