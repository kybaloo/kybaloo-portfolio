import {cn} from 'cn';
import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {JsonLd} from '@/components/layout/json-ld';
import {PageEnd} from '@/components/layout/page-end';
import {PageTransition} from '@/components/layout/page-transition';
import {buttonVariants} from '@/components/ui/button';
import {getNextProject, getProject, getProjects} from '@/content';
import {Link} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import {getProjectJsonLd} from '@/lib/json-ld';
import {pageMetadata} from '@/lib/metadata';
import {NextProject} from '@/modules/case-study/next-project';
import {Wrap} from '@/modules/case-study/part';
import {ShortStudy} from '@/modules/case-study/short-study';
import {STUDIES} from '@/modules/case-study/studies';

type Props = {params: Promise<{locale: Locale; slug: string}>};

/**
 * Les projets visibles, et eux seuls : `dynamicParams` étant faux dans le `layout`, toute autre
 * adresse répond 404, brouillons compris. La page reçoit donc toujours un projet connu.
 */
export function generateStaticParams() {
  return getProjects().map(({slug}) => ({slug}));
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, slug} = await params;
  const {name, lead} = getProject(slug)!;

  return pageMetadata({
    locale,
    path: `/work/${slug}`,
    title: name,
    description: lead[locale],
  });
}

export default async function Page({params}: Props) {
  const {locale, slug} = await params;
  setRequestLocale(locale);

  const t = await getTranslations({locale, namespace: 'home.work'});
  const project = getProject(slug)!;
  const Study = STUDIES[slug];
  const next = getNextProject(slug);

  return (
    <PageTransition>
      <JsonLd data={getProjectJsonLd(project, locale)} />
      {Study ? <Study locale={locale} /> : <ShortStudy project={project} />}

      <Wrap className="pt-block pb-section-lg">
        <Link
          href="/work"
          transitionTypes={['retour']}
          className={cn(buttonVariants({variant: 'link'}), 'whitespace-normal')}
        >
          {t('all')}
        </Link>
      </Wrap>

      {next ? <NextProject project={next} /> : <PageEnd page="work" />}
    </PageTransition>
  );
}
