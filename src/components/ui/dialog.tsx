'use client';

import {Dialog as DialogPrimitive} from '@base-ui/react/dialog';
import {clsx} from 'cn/lite';

// Aucune transition ici : le menu et l'aperçu apportent chacun la leur.

function Dialog(props: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root {...props} />;
}

function DialogTrigger(props: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal(props: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({className, ...props}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      // `absolute` sur iOS : `fixed` y laisse à découvert la zone sous la barre de Safari 26.
      className={clsx(
        'fixed inset-0 z-50 min-h-dvh bg-overlay supports-[-webkit-touch-callout:none]:absolute',
        className,
      )}
      {...props}
    />
  );
}

/**
 * Le bouton de fermeture vient de l'appelant, son texte étant traduit :
 * `<DialogClose render={<Button variant="ivory" size="sm" />}>{t('close')}</DialogClose>`.
 */
function DialogContent({className, children, ...props}: DialogPrimitive.Popup.Props) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={clsx(
          'fixed top-1/2 left-1/2 z-50 grid max-h-dvh w-full max-w-[min(calc(100%-2rem),32rem)] -translate-1/2 gap-4 overflow-y-auto overscroll-contain bg-popover p-6 text-popover-foreground outline-none',
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({className, ...props}: React.ComponentProps<'div'>) {
  return (
    <div data-slot="dialog-header" className={clsx('flex flex-col gap-2', className)} {...props} />
  );
}

function DialogFooter({className, ...props}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={clsx('flex flex-wrap items-center gap-x-6 gap-y-3', className)}
      {...props}
    />
  );
}

function DialogTitle({className, ...props}: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={clsx('font-display text-xl', className)}
      {...props}
    />
  );
}

function DialogDescription({className, ...props}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={clsx('text-[1rem] text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
