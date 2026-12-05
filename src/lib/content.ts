import { getCollection, type CollectionEntry } from 'astro:content';

type Name = 'caseStudies' | 'projects' | 'explorations';

export async function published<N extends Name>(name: N): Promise<CollectionEntry<N>[]> {
  const entries = (await getCollection(
    name,
    ({ data }) => !data.draft && !('status' in data && data.status === 'in-progress'),
  )) as CollectionEntry<N>[];
  return entries.sort((a, b) => a.data.order - b.data.order);
}

export async function inProgress(): Promise<CollectionEntry<'caseStudies'>[]> {
  const entries = await getCollection('caseStudies', ({ data }) => !data.draft && data.status === 'in-progress');
  return entries.sort((a, b) => a.data.order - b.data.order);
}

export const workHref = (id: string) => `/work/${id}/`;
export const explorationHref = (id: string) => `/explorations/${id}/`;

export async function workProjects(): Promise<CollectionEntry<'projects'>[]> {
  return (await published('projects')).filter((e) => e.data.listing === 'projects');
}

export type ExplorationItem =
  | { kind: 'exploration'; entry: CollectionEntry<'explorations'> }
  | { kind: 'project'; entry: CollectionEntry<'projects'> };

/** Explorations plus projects listed under Explorations, projects first */
export async function explorationItems(): Promise<ExplorationItem[]> {
  const listed = (await published('projects')).filter((e) => e.data.listing === 'explorations');
  const explorations = await published('explorations');
  return [
    ...listed.map((entry) => ({ kind: 'project' as const, entry })),
    ...explorations.map((entry) => ({ kind: 'exploration' as const, entry })),
  ];
}
