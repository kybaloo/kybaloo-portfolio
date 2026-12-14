import {useLocale, useTranslations} from 'next-intl';
import Image from 'next/image';
import type {Project} from '@/content/types';
import type {Locale} from '@/i18n/routing';
import {Cover} from './cover';
import {Part, Wrap} from './part';

const TEXTS = ['context', 'problem', 'role', 'solution'] as const;

/** Page d'un projet dont l'étude n'est pas rédigée : ce qu'en dit l'aperçu, et rien d'autre. */
export function ShortStudy({project}: {project: Project}) {
  const locale = useLocale() as Locale;
  const t = useTranslations('study');
  const tCategories = useTranslations('categories');
  const tPreview = useTranslations('preview');
  const {category, stack, cover} = project;

  return (
    <>
      <Cover
        project={project}
        facts={[
          {label: t('category'), value: tCategories(category)},
          {label: t('builtWith'), value: stack.join(', ')},
        ]}
      />

      {cover && (
        <Wrap className="pt-section">
          <Image
            src={cover.image[locale]}
            alt={cover.alt[locale]}
            sizes="(min-width: 1440px) 1296px, 92vw"
            className="h-auto w-full rounded-md"
          />
          {cover.illustration && (
            <p className="mt-3 text-sm text-muted-foreground">{tPreview('illustration')}</p>
          )}
        </Wrap>
      )}

      {TEXTS.map((id) => {
        const text = project[id]?.[locale].trim();
        const done = id === 'role' ? (project.contributions?.[locale] ?? []) : [];
        if (!text) return null;
        return (
          <Part key={id} id={id} className="pt-section">
            <Wrap className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
              <h2 className="text-xl">{tPreview(id)}</h2>
              <div className="text-lg">
                <p>{text}</p>
                {done.length > 0 && (
                  <ul className="mt-6 text-base">
                    {done.map((item) => (
                      <li key={item} className="border-t py-3.5 last:border-b">
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Wrap>
          </Part>
        );
      })}
    </>
  );
}
