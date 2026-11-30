// The data contract for a published study record. Used by the site build
// (src/lib/studies.ts) and by the tests, which also check that records made by
// the editorial script (editorial/apps-script/Code.gs) pass it.
import { CLINICAL_DOMAINS, PRIMARY_SITES, STUDY_TYPES } from '../data/taxonomy.ts';

export interface Study {
  study_id: string;
  sample: boolean; // true = illustrative or TEST record, never real content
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
  topic?: string | null; // short headline above the title (added 1 Dec 2026; older records have none)
  curated_by: string;
  published_at: string; // date added to NET Worth (ISO)
  version: number; // 1 when first published; one more for each correction
  updated_on?: string | null; // date of the latest correction (version 2 and later)
  withdrawn?: { date: string; reason: string } | null; // page stays live with a notice (Q18)
}

export const WORD_LIMITS = { question: 50, findings: 50, so_what: 50, caveats: 30, total: 180 } as const;
export const TOPIC_WORDS = 12;

export const wordCount = (s: string | null | undefined) => (s ? s.trim().split(/\s+/).filter(Boolean).length : 0);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function validateStudy(s: Study): string[] {
  const e: string[] = [];
  const ids = (list: readonly { id: string }[]) => new Set(list.map((x) => x.id));
  const check = (field: keyof Study, values: string[], allowed: Set<string>) => {
    if (!Array.isArray(values) || values.length === 0) e.push(`${field}: at least one value required`);
    for (const v of values ?? []) if (!allowed.has(v)) e.push(`${field}: unknown value "${v}"`);
  };
  if (!s.study_id || !/^[a-z0-9-]+$/.test(s.study_id)) e.push('study_id: lowercase letters, digits and hyphens only');
  if (!s.title) e.push('title: required');
  if (!Array.isArray(s.authors) || s.authors.length === 0) e.push('authors: at least one required');
  if (!s.journal) e.push('journal: required');
  if (!Number.isInteger(s.year) || s.year < 1900) e.push('year: required');
  if (!s.curated_by || s.curated_by.includes('@')) e.push('curated_by: a name is required (never an email address)');
  if (!ISO_DATE.test(s.published_at ?? '')) e.push('published_at: date as YYYY-MM-DD');
  if (!Number.isInteger(s.version) || s.version < 1) e.push('version: whole number, 1 or more');
  if (s.updated_on != null && !ISO_DATE.test(s.updated_on)) e.push('updated_on: date as YYYY-MM-DD');
  if (s.withdrawn != null && (!ISO_DATE.test(s.withdrawn.date ?? '') || !s.withdrawn.reason)) e.push('withdrawn: needs a date and a reason');
  check('primary_tumour_sites', s.primary_tumour_sites, ids(PRIMARY_SITES));
  check('clinical_domains', s.clinical_domains, ids(CLINICAL_DOMAINS));
  check('study_types', s.study_types, ids(STUDY_TYPES));
  if (![1, 2, 3, 4, 5].includes(s.stripe_index)) e.push('stripe_index: must be 1 to 5');
  for (const f of ['question', 'findings', 'so_what', 'caveats'] as const) {
    const n = wordCount(s[f]);
    if (f !== 'caveats' && n === 0) e.push(`${f}: required`);
    if (n > WORD_LIMITS[f]) e.push(`${f}: ${n} words (limit ${WORD_LIMITS[f]})`);
  }
  if (s.topic != null && wordCount(s.topic) > TOPIC_WORDS) e.push(`topic: ${wordCount(s.topic)} words (limit ${TOPIC_WORDS})`);
  const total = wordCount(s.question) + wordCount(s.findings) + wordCount(s.so_what) + wordCount(s.caveats);
  if (total > WORD_LIMITS.total) e.push(`narrative: ${total} words (limit ${WORD_LIMITS.total})`);
  return e;
}
