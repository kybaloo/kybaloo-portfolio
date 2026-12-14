import type {ReactNode} from 'react';

/** Une phrase en grand, qui porte la partie à elle seule. `h2` quand elle lui sert de titre. */
export function Statement({as: Tag = 'p', children}: {as?: 'p' | 'h2'; children: ReactNode}) {
  return (
    // `min` : avec un texte très agrandi, le plus long mot tient encore sur un téléphone.
    <Tag className="max-w-[19ch] font-display text-[clamp(min(1.875rem,10vw),4.6vw,4.5rem)]/[1.04] font-bold tracking-[-0.035em] text-balance [&:lang(fr)]:[font-stretch:92%]">
      {children}
    </Tag>
  );
}
