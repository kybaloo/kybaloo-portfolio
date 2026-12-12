/** Page d'attente : retirée en tâche 19, quand chaque route a son contenu. */
export function PendingPage({title}: {title: string}) {
  return (
    <div className="mx-auto max-w-page px-gutter pt-29 pb-section md:pt-37">
      <h1 className="text-3xl">{title}</h1>
    </div>
  );
}
