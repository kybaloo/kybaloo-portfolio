import {cn} from 'cn';
import {describe, expect, it} from 'vitest';
import {buttonVariants} from '@/components/ui/button';

const VARIANTS = ['default', 'ivory', 'link'] as const;
const SIZES = ['default', 'sm'] as const;

describe('buttonVariants', () => {
  // Un lien porte ces classes telles quelles : si deux se contredisaient,
  // l'ordre de la feuille de style choisirait à notre place.
  it.each(VARIANTS.flatMap((variant) => SIZES.map((size) => ({variant, size}))))(
    '$variant, $size : aucune classe n’en contredit une autre',
    ({variant, size}) => {
      const classes = buttonVariants({variant, size});
      expect(cn(classes).split(' ').sort()).toEqual(classes.split(' ').sort());
    },
  );

  it('48 px, 44 px en compact, 44 px pour un lien', () => {
    expect(buttonVariants()).toContain('min-h-12');
    expect(buttonVariants({size: 'sm'})).toContain('min-h-11');
    expect(buttonVariants({variant: 'link'})).toContain('min-h-11');
  });
});
