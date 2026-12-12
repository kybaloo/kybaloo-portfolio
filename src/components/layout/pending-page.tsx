/** Page d'attente : retirée en tâche 19, quand chaque route a son contenu. */
export function PendingPage({title}: {title: string}) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-24">
      <h1 className="font-serif text-3xl">{title}</h1>
    </div>
  );
}
