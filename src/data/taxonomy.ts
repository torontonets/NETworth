// Controlled vocabularies. IDs are stable and must never be renamed once
// studies use them; labels may be edited. Source: project brief §5 (29 Nov 2026).

export const CLINICAL_DOMAINS = [
  { id: 'epidemiology', label: 'Epidemiology & natural history' },
  { id: 'biology-pathology', label: 'Biology, pathology & molecular profiling' },
  { id: 'surgery', label: 'Surgery & perioperative care' },
  { id: 'systemic-therapy', label: 'Systemic therapy' },
  { id: 'radionuclide', label: 'Radionuclide therapy & theranostics' },
  { id: 'liver-directed', label: 'Liver-directed & locoregional therapies' },
  { id: 'survivorship', label: 'Survivorship' },
  { id: 'endocrine-syndrome', label: 'Endocrine syndrome and management' },
  { id: 'healthcare-delivery', label: 'Healthcare delivery' },
] as const;

export const PRIMARY_SITES = [
  { id: 'small-bowel', label: 'Small bowel' },
  { id: 'pancreas', label: 'Pancreas' },
  { id: 'other-gi', label: 'Other gastrointestinal' },
  { id: 'lung', label: 'Lung' },
  { id: 'metastases', label: 'Metastases' },
  { id: 'other', label: 'Other' },
] as const;

export const STUDY_TYPES = [
  { id: 'rct', label: 'Randomized controlled trial' },
  { id: 'observational', label: 'Observational study' },
  { id: 'meta-review', label: 'Meta-analysis / systematic review' },
  { id: 'review', label: 'Review' },
  { id: 'guidelines', label: 'Guidelines / guidance' },
  { id: 'translational', label: 'Translational research' },
  { id: 'other', label: 'Other' },
] as const;

export type DomainId = (typeof CLINICAL_DOMAINS)[number]['id'];
export type SiteId = (typeof PRIMARY_SITES)[number]['id'];
export type StudyTypeId = (typeof STUDY_TYPES)[number]['id'];

export const labelOf = (list: readonly { id: string; label: string }[], id: string) => {
  const hit = list.find((x) => x.id === id);
  if (!hit) throw new Error(`Unknown taxonomy id: ${id}`);
  return hit.label;
};
