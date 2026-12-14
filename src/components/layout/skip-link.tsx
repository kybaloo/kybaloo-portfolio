import {useTranslations} from 'next-intl';

export function SkipLink() {
  const t = useTranslations('a11y');
  return (
    <a
      href="#main"
      className="fixed -top-20 left-4 z-60 rounded-full bg-foreground px-4.5 py-3 font-semibold text-background focus:top-4 print:hidden"
    >
      {t('skipToContent')}
    </a>
  );
}
