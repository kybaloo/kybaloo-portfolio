import {clsx} from 'cn/lite';

function Label({className, htmlFor, children, ...props}: React.ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      htmlFor={htmlFor}
      className={clsx(
        'flex w-fit items-center gap-2 text-sm/[1.6] font-medium select-none',
        className,
      )}
      {...props}
    >
      {children}
    </label>
  );
}

export {Label};
