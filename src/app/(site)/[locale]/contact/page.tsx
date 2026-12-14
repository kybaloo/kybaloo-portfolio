import {cn} from 'cn';
import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {PageTransition} from '@/components/layout/page-transition';
import {buttonVariants} from '@/components/ui/button';
import type {Locale} from '@/i18n/routing';
import {pageMetadata} from '@/lib/metadata';
import {SITE} from '@/lib/site';
import {ContactForm} from '@/modules/contact/contact-form';
import {ContactThreads} from '@/modules/contact/contact-threads';
import styles from '@/modules/contact/contact.module.css';
import {isContactConfigured} from '@/modules/contact/send';

type Props = {params: Promise<{locale: Locale}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale});

  return pageMetadata({
    locale,
    path: '/contact',
    title: t('pages.contact'),
    description: t('contact.intro'),
  });
}

export default async function Page({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  const t = await getTranslations({locale});
  // Décidé à la construction : sans clé, aucun formulaire ne promet un envoi impossible.
  const hasForm = isContactConfigured();
  const [user, domain] = SITE.email.split('@');
  // Trop longue pour un petit écran, elle se coupe avant l'arobase.
  const address = (
    <>
      {user}
      <wbr />@{domain}
    </>
  );
  const link = buttonVariants({variant: 'link'});

  return (
    <PageTransition>
      <section className={styles.talk}>
        <ContactThreads />
        <div className={cn(styles.columns, 'mx-auto max-w-page px-gutter')}>
          <div data-thread="column">
            <h1 className={cn('title-section', styles.title)}>
              {t.rich('home.talk.title', {
                line: (chunks) => <span className={styles.line}>{chunks}</span>,
                em: (chunks) => <em>{chunks}</em>,
              })}
            </h1>
            <p className={styles.intro}>{t('contact.intro')}</p>
            <div className="flex flex-wrap gap-x-6">
              {hasForm && (
                <a
                  href={`mailto:${SITE.email}`}
                  className={cn(link, 'min-w-0 shrink whitespace-normal')}
                >
                  <span className="min-w-0 wrap-anywhere">{address}</span>
                </a>
              )}
              <a href={SITE.linkedin} target="_blank" rel="noopener" className={link}>
                LinkedIn
              </a>
              <a href={SITE.github} target="_blank" rel="noopener" className={link}>
                GitHub
              </a>
            </div>
            <div data-thread="room" aria-hidden className={styles.room} />
          </div>
          <div data-thread="column" className={cn(!hasForm && styles.alone)}>
            {hasForm ? (
              <ContactForm />
            ) : (
              <a data-thread="mail" href={`mailto:${SITE.email}`} className={styles.mail}>
                <span>{address}</span>
              </a>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
