import type {ReactNode} from 'react';

/** En-tête de page : le titre à gauche, l'introduction à droite, le reste dessous. */
export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children?: ReactNode;
}) {
  return (
    <header className="mx-auto grid max-w-page items-end gap-x-6 gap-y-8 px-gutter pt-29 md:grid-cols-[7fr_5fr] md:pt-37">
      <h1 className="text-3xl [font-stretch:104%]">{title}</h1>
      <p className="text-lg text-muted-foreground">{intro}</p>
      {children && <div className="md:col-span-full">{children}</div>}
    </header>
  );
}
