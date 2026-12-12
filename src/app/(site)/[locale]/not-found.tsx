import {useTranslations} from 'next-intl';
import {buttonVariants} from '@/components/ui/button';
import {Link} from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('nav');
  const tNotFound = useTranslations('notFound');
  return (
    <div className="mx-auto max-w-5xl px-6 py-24">
      <h1 className="text-3xl">{tNotFound('title')}</h1>
      <Link href="/" className={buttonVariants({variant: 'link', className: 'mt-6'})}>
        {t('home')}
      </Link>
    </div>
  );
}
