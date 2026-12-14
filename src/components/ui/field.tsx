import {cva, type VariantProps} from 'class-variance-authority';
import {clsx} from 'cn/lite';
import {Label} from './label';
import {Separator} from './separator';

function FieldSet({className, ...props}: React.ComponentProps<'fieldset'>) {
  return (
    <fieldset
      data-slot="field-set"
      className={clsx('flex min-w-0 flex-col gap-6', className)}
      {...props}
    />
  );
}

function FieldLegend({
  className,
  variant = 'legend',
  ...props
}: React.ComponentProps<'legend'> & {variant?: 'legend' | 'label'}) {
  return (
    <legend
      data-slot="field-legend"
      data-variant={variant}
      className={clsx(
        'mb-3 data-[variant=label]:text-sm data-[variant=label]:font-medium data-[variant=legend]:font-display data-[variant=legend]:text-xl',
        className,
      )}
      {...props}
    />
  );
}

function FieldGroup({className, ...props}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-group"
      className={clsx('@container/field-group flex w-full flex-col gap-6', className)}
      {...props}
    />
  );
}

const fieldVariants = cva('flex w-full gap-2', {
  variants: {
    orientation: {
      vertical: 'flex-col',
      horizontal: 'flex-row items-center',
      responsive: 'flex-col @md/field-group:flex-row @md/field-group:items-center',
    },
  },
  defaultVariants: {orientation: 'vertical'},
});

/**
 * En erreur : `data-invalid` ici et `aria-invalid` sur le champ. Seuls la ligne
 * du champ et le message changent de couleur, pas le libellé.
 */
function Field({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof fieldVariants>) {
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={clsx(fieldVariants({orientation}), className)}
      {...props}
    />
  );
}

function FieldContent({className, ...props}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-content"
      className={clsx('flex min-w-0 flex-1 flex-col gap-1', className)}
      {...props}
    />
  );
}

function FieldLabel(props: React.ComponentProps<typeof Label>) {
  return <Label data-slot="field-label" {...props} />;
}

function FieldTitle({className, ...props}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-title"
      className={clsx('flex w-fit items-center gap-2 text-sm font-medium', className)}
      {...props}
    />
  );
}

function FieldDescription({className, ...props}: React.ComponentProps<'p'>) {
  return (
    <p
      data-slot="field-description"
      className={clsx('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

function FieldSeparator({children, className, ...props}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-separator"
      className={clsx('flex items-center gap-3 text-sm text-muted-foreground', className)}
      {...props}
    >
      <Separator className="flex-1" />
      {children && (
        <>
          <span data-slot="field-separator-content">{children}</span>
          <Separator className="flex-1" />
        </>
      )}
    </div>
  );
}

/** Dit quoi faire, sans s'excuser. Sans message, ne rend rien. */
function FieldError({
  className,
  children,
  errors,
  ...props
}: React.ComponentProps<'div'> & {errors?: Array<{message?: string} | undefined>}) {
  const messages = [...new Set(errors?.flatMap((error) => error?.message ?? []))];
  const content =
    children ||
    (messages.length > 1 ? (
      <ul className="flex flex-col gap-1">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    ) : (
      messages[0]
    ));

  if (!content) return null;

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={clsx('flex gap-2 text-sm text-destructive', className)}
      {...props}
    >
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className="mt-0.5 size-4.5 shrink-0">
        <circle cx="9" cy="9" r="8" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M9 4.6v5.2M9 12.4v.6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <div className="min-w-0">{content}</div>
    </div>
  );
}

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
};
