import 'server-only';
import type {ReactNode} from 'react';
import type {Locale} from '@/i18n/routing';
import type {StudySlug} from './has-study';
import {IssueSyncStudy} from './studies/issuesync';

type Study = (props: {locale: Locale}) => ReactNode;

/**
 * Les études rédigées, par identifiant de projet. Un projet sans étude a sa page courte :
 * voir `ShortStudy`. L'étude d'un brouillon ne sort pas d'ici tant que sa page n'existe pas.
 */
export const STUDIES: Partial<Record<string, Study>> = {
  issuesync: IssueSyncStudy,
} satisfies Record<StudySlug, Study>;
