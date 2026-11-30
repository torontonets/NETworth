// Search, filters and sorting for the Studies page. Runs in the visitor's
// browser; nothing typed is sent anywhere. Pure functions, tested in tests/.
//
// Filter logic (Q11 default): OR within a dimension, AND across dimensions.
// Example: (Pancreas OR Small bowel) AND Systemic therapy.
import { SPELLING, SYNONYMS } from '../data/synonyms.ts';

export type Dim = 'site' | 'domain' | 'type' | 'stripe';
export const DIMS: Dim[] = ['site', 'domain', 'type', 'stripe'];
export type Sort = 'relevance' | 'added' | 'year' | 'stripe';
export const SORTS: Sort[] = ['relevance', 'added', 'year', 'stripe'];

/** One study, reduced to what search needs. Text fields are pre-normalized. */
export interface Rec {
  id: string;
  site: string[];
  domain: string[];
  type: string[];
  stripe: string[]; // one value, kept as a list so all dimensions work the same way
  year: number;
  added: string; // ISO date the study was added to NET Worth
  text: { title: string; tags: string; meta: string; body: string };
}

export interface State {
  q: string;
  site: string[];
  domain: string[];
  type: string[];
  stripe: string[];
  from: number | null;
  to: number | null;
  sort: Sort;
}

export const emptyState = (): State => ({ q: '', site: [], domain: [], type: [], stripe: [], from: null, to: null, sort: 'added' });

const STOPWORDS = new Set(['a', 'an', 'and', 'the', 'of', 'in', 'on', 'for', 'with', 'to', 'by', 'or', 'vs', 'versus', 'at', 'from', 'is', 'are']);

/** Lowercase, strip accents, punctuation to spaces, unify spelling variants. */
const LETTERS: Record<string, string> = { ł: 'l', Ł: 'l', ø: 'o', Ø: 'o', æ: 'ae', Æ: 'ae', œ: 'oe', Œ: 'oe', ß: 'ss', đ: 'd', Đ: 'd', ı: 'i' };

export function normalize(s: string): string {
  let t = ' ' + s.replace(/[łŁøØæÆœŒßđĐı]/g, (c) => LETTERS[c]).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (const [from, to] of SPELLING) t = t.split(' ' + from).join(' ' + to);
  return t.replace(/\s+/g, ' ').trim();
}

const NORM_SYNONYMS = SYNONYMS.map((g) => ({
  terms: g.terms.map(normalize),
  alts: [...new Set([...g.terms, ...(g.includes ?? [])].map(normalize))],
}));
// Longest phrases first, so "pancreatic net" wins over "net".
const PHRASES = NORM_SYNONYMS.flatMap((g) => g.terms.map((term) => ({ term, alts: g.alts }))).sort(
  (a, b) => b.term.length - a.term.length,
);

/** A clause is satisfied when any of its alternatives appears in the study. */
export interface Clause { alts: string[]; re: RegExp }

function phraseRe(alts: string[]): RegExp {
  const parts = alts.map((p) => {
    const words = p.split(' ');
    const last = words.pop()!;
    // Short words must match whole (plus plural s); longer ones also match as a word start.
    const tail = last.length >= 4 ? `${last}[a-z0-9]*` : `${last}s?`;
    return [...words, tail].join(' ');
  });
  return new RegExp(`(?:^| )(?:${parts.join('|')})(?= |$)`);
}

export function parseQuery(q: string): Clause[] {
  let rest = ` ${normalize(q)} `;
  const clauses: Clause[] = [];
  for (const { term, alts } of PHRASES) {
    if (rest.includes(` ${term} `)) {
      clauses.push({ alts, re: phraseRe(alts) });
      rest = rest.split(` ${term} `).join(' ');
    }
  }
  for (const w of rest.trim().split(' ')) {
    if (w && !STOPWORDS.has(w)) clauses.push({ alts: [w], re: phraseRe([w]) });
  }
  return clauses;
}

const WEIGHTS: [keyof Rec['text'], number][] = [['title', 5], ['tags', 3], ['meta', 2], ['body', 1]];

/** Relevance score, or 0 if any clause is unmatched (all words must match). */
export function score(r: Rec, clauses: Clause[]): number {
  let total = 0;
  for (const c of clauses) {
    let best = 0;
    for (const [f, w] of WEIGHTS) if (w > best && c.re.test(r.text[f])) best = w;
    if (!best) return 0;
    total += best;
  }
  return total;
}

function passes(r: Rec, s: State, skip?: Dim): boolean {
  for (const d of DIMS) {
    if (d === skip || s[d].length === 0) continue;
    if (!s[d].some((v) => r[d].includes(v))) return false;
  }
  if (s.from !== null && r.year < s.from) return false;
  if (s.to !== null && r.year > s.to) return false;
  return true;
}

export interface Result { recs: Rec[]; counts: Record<Dim, Record<string, number>> }

export function run(all: Rec[], s: State): Result {
  const clauses = parseQuery(s.q);
  const scores = new Map<string, number>();
  const textOk = all.filter((r) => {
    if (!clauses.length) return true;
    const sc = score(r, clauses);
    scores.set(r.id, sc);
    return sc > 0;
  });
  // Facet counts: for each option, studies matching every other active
  // criterion plus that option. A study counts once per option it carries.
  const counts = {} as Result['counts'];
  for (const d of DIMS) {
    counts[d] = {};
    for (const r of textOk) if (passes(r, s, d)) for (const v of r[d]) counts[d][v] = (counts[d][v] ?? 0) + 1;
  }
  const recs = textOk.filter((r) => passes(r, s));
  const byAdded = (a: Rec, b: Rec) => b.added.localeCompare(a.added);
  const sort = effectiveSort(s);
  recs.sort((a, b) => {
    if (sort === 'relevance') return (scores.get(b.id)! - scores.get(a.id)!) || byAdded(a, b);
    if (sort === 'year') return b.year - a.year || byAdded(a, b);
    if (sort === 'stripe') return Number(a.stripe[0]) - Number(b.stripe[0]) || byAdded(a, b);
    return byAdded(a, b);
  });
  return { recs, counts };
}

/** Best match only makes sense with search words; otherwise newest added. */
export const effectiveSort = (s: State): Sort => (s.sort === 'relevance' && !s.q.trim() ? 'added' : s.sort);

// ---- Web address (URL) <-> state. Everything is kept in the address so a
// filtered view can be bookmarked or shared.

export function fromParams(p: URLSearchParams, allowed: Record<Dim, string[]>): State {
  const s = emptyState();
  s.q = (p.get('q') ?? '').slice(0, 200);
  for (const d of DIMS) {
    const ok = new Set(allowed[d]);
    s[d] = [...new Set((p.get(d) ?? '').split(',').filter((v) => ok.has(v)))];
  }
  const yr = (v: string | null) => (v && /^\d{4}$/.test(v) ? Number(v) : null);
  s.from = yr(p.get('from'));
  s.to = yr(p.get('to'));
  const sort = p.get('sort') as Sort | null;
  s.sort = sort && SORTS.includes(sort) ? sort : s.q ? 'relevance' : 'added';
  return s;
}

export function toParams(s: State): URLSearchParams {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set('q', s.q.trim());
  for (const d of DIMS) if (s[d].length) p.set(d, s[d].join(','));
  if (s.from !== null) p.set('from', String(s.from));
  if (s.to !== null) p.set('to', String(s.to));
  const def: Sort = s.q.trim() ? 'relevance' : 'added';
  if (effectiveSort(s) !== def) p.set('sort', s.sort);
  return p;
}
