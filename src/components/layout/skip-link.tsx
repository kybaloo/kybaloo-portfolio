import {useTranslations} from 'next-intl';

export function SkipLink() {
  const t = useTranslations('a11y');
  return (
    <a
      href="#main"
      className="sr-only rounded-full bg-foreground text-sm font-semibold text-background focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4.5 focus:py-3"
    >
      {t('skipToContent')}
    </a>
  );
}
