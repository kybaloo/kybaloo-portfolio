/** Projets dont l'étude est rédigée. `STUDIES` doit avoir les mêmes : le compilateur y veille. */
const SLUGS = ['issuesync'] as const;

export type StudySlug = (typeof SLUGS)[number];

/** À part des études : l'accueil et Projets posent la question sans en charger le code. */
export const hasStudy = (slug: string): boolean => SLUGS.some((known) => known === slug);
