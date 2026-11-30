// Search vocabulary: spelling variants and NET synonyms/abbreviations.
// STARTER LIST for editors to review and extend (open question Q14).
// Plain text only; matching ignores case, accents, hyphens and punctuation.
//
// SPELLING: word beginnings rewritten in both the query and the studies, so
// British and American spellings find each other ("tumour" = "tumor").
//
// SYNONYMS: when a search contains any of `terms`, a study matches if it
// contains any of `terms` OR any of `includes`. `includes` is one-way:
// searching "SSA" finds octreotide studies, but searching "octreotide"
// does not return lanreotide studies.

export const SPELLING: [from: string, to: string][] = [
  ['tumour', 'tumor'],
  ['analogue', 'analog'],
  ['randomis', 'randomiz'],
  ['oesophag', 'esophag'],
  ['diarrhoea', 'diarrhea'],
  ['oedema', 'edema'],
  ['haemorrh', 'hemorrh'],
  ['favour', 'favor'],
  ['centre', 'center'],
];

export interface SynonymGroup {
  terms: string[];
  includes?: string[];
}

export const SYNONYMS: SynonymGroup[] = [
  // Disease terms
  { terms: ['net', 'nets', 'neuroendocrine tumor'] },
  { terms: ['nen', 'nens', 'neuroendocrine neoplasm'] },
  { terms: ['nec', 'necs', 'neuroendocrine carcinoma'] },
  { terms: ['pnet', 'pnets', 'pannet', 'pannets', 'pancreatic net', 'pancreatic neuroendocrine'], includes: ['pancreas', 'enteropancreatic'] },
  { terms: ['si net', 'sinet', 'si nets', 'small intestinal net', 'small intestinal neuroendocrine', 'small bowel neuroendocrine'], includes: ['small bowel', 'midgut'] },
  { terms: ['gep net', 'gepnet', 'gep nen', 'gastroenteropancreatic'], includes: ['enteropancreatic'] },
  { terms: ['men1', 'men 1', 'multiple endocrine neoplasia type 1'] },
  { terms: ['cga', 'chromogranin a', 'chromogranin'] },
  // Treatments
  { terms: ['prrt', 'peptide receptor radionuclide therapy'], includes: ['177lu', 'lu 177', 'lutetium', 'dotatate', 'lutathera'] },
  { terms: ['177lu dotatate', 'lu 177 dotatate', '177 lu dotatate', 'lutathera', 'lutetium dotatate'] },
  { terms: ['ssa', 'ssas', 'somatostatin analog'], includes: ['octreotide', 'lanreotide', 'pasireotide'] },
  { terms: ['captem', 'capecitabine temozolomide', 'capecitabine and temozolomide', 'temozolomide capecitabine', 'temozolomide and capecitabine'] },
  { terms: ['sirt', 'selective internal radiation therapy', 'radioembolization', 'y 90', 'yttrium 90'] },
  { terms: ['tace', 'transarterial chemoembolization', 'chemoembolization'] },
  { terms: ['tae', 'transarterial embolization', 'bland embolization'] },
  // Imaging
  { terms: ['sstr', 'somatostatin receptor'] },
  { terms: ['ga 68', '68ga', 'gallium 68'] },
  // Study language
  { terms: ['rct', 'rcts', 'randomized controlled trial', 'randomized trial'] },
  { terms: ['pfs', 'progression free survival'] },
  { terms: ['os', 'overall survival'] },
  { terms: ['qol', 'quality of life'] },
];
