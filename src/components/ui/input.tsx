import {Input as InputPrimitive} from '@base-ui/react/input';
import {clsx} from 'cn/lite';

const controlClassName =
  'block w-full rounded-t-md border-b border-input bg-card px-4 pt-3.5 pb-4.5 text-base/[1.4] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary disabled:cursor-not-allowed disabled:border-dashed disabled:text-muted-foreground aria-invalid:border-b-2 aria-invalid:border-destructive';

/**
 * Un champ est un fil : au focus, deux autres se tendent au-dessus de sa ligne.
 * Il faut un élément autour, un champ ne pouvant pas porter de `::before`.
 */
function ControlThreads({children}: {children: React.ReactNode}) {
  return (
    <span
      data-slot="control-threads"
      className="relative block w-full outline-offset-4 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:h-px before:origin-left before:scale-x-0 before:bg-primary before:transition-transform before:delay-50 before:duration-420 before:ease-out after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-420 after:ease-out focus-within:outline-2 focus-within:outline-ring focus-within:before:-translate-y-2 focus-within:before:scale-x-100 focus-within:after:-translate-y-1 focus-within:after:scale-x-100"
    >
      {children}
    </span>
  );
}

function Input({className, ...props}: React.ComponentProps<'input'>) {
  return (
    <ControlThreads>
      <InputPrimitive
        data-slot="input"
        className={clsx(controlClassName, 'min-h-13.5', className)}
        {...props}
      />
    </ControlThreads>
  );
}

export {ControlThreads, controlClassName, Input};
