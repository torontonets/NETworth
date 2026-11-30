// Converts study records into the compact, pre-normalized form used by search.
import type { Study } from './studies.ts';
import type { Rec } from './search.ts';
import { normalize } from './search.ts';
import { CLINICAL_DOMAINS, PRIMARY_SITES, STUDY_TYPES } from '../data/taxonomy.ts';
import { STRIPE_LEVELS } from '../data/stripe.ts';

const label = (list: readonly { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id;

export function toRec(s: Study): Rec {
  const tags = [
    ...s.primary_tumour_sites.map((id) => label(PRIMARY_SITES, id)),
    ...s.clinical_domains.map((id) => label(CLINICAL_DOMAINS, id)),
    ...s.study_types.map((id) => label(STUDY_TYPES, id)),
    STRIPE_LEVELS.find((l) => l.level === s.stripe_index)?.name ?? '',
  ];
  return {
    id: s.study_id,
    site: s.primary_tumour_sites,
    domain: s.clinical_domains,
    type: s.study_types,
    stripe: [String(s.stripe_index)],
    year: s.year,
    added: s.published_at,
    text: {
      title: normalize(s.title),
      tags: normalize(tags.join(' ')),
      meta: normalize([...s.authors, s.journal, String(s.year), s.doi ?? '', s.pmid ?? ''].join(' ')),
      body: normalize([s.question, s.findings, s.so_what, s.caveats ?? ''].join(' ')),
    },
  };
}
