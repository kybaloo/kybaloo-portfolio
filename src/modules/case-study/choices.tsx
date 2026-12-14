import {useTranslations} from 'next-intl';

export interface Choice {
  title: string;
  gives: string;
  costs: string;
}

/** Les décisions, chacune avec ce qu'elle apporte et ce qu'elle coûte. */
export function Choices({choices}: {choices: Choice[]}) {
  const t = useTranslations('study');

  return (
    <ol className="mt-12">
      {choices.map(({title, gives, costs}) => (
        <li
          key={title}
          className="grid grid-cols-1 gap-x-8 gap-y-3 border-t py-8 md:grid-cols-[minmax(0,5fr)_minmax(0,3.5fr)_minmax(0,3.5fr)]"
        >
          <h3 className="text-xl">{title}</h3>
          {[
            {label: t('gives'), text: gives},
            {label: t('costs'), text: costs},
          ].map(({label, text}) => (
            <div key={label}>
              <h4 className="mb-1 text-sm/normal font-medium text-muted-foreground">{label}</h4>
              <p>{text}</p>
            </div>
          ))}
        </li>
      ))}
    </ol>
  );
}
