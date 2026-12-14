import type {ReactNode} from 'react';

/** Ce que le projet ne fait pas, dit simplement. */
export function Limits({limits}: {limits: {name: string; text: ReactNode}[]}) {
  return (
    <dl className="mt-12">
      {limits.map(({name, text}) => (
        <div
          key={name}
          className="grid grid-cols-1 gap-x-6 gap-y-1.5 border-t py-4.5 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
        >
          <dt className="font-semibold">{name}</dt>
          <dd className="max-w-[66ch] text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
  );
}
