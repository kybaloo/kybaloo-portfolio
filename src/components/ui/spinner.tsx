import {clsx} from 'cn/lite';

/**
 * Attente : trois fils qui se tendent l'un après l'autre. Muet pour les
 * lecteurs d'écran, il accompagne toujours un texte (« Sending »).
 */
function Spinner({className, ...props}: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="spinner"
      aria-hidden="true"
      className={clsx(
        'inline-grid w-4.5 gap-0.75 *:h-[1.5px] *:origin-left *:animate-pull *:bg-primary',
        className,
      )}
      {...props}
    >
      <i />
      <i className="[animation-delay:140ms]" />
      <i className="[animation-delay:280ms]" />
    </span>
  );
}

export {Spinner};
