'use client';

import {useTranslations} from 'next-intl';
import {ToggleGroup, ToggleGroupItem} from '@/components/ui/toggle-group';
import type {CategoryId} from '@/content/types';

export type Filter = 'all' | CategoryId;

interface Props {
  categories: CategoryId[];
  active: Filter;
  onChoose: (filter: Filter) => void;
}

/** Les filtres de la page Work. Sans JavaScript, ils ne feraient rien : ils sont masqués. */
export function CategoryFilter({categories, active, onChoose}: Props) {
  const t = useTranslations('work');
  const tCategories = useTranslations('categories');

  return (
    <ToggleGroup
      aria-label={t('filterLabel')}
      value={[active]}
      onValueChange={([filter]) => {
        // Vide après un second clic sur le filtre actif : il y en a toujours un.
        if (filter) onChoose(filter as Filter);
      }}
      className="pt-14 noscript:hidden"
    >
      {(['all', ...categories] as const).map((filter) => (
        <ToggleGroupItem
          key={filter}
          value={filter}
          // Le focus y revient quand l'aperçu se ferme sur une planche masquée.
          data-preview-fallback={filter === active || undefined}
        >
          {filter === 'all' ? t('all') : tCategories(filter)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
