// Loads and validates study records from src/data/studies/*.json.
// The build fails if any record breaks the data contract, so an invalid
// record can never be published.
import { CLINICAL_DOMAINS, PRIMARY_SITES, STUDY_TYPES } from '../data/taxonomy';

export interface Study {
  study_id: string;
  sample: boolean; // true = illustrative record for design review, never real content
  title: string;
  authors: string[];
  journal: string;
  year: number;
  volume_pages: string | null;
  doi: string | null;
  pmid: string | null;
  publication_url: string | null;
  primary_tumour_sites: string[];
  clinical_domains: string[];
  study_types: string[];
  stripe_index: 1 | 2 | 3 | 4 | 5;
  question: string;
  findings: string;
  so_what: string;
  caveats: string | null;
  curated_by: string;
  published_at: string; // date added to NET Worth (ISO)
  version: number;
}

export const WORD_LIMITS = { question: 30, findings: 30, so_what: 50, caveats: 30, total: 140 } as const;

export const wordCount = (s: string | null) => (s ? s.trim().split(/\s+/).filter(Boolean).length : 0);

function validate(s: Study): string[] {
  const e: string[] = [];
  const ids = (list: readonly { id: string }[]) => new Set(list.map((x) => x.id));
  const check = (field: keyof Study, values: string[], allowed: Set<string>) => {
    if (!Array.isArray(values) || values.length === 0) e.push(`${field}: at least one value required`);
    for (const v of values ?? []) if (!allowed.has(v)) e.push(`${field}: unknown value "${v}"`);
  };
  if (!s.study_id || !/^[a-z0-9-]+$/.test(s.study_id)) e.push('study_id: lowercase letters, digits and hyphens only');
  if (!s.title) e.push('title: required');
  check('primary_tumour_sites', s.primary_tumour_sites, ids(PRIMARY_SITES));
  check('clinical_domains', s.clinical_domains, ids(CLINICAL_DOMAINS));
  check('study_types', s.study_types, ids(STUDY_TYPES));
  if (![1, 2, 3, 4, 5].includes(s.stripe_index)) e.push('stripe_index: must be 1 to 5');
  for (const f of ['question', 'findings', 'so_what', 'caveats'] as const) {
    const n = wordCount(s[f]);
    if (f !== 'caveats' && n === 0) e.push(`${f}: required`);
    if (n > WORD_LIMITS[f]) e.push(`${f}: ${n} words (limit ${WORD_LIMITS[f]})`);
  }
  const total = wordCount(s.question) + wordCount(s.findings) + wordCount(s.so_what) + wordCount(s.caveats);
  if (total > WORD_LIMITS.total) e.push(`narrative: ${total} words (limit ${WORD_LIMITS.total})`);
  return e;
}

const modules = import.meta.glob<Study>('../data/studies/*.json', { eager: true, import: 'default' });

export const studies: Study[] = Object.entries(modules)
  .map(([path, s]) => {
    const errors = validate(s);
    if (errors.length) throw new Error(`Invalid study record ${path}:\n  - ${errors.join('\n  - ')}`);
    return s;
  })
  .sort((a, b) => b.published_at.localeCompare(a.published_at));

export const sourceUrl = (s: Study) =>
  s.doi ? `https://doi.org/${s.doi}` : s.publication_url ?? (s.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/` : null);

export const shortAuthors = (a: string[]) => (a.length > 3 ? `${a.slice(0, 3).join(', ')}, et al.` : a.join(', '));
