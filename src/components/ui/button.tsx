import {Button as ButtonPrimitive} from '@base-ui/react/button';
import {cva, type VariantProps} from 'class-variance-authority';

/**
 * Pour un lien, poser ces classes sur `Link` : `<Link className={buttonVariants()}>`.
 * `Button` impose le rôle « button », même rendu en `<a>`.
 *
 * Aucune classe n'en contredit une autre : le résultat s'emploie sans `cn`.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap select-none data-disabled:cursor-not-allowed data-disabled:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground not-data-disabled:hover:bg-mint-light data-disabled:bg-muted',
        /** Sur la forêt, où la menthe se détache mal, et pour Menu et Fermer. */
        ivory:
          'bg-foreground text-background not-data-disabled:hover:bg-ivory-light data-disabled:bg-muted',
        /** Action secondaire : un fil sous la dernière ligne, qui s'épaissit au survol. */
        link: 'relative min-h-11 font-medium text-foreground not-data-disabled:hover:text-mint-light not-data-disabled:active:text-mint-light after:absolute after:inset-x-0 after:bottom-2.75 after:h-0.5 after:origin-bottom after:scale-y-50 after:bg-primary after:[transition:scale_350ms_var(--ease-out)] not-data-disabled:hover:after:scale-y-100 not-data-disabled:active:after:scale-y-100 in-[.on-forest]:after:bg-foreground in-[.on-forest]:not-data-disabled:hover:text-ivory-light in-[.on-forest]:not-data-disabled:active:text-ivory-light',
      },
      size: {default: '', sm: ''},
    },
    compoundVariants: [
      {
        variant: ['default', 'ivory'],
        className:
          'rounded-full [transition:scale_140ms_var(--ease-out),background-color_180ms_ease] not-data-disabled:motion-safe:active:scale-97 data-disabled:has-data-[slot=spinner]:cursor-progress data-disabled:has-data-[slot=spinner]:text-foreground',
      },
      {
        variant: ['default', 'ivory'],
        size: 'default',
        className: 'min-h-12 px-6 text-[1rem]/none font-semibold',
      },
      {
        variant: ['default', 'ivory'],
        size: 'sm',
        className: 'min-h-11 px-4.5 text-sm/none font-medium',
      },
      {variant: 'link', size: 'default', className: 'pt-2.75 pb-4.25 text-[1rem]/none'},
      {variant: 'link', size: 'sm', className: 'pt-3 pb-4.5 text-sm/none'},
    ],
    defaultVariants: {variant: 'default', size: 'default'},
  },
);

/**
 * En attente : `<Button disabled><Spinner data-icon="inline-start" />Sending</Button>`.
 *
 * Ici et dans tout code envoyé au navigateur, les classes s'ajoutent sans se remplacer : `cn`, qui
 * les fusionne, pèse 10 Ko.
 */
function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({variant, size, className})}
      {...props}
    />
  );
}

export {Button, buttonVariants};
