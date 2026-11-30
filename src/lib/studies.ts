// Loads and validates study records from src/data/studies/*.json.
// The build fails if any record breaks the data contract (src/lib/validate.ts),
// so an invalid record can never be published.
import { type Study, validateStudy } from './validate.ts';

export type { Study } from './validate.ts';
export { WORD_LIMITS, wordCount } from './validate.ts';

const modules = import.meta.glob<Study>('../data/studies/*.json', { eager: true, import: 'default' });

/** Every record, withdrawn ones included: each keeps its own page (Q18). */
export const allStudies: Study[] = Object.entries(modules)
  .map(([path, s]) => {
    const errors = validateStudy(s);
    if (errors.length) throw new Error(`Invalid study record ${path}:\n  - ${errors.join('\n  - ')}`);
    const file = path.split('/').pop()!.replace(/\.json$/, '');
    if (file !== s.study_id) throw new Error(`Invalid study record ${path}: file name must match study_id "${s.study_id}"`);
    return s;
  })
  // Newest first. Same day: the higher study number was approved later.
  .sort((a, b) => b.published_at.localeCompare(a.published_at) || b.study_id.localeCompare(a.study_id, 'en', { numeric: true }));

/** Records shown in lists, search and counts: withdrawn ones are left out. */
export const studies: Study[] = allStudies.filter((s) => !s.withdrawn);

export const sourceUrl = (s: Study) =>
  s.doi ? `https://doi.org/${s.doi}` : s.publication_url ?? (s.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/` : null);

export const shortAuthors = (a: string[]) => (a.length > 3 ? `${a.slice(0, 3).join(', ')}, et al.` : a.join(', '));
