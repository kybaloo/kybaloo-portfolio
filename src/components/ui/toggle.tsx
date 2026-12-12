import {Toggle as TogglePrimitive} from '@base-ui/react/toggle';
import {cn} from 'cn';

/** Filtre : pilule à contour, pleine et ivoire quand elle est active. */
const toggleClassName =
  'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-input px-4.5 text-sm/none font-medium whitespace-nowrap text-foreground select-none [transition:scale_140ms_var(--ease-out),background-color_180ms_ease,color_180ms_ease] not-data-disabled:not-aria-pressed:hover:bg-accent not-data-disabled:motion-safe:active:scale-97 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background data-disabled:cursor-not-allowed data-disabled:border-dashed data-disabled:text-muted-foreground aria-pressed:data-disabled:border-input aria-pressed:data-disabled:bg-muted';

function Toggle({className, ...props}: TogglePrimitive.Props) {
  return (
    <TogglePrimitive data-slot="toggle" className={cn(toggleClassName, className)} {...props} />
  );
}

export {Toggle};
