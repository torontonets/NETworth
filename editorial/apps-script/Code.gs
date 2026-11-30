/**
 * NET Worth · editorial intake (Milestone 5)
 * Google Apps Script bound to the editorial queue Google Sheet.
 *
 * Source of truth: editorial/apps-script/Code.gs in github.com/torontonets/NETworth.
 * To update the live script, paste this whole file over Code.gs in the Sheet's
 * Extensions → Apps Script editor. Setup guide: docs/07-editorial-intake-guide.md.
 *
 * What it does
 *  - setUpNetWorth(): one-time setup. Creates the submission Google Form, the
 *    Queue / Editors / Audit log tabs, and the triggers. Safe to run again.
 *  - handleFormSubmit(): runs on every form submission. Adds a row to Queue,
 *    then processes it: editor check, DOI/PMID clean-up, PubMed and Crossref
 *    metadata, word limits and duplicate check. Ends in one of the statuses
 *    ready_for_review, revision_required, duplicate, rejected or processing_error.
 *  - retryProcessingErrors(): hourly; retries rows whose metadata lookup failed
 *    because PubMed or Crossref was temporarily unavailable (3 attempts max).
 *
 * Rules kept here on purpose
 *  - Metadata is never invented. A field that PubMed and Crossref do not
 *    provide stays empty and is listed in metadata_flags.
 *  - Possible duplicates are flagged, never merged or deleted.
 *  - Re-processing never overwrites a cell someone has filled in.
 *  - No secrets are needed for this milestone. Optional settings live in
 *    Project Settings → Script properties (see SETTINGS below), never in GitHub.
 *
 * The functions in section 2 are pure (no Google services) and are tested in
 * tests/editorial.test.ts. Sections 3–6 use Google services.
 */

// ============================================================ 0. Start here
// setUpNetWorth is first in the file so it is the function selected by
// default in the Apps Script toolbar. Run it once (see the guide).

/** One-time setup. Safe to run again: it repairs and updates, never deletes rows. */
function setUpNetWorth() {
  var ss = ss_();
  var props = PropertiesService.getScriptProperties();

  // Queue: the existing first tab with the header row, renamed.
  var queue = ss.getSheetByName(NW.TABS.queue);
  if (!queue) {
    queue = ss.getSheets().filter(function (sh) { return sh.getRange(1, 1).getValue() === 'study_id'; })[0] || ss.getSheets()[0];
    queue.setName(NW.TABS.queue);
  }
  ensureTab_(NW.TABS.queue, NW.HEADERS, 0);
  var statusCol = headerMap_(queue).status;
  queue.getRange(2, statusCol, Math.max(queue.getMaxRows() - 1, 1), 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(NW.STATUSES, true).setAllowInvalid(false).build());

  var editors = ensureTab_(NW.TABS.editors, NW.EDITOR_HEADERS, 1);
  var me = Session.getEffectiveUser().getEmail().toLowerCase();
  if (editors.getLastRow() < 2) editors.appendRow([me, '', 'yes', '']);
  protectForOwner_(editors, 'Only the owner can change who may submit.');

  var audit = ensureTab_(NW.TABS.audit, NW.AUDIT_HEADERS, 2);
  protectForOwner_(audit, 'Audit log: written by the script only.');

  // Form: created once; settings refreshed on every run.
  var form = null;
  if (props.getProperty('FORM_ID')) {
    try { form = FormApp.openById(props.getProperty('FORM_ID')); } catch (e) { form = null; }
  }
  if (!form) {
    form = FormApp.create('NET Worth study submission – ' + env_());
    props.setProperty('FORM_ID', form.getId());
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    SpreadsheetApp.flush();
    var raw = ss.getSheets().filter(function (sh) {
      var url = sh.getFormUrl && sh.getFormUrl();
      return url && url.indexOf(form.getId()) >= 0;
    })[0];
    if (raw) { raw.setName(NW.TABS.raw); protectForOwner_(raw, 'Raw form answers: kept unchanged as a record.'); }
  }
  buildForm_(form);

  // Triggers: replace ours, leave any others alone.
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['handleFormSubmit', 'retryProcessingErrors'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('handleFormSubmit').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('retryProcessingErrors').timeBased().everyHours(1).create();

  audit_('', 'setup', me, '', '', 'Setup run (' + env_() + ').');
  // No pop-up here: when run from the script editor, a pop-up waits in the Sheet
  // tab and the run times out if nobody clicks OK. Results go to the log and a toast.
  console.log('NET Worth setup complete (' + env_() + ').');
  console.log('Link for editors: ' + form.getPublishedUrl());
  console.log('Edit the form (owner only): ' + form.getEditUrl());
  ss.toast('Setup complete. Use NET Worth → Show form links for the form addresses.', 'NET Worth', 10);
}

// ============================================================ 1. Settings

var NW = {
  // Statuses from the project brief. Milestone 5 uses the first seven.
  STATUSES: [
    'submitted', 'processing', 'ready_for_review', 'revision_required', 'duplicate',
    'processing_error', 'rejected', 'approved', 'published', 'archived',
  ],

  // Queue columns. Order matches the Sheet; the script finds columns by name,
  // so moving a column in the Sheet does not break it.
  HEADERS: [
    'study_id', 'status', 'submitted_at', 'submitted_by', 'raw_identifier', 'doi', 'pmid',
    'publication_url', 'title', 'authors', 'journal', 'year', 'citation',
    'primary_tumour_sites', 'clinical_domains', 'study_types', 'stripe_index',
    'question', 'findings', 'so_what', 'caveats', 'metadata_flags', 'duplicate_of',
    'approved_by', 'approved_at', 'approved_version_hash', 'published_at', 'updated_at',
    'version', 'notes', 'submitter_notes', 'attempts',
  ],

  TABS: { queue: 'Queue', editors: 'Editors', audit: 'Audit log', raw: 'Form responses (raw)' },
  EDITOR_HEADERS: ['email', 'name', 'active', 'domains (optional)'],
  AUDIT_HEADERS: ['when', 'study_id', 'action', 'by', 'from_status', 'to_status', 'details'],

  // Must match src/data/taxonomy.ts and src/data/stripe.ts (a test checks this).
  SITES: [
    { id: 'small-bowel', label: 'Small bowel' },
    { id: 'pancreas', label: 'Pancreas' },
    { id: 'other-gi', label: 'Other gastrointestinal' },
    { id: 'lung', label: 'Lung' },
    { id: 'other', label: 'Other' },
  ],
  DOMAINS: [
    { id: 'epidemiology', label: 'Epidemiology & natural history' },
    { id: 'biology-pathology', label: 'Biology, pathology & molecular profiling' },
    { id: 'surgery', label: 'Surgery & perioperative care' },
    { id: 'systemic-therapy', label: 'Systemic therapy' },
    { id: 'radionuclide', label: 'Radionuclide therapy & theranostics' },
    { id: 'liver-directed', label: 'Liver-directed & locoregional therapies' },
    { id: 'survivorship', label: 'Survivorship' },
    { id: 'endocrine-syndrome', label: 'Endocrine syndrome and management' },
    { id: 'healthcare-delivery', label: 'Healthcare delivery' },
  ],
  TYPES: [
    { id: 'rct', label: 'Randomized controlled trial' },
    { id: 'observational', label: 'Observational study' },
    { id: 'meta-review', label: 'Meta-analysis / review' },
    { id: 'guidelines', label: 'Guidelines / guidance' },
    { id: 'translational', label: 'Translational research' },
    { id: 'other', label: 'Other' },
  ],
  STRIPE: [
    { level: 1, name: 'Must know', definition: 'Foundational knowledge for most NET clinicians.' },
    { level: 2, name: 'Should know', definition: 'Broadly applicable evidence informing common decisions.' },
    { level: 3, name: 'Good to know', definition: 'Evidence relevant to specific clinical contexts.' },
    { level: 4, name: 'Specialized knowledge', definition: 'Uncommon or complex clinical scenarios.' },
    { level: 5, name: 'Deep dive', definition: 'Highly specific or rare clinical questions.' },
  ],

  WORD_LIMITS: { question: 30, findings: 30, so_what: 50, caveats: 30, total: 140 },
  MAX_ATTEMPTS: 3,
  TITLE_SIMILARITY: 0.85,

  // Form question titles. Changing a title here changes the form at the next setup.
  Q: {
    identifier: 'Study identifier',
    sites: 'Primary tumour site',
    domains: 'Clinical domain',
    types: 'Study type',
    stripe: 'Stripe Index',
    question: 'Question',
    findings: 'Findings',
    so_what: 'So what?',
    caveats: 'Caveats (optional)',
    notes: 'Notes for the editors-in-chief (optional, not published)',
  },
};

// Optional Script properties (Project Settings → Script properties):
//   ENV            TEST or LIVE. Shown in the form title. Default TEST.
//   NCBI_EMAIL     Contact address sent to PubMed, as NCBI asks of automated tools.
//   NCBI_API_KEY   Raises PubMed's rate limit. Not needed at NET Worth's volume.
//   CROSSREF_MAILTO Contact address sent to Crossref ("polite pool").
// Set by setup, do not edit: FORM_ID.

// ============================================================ 2. Pure logic (tested)

/** Words in a piece of text. */
function wordCount(s) {
  var t = String(s == null ? '' : s).trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Word-limit problems in the narrative, as plain sentences. Empty = fine. */
function checkNarrative(f) {
  var L = NW.WORD_LIMITS;
  var out = [];
  var names = { question: 'Question', findings: 'Findings', so_what: 'So what?', caveats: 'Caveats' };
  ['question', 'findings', 'so_what', 'caveats'].forEach(function (k) {
    var n = wordCount(f[k]);
    if (k !== 'caveats' && n === 0) out.push(names[k] + ' is empty.');
    if (n > L[k]) out.push(names[k] + ' has ' + n + ' words (limit ' + L[k] + ').');
  });
  var total = wordCount(f.question) + wordCount(f.findings) + wordCount(f.so_what) + wordCount(f.caveats);
  if (total > L.total) out.push('Narrative has ' + total + ' words in total (limit ' + L.total + ').');
  return out;
}

function safeDecode_(s) {
  try { return decodeURIComponent(s); } catch (e) { return s; }
}

/**
 * Clean up what the editor typed into a DOI, a PMID or a web link.
 * Accepts: 10.1056/NEJMoa1316158, doi:10.…, https://doi.org/10.…,
 * publisher links that contain a DOI, 25014687, PMID: 25014687,
 * https://pubmed.ncbi.nlm.nih.gov/25014687/, or any other https link.
 */
function normalizeIdentifier(raw) {
  var s = String(raw == null ? '' : raw).trim();
  var out = { raw: s, doi: '', pmid: '', url: '', error: '' };
  if (!s) { out.error = 'No identifier was entered.'; return out; }
  var m;
  m = s.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{1,9})/i) || s.match(/ncbi\.nlm\.nih\.gov\/pubmed\/(\d{1,9})/i);
  if (m) { out.pmid = m[1]; return out; }
  m = s.match(/^(?:pmid\s*[:#]?\s*)?(\d{1,9})\.?$/i);
  if (m) { out.pmid = m[1]; return out; }
  m = safeDecode_(s).match(/(10\.\d{4,9}\/[^\s"'<>]+)/);
  if (m) {
    var doi = m[1].replace(/[?#].*$/, '');
    doi = doi.replace(/\/(full|abstract|pdf|epdf|fulltext|html)(\/.*)?$/i, '');
    doi = doi.replace(/[.,;:]+$/, '');
    // Drop a closing bracket that is not part of the DOI, e.g. "(doi:10.x/y)".
    while (/\)$/.test(doi) && (doi.match(/\)/g) || []).length > (doi.match(/\(/g) || []).length) doi = doi.slice(0, -1);
    out.doi = doi;
    if (/^https?:\/\//i.test(s) && !/doi\.org\//i.test(s)) out.url = s;
    return out;
  }
  if (/^https?:\/\/\S+$/i.test(s)) { out.url = s; return out; }
  out.error = 'Not recognized as a DOI, a PubMed ID or a web link.';
  return out;
}

/**
 * DOI from an article web page's HTML, using the standard tags most journals
 * publish for Google Scholar (citation_doi, dc.identifier). '' if none.
 */
function extractDoiFromHtml(html) {
  var h = String(html || '');
  var m = h.match(/<meta[^>]+name=["'](?:citation_doi|dc\.identifier|DC\.Identifier|prism\.doi)["'][^>]*content=["']\s*(?:doi:|https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[^"'\s]+)["']/i) ||
    h.match(/<meta[^>]+content=["']\s*(?:doi:|https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[^"'\s]+)["'][^>]*name=["'](?:citation_doi|dc\.identifier|prism\.doi)["']/i);
  return m ? m[1] : '';
}

/** PubMed abbreviates page ranges ("224-33"); write them in full ("224–233"). */
function expandPages(p) {
  var s = String(p || '').trim();
  var m = s.match(/^([A-Za-z]?)(\d+)\s*[-–]\s*([A-Za-z]?)(\d+)$/);
  if (!m) return s.replace(/-/g, '–');
  var a = m[2], b = m[4];
  if (b.length < a.length) b = a.slice(0, a.length - b.length) + b;
  return m[1] + a + '–' + (m[3] || m[1]) + b;
}

function stripTags_(s) {
  return String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
}

function cleanTitle_(s) {
  return stripTags_(s).replace(/\.$/, '');
}

function citationOf_(volume, issue, pages) {
  var v = String(volume || '').trim(), i = String(issue || '').trim(), p = String(pages || '').trim();
  if (!v && !p) return '';
  return v + (i ? '(' + i + ')' : '') + (p ? ':' + expandPages(p) : '');
}

/** Metadata from a PubMed esummary JSON response, or null if absent. */
function parsePubmedSummary(json, pmid) {
  var r = json && json.result && json.result[String(pmid)];
  if (!r || r.error) return null;
  var doi = '';
  (r.articleids || []).forEach(function (a) { if (a.idtype === 'doi' && !doi) doi = a.value; });
  var year = (String(r.pubdate || r.epubdate || r.sortpubdate || '').match(/\d{4}/) || [''])[0];
  var authors = (r.authors || []).filter(function (a) { return !a.authtype || a.authtype === 'Author'; })
    .map(function (a) { return a.name; }).filter(Boolean);
  return {
    pmid: String(r.uid || pmid),
    doi: doi,
    title: cleanTitle_(r.title),
    authors: authors,
    journal: String(r.source || '').trim(),
    year: year,
    citation: citationOf_(r.volume, r.issue, r.pages),
  };
}

/** Metadata from a Crossref /works/{doi} JSON response, or null. */
function parseCrossref(json) {
  var m = json && json.message;
  if (!m) return null;
  var parts = (m.issued && m.issued['date-parts'] && m.issued['date-parts'][0]) ||
    (m['published-print'] && m['published-print']['date-parts'][0]) ||
    (m['published-online'] && m['published-online']['date-parts'][0]) || [];
  var authors = (m.author || []).filter(function (a) { return a.family; }).map(function (a) {
    var initials = String(a.given || '').split(/[\s.\-]+/).filter(Boolean).map(function (g) { return g.charAt(0).toUpperCase(); }).join('');
    return a.family + (initials ? ' ' + initials : '');
  });
  return {
    pmid: '',
    doi: String(m.DOI || ''),
    title: cleanTitle_((m.title || [])[0]),
    authors: authors,
    journal: String(((m['short-container-title'] || [])[0]) || ((m['container-title'] || [])[0]) || '').trim(),
    year: parts[0] ? String(parts[0]) : '',
    citation: citationOf_(m.volume, m.issue, m.page),
  };
}

/**
 * Combine PubMed (preferred) and Crossref. Nothing is invented: a field
 * neither source has stays empty and is named in flags.
 */
function mergeMetadata(pm, cr, ids) {
  var fields = ['title', 'authors', 'journal', 'year', 'citation'];
  var out = { doi: '', pmid: '', title: '', authors: [], journal: '', year: '', citation: '', flags: [] };
  fields.forEach(function (f) {
    var a = pm && pm[f], b = cr && cr[f];
    var has = function (v) { return Array.isArray(v) ? v.length > 0 : !!v; };
    out[f] = has(a) ? a : has(b) ? b : out[f];
  });
  out.pmid = (pm && pm.pmid) || (ids && ids.pmid) || '';
  out.doi = (pm && pm.doi) || (cr && cr.doi) || (ids && ids.doi) || '';
  if (!pm && !cr) out.flags.push('Not found in PubMed or Crossref: check the identifier.');
  else {
    if (!pm) out.flags.push('Not found in PubMed (details from Crossref).');
    if (!cr && out.doi) out.flags.push('Not found in Crossref (details from PubMed).');
    if (!out.doi) out.flags.push('No DOI found.');
    fields.forEach(function (f) {
      var v = out[f];
      if (Array.isArray(v) ? !v.length : !v) out.flags.push('Missing ' + f + ': please add it by hand.');
    });
  }
  return out;
}

// British spellings → American, so "tumour" and "tumor" titles compare equal
// (same list as src/data/synonyms.ts; a test checks this).
var SPELLING = [['tumour', 'tumor'], ['analogue', 'analog'], ['randomis', 'randomiz'], ['oesophag', 'esophag'],
  ['diarrhoea', 'diarrhea'], ['oedema', 'edema'], ['haemorrh', 'hemorrh'], ['favour', 'favor'], ['centre', 'center']];

/** Lowercased words, accents and punctuation removed, spelling unified: used to compare titles. */
function normTitle(s) {
  var t = ' ' + String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ') + ' ';
  SPELLING.forEach(function (p) { t = t.split(' ' + p[0]).join(' ' + p[1]); });
  return t.replace(/\s+/g, ' ').trim();
}

/** Share of distinct words two titles have in common (0 to 1). */
function titleSimilarity(a, b) {
  var wa = normTitle(a).split(' ').filter(function (w) { return w.length > 2; });
  var wb = normTitle(b).split(' ').filter(function (w) { return w.length > 2; });
  if (!wa.length || !wb.length) return 0;
  var A = {}, B = {}, inter = 0, union = 0, k;
  wa.forEach(function (w) { A[w] = 1; });
  wb.forEach(function (w) { B[w] = 1; });
  for (k in A) { union++; if (B[k]) inter++; }
  for (k in B) if (!A[k]) union++;
  return inter / union;
}

/**
 * Other queue rows that may be the same study. Same DOI or PMID = exact;
 * very similar title = possible. Rejected and failed rows are ignored.
 */
function findDuplicates(c, rows) {
  var exact = [], possible = [];
  var doi = String(c.doi || '').toLowerCase(), pmid = String(c.pmid || '');
  rows.forEach(function (r) {
    if (!r.study_id || r.study_id === c.study_id) return;
    if (r.status === 'rejected' || r.status === 'processing_error') return;
    if ((doi && String(r.doi || '').toLowerCase() === doi) || (pmid && String(r.pmid || '') === pmid)) exact.push(r.study_id);
    else if (c.title && r.title && titleSimilarity(c.title, r.title) >= NW.TITLE_SIMILARITY) possible.push(r.study_id);
  });
  return { exact: exact, possible: possible };
}

/** Form checkbox labels to taxonomy IDs. */
function labelsToIds(labels, list) {
  var ids = [], unknown = [];
  (labels || []).forEach(function (l) {
    var hit = list.filter(function (x) { return x.label === String(l).trim(); })[0];
    if (hit) ids.push(hit.id); else unknown.push(l);
  });
  return { ids: ids, unknown: unknown };
}

/** The Stripe Index choice text starts with its number: "2 · Should know …". */
function stripeFromChoice(s) {
  var m = String(s || '').match(/^\s*([1-5])\b/);
  return m ? Number(m[1]) : null;
}

function stripeChoices() {
  return NW.STRIPE.map(function (l) { return l.level + ' · ' + l.name + ': ' + l.definition; });
}

/**
 * Is this email an active editor? rows = Editors tab rows [email, name, active].
 * The name column may be empty; only email and active matter.
 */
function isActiveEditor(rows, email) {
  var e = String(email || '').trim().toLowerCase();
  if (!e) return false;
  return (rows || []).some(function (r) {
    var active = String(r[2] == null ? '' : r[2]).trim().toLowerCase();
    return String(r[0] || '').trim().toLowerCase() === e && ['yes', 'y', 'true'].indexOf(active) >= 0;
  });
}

/** Next study ID: nw-0001, nw-0002 … (format pending open question Q7). */
function nextStudyId(existing) {
  var max = 0;
  (existing || []).forEach(function (id) {
    var m = String(id).match(/^nw-(\d+)$/);
    if (m) max = Math.max(max, Number(m[1]));
  });
  return 'nw-' + ('000' + (max + 1)).slice(-Math.max(4, String(max + 1).length));
}

/** Map form answers (title → answer) to queue fields. */
function parseSubmission(answers, email) {
  var Q = NW.Q, a = answers || {};
  var asList = function (v) { return Array.isArray(v) ? v : v ? [v] : []; };
  var sites = labelsToIds(asList(a[Q.sites]), NW.SITES);
  var domains = labelsToIds(asList(a[Q.domains]), NW.DOMAINS);
  var types = labelsToIds(asList(a[Q.types]), NW.TYPES);
  var unknown = sites.unknown.concat(domains.unknown, types.unknown);
  var text = function (k) { return String(a[k] == null ? '' : a[k]).trim(); };
  return {
    submitted_by: String(email || '').trim().toLowerCase(),
    raw_identifier: text(Q.identifier),
    primary_tumour_sites: sites.ids.join(', '),
    clinical_domains: domains.ids.join(', '),
    study_types: types.ids.join(', '),
    stripe_index: stripeFromChoice(a[Q.stripe]) || '',
    question: text(Q.question),
    findings: text(Q.findings),
    so_what: text(Q.so_what),
    caveats: text(Q.caveats),
    submitter_notes: text(Q.notes),
    problems: unknown.length ? ['Unrecognized choices: ' + unknown.join('; ') + '.'] : [],
  };
}

/**
 * Final status after processing, with the reasons to record.
 * Order matters: an unauthorized submission is rejected before anything else.
 */
function decideStatus(x) {
  if (!x.authorized) return { status: 'rejected', notes: ['Submitted from an account that is not on the Editors list.'] };
  if (x.identifierError) return { status: 'revision_required', notes: [x.identifierError] };
  var notes = (x.problems || []).concat(x.narrative || []);
  if (x.notFound) notes.push('Identifier not found in PubMed or Crossref.');
  if (x.exactDuplicates && x.exactDuplicates.length) {
    return { status: 'duplicate', notes: ['Same DOI or PMID as ' + x.exactDuplicates.join(', ') + '.'].concat(notes) };
  }
  if (x.possibleDuplicates && x.possibleDuplicates.length) notes.push('Similar title to ' + x.possibleDuplicates.join(', ') + ': check before approving.');
  if ((x.problems || []).length || (x.narrative || []).length || x.notFound) return { status: 'revision_required', notes: notes };
  return { status: 'ready_for_review', notes: notes };
}

// ============================================================ 3. PubMed and Crossref

/** Temporary failure (network, rate limit, server error): worth retrying later. */
function TemporaryError(message) { this.name = 'TemporaryError'; this.message = message; }

/** GET JSON with up to 3 tries and growing waits. 404 → null. */
function fetchJson_(url) {
  var waits = [0, 2000, 5000];
  var last = '';
  for (var i = 0; i < waits.length; i++) {
    if (waits[i]) Utilities.sleep(waits[i]);
    try {
      var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { Accept: 'application/json' } });
      var code = res.getResponseCode();
      if (code === 200) return JSON.parse(res.getContentText());
      if (code === 404) return null;
      last = 'HTTP ' + code;
      if (code !== 429 && code < 500) return null;
    } catch (e) {
      last = String(e && e.message || e);
    }
  }
  throw new TemporaryError(last || 'no response');
}

function ncbiParams_() {
  var p = PropertiesService.getScriptProperties();
  var q = '&tool=networth';
  if (p.getProperty('NCBI_EMAIL')) q += '&email=' + encodeURIComponent(p.getProperty('NCBI_EMAIL'));
  if (p.getProperty('NCBI_API_KEY')) q += '&api_key=' + encodeURIComponent(p.getProperty('NCBI_API_KEY'));
  return q;
}

var EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';

function pmidFromDoi_(doi) {
  var json = fetchJson_(EUTILS + 'esearch.fcgi?db=pubmed&retmode=json&term=' + encodeURIComponent('"' + doi + '"[doi]') + ncbiParams_());
  var ids = json && json.esearchresult && json.esearchresult.idlist || [];
  return ids.length === 1 ? ids[0] : '';
}

function fetchPubmed_(pmid) {
  var json = fetchJson_(EUTILS + 'esummary.fcgi?db=pubmed&retmode=json&id=' + encodeURIComponent(pmid) + ncbiParams_());
  return parsePubmedSummary(json, pmid);
}

function fetchCrossref_(doi) {
  var mail = PropertiesService.getScriptProperties().getProperty('CROSSREF_MAILTO');
  var json = fetchJson_('https://api.crossref.org/works/' + encodeURIComponent(doi) + (mail ? '?mailto=' + encodeURIComponent(mail) : ''));
  return parseCrossref(json);
}

/** Metadata for a cleaned-up identifier. Throws TemporaryError if a source is down. */
/** Try to read the DOI from a publisher's article page. Never throws. */
function doiFromPage_(url) {
  try {
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    return res.getResponseCode() === 200 ? extractDoiFromHtml(res.getContentText()) : '';
  } catch (e) {
    return '';
  }
}

function getMetadata_(ident) {
  if (!ident.pmid && !ident.doi && ident.url) {
    var found = doiFromPage_(ident.url);
    if (found) ident = { raw: ident.raw, doi: found, pmid: '', url: ident.url, error: '' };
  }
  if (!ident.pmid && !ident.doi) {
    return { doi: '', pmid: '', title: '', authors: [], journal: '', year: '', citation: '', urlOnly: true,
      flags: ['No DOI found at this link (the journal page may block automated reading): add the DOI, or the study details, by hand.'] };
  }
  var pmid = ident.pmid || pmidFromDoi_(ident.doi);
  var pm = pmid ? fetchPubmed_(pmid) : null;
  var doi = ident.doi || (pm && pm.doi) || '';
  var cr = doi ? fetchCrossref_(doi) : null;
  var meta = mergeMetadata(pm, cr, { pmid: pmid, doi: doi });
  meta.notFound = !pm && !cr;
  return meta;
}

// ============================================================ 4. Sheet helpers

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function now_() {
  return Utilities.formatDate(new Date(), ss_().getSpreadsheetTimeZone() || 'Etc/UTC', 'yyyy-MM-dd HH:mm');
}

function queue_() { return ss_().getSheetByName(NW.TABS.queue); }

/** Column number (1-based) of each header in a sheet. */
function headerMap_(sheet) {
  var row = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var map = {};
  row.forEach(function (h, i) { if (h) map[String(h).trim()] = i + 1; });
  return map;
}

function readQueue_() {
  var sh = queue_(), map = headerMap_(sh), last = sh.getLastRow();
  if (last < 2) return [];
  var values = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
  return values.map(function (v, i) {
    var r = { _row: i + 2 };
    for (var h in map) r[h] = v[map[h] - 1];
    return r;
  });
}

function findRow_(studyId) {
  return readQueue_().filter(function (r) { return r.study_id === studyId; })[0] || null;
}

/** Write fields to a row. With onlyIfEmpty, filled cells are left alone. */
function writeFields_(rowNum, fields, onlyIfEmpty) {
  var sh = queue_(), map = headerMap_(sh);
  for (var k in fields) {
    if (!map[k]) continue;
    var cell = sh.getRange(rowNum, map[k]);
    if (onlyIfEmpty && String(cell.getValue()).trim() !== '') continue;
    cell.setValue(fields[k]);
  }
}

function audit_(studyId, action, by, from, to, details) {
  ss_().getSheetByName(NW.TABS.audit).appendRow([now_(), studyId, action, by || 'script', from || '', to || '', details || '']);
}

function setStatus_(row, to, by, details) {
  writeFields_(row._row, { status: to, updated_at: now_() });
  audit_(row.study_id, 'status', by, row.status, to, details);
  row.status = to;
}

function activeEditors_() {
  var sh = ss_().getSheetByName(NW.TABS.editors);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
}

// ============================================================ 5. Intake

/** Form-submit trigger (installed by setup). */
function handleFormSubmit(e) {
  var resp = e.response;
  var answers = {};
  resp.getItemResponses().forEach(function (ir) { answers[ir.getItem().getTitle()] = ir.getResponse(); });
  var sub = parseSubmission(answers, resp.getRespondentEmail());
  var studyId;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = queue_(), map = headerMap_(sh);
    studyId = nextStudyId(readQueue_().map(function (r) { return r.study_id; }));
    var fields = {
      study_id: studyId, status: 'submitted', submitted_at: now_(), submitted_by: sub.submitted_by,
      raw_identifier: sub.raw_identifier, primary_tumour_sites: sub.primary_tumour_sites,
      clinical_domains: sub.clinical_domains, study_types: sub.study_types, stripe_index: sub.stripe_index,
      question: sub.question, findings: sub.findings, so_what: sub.so_what, caveats: sub.caveats,
      submitter_notes: sub.submitter_notes, notes: sub.problems.join(' '), version: 1, attempts: 0, updated_at: now_(),
    };
    var row = [];
    for (var h in map) row[map[h] - 1] = fields[h] == null ? '' : fields[h];
    for (var i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = '';
    sh.appendRow(row);
    audit_(studyId, 'submitted', sub.submitted_by, '', 'submitted', sub.raw_identifier);
  } finally {
    lock.releaseLock();
  }
  processStudy_(studyId, 'script');
}

/** Process one queue row. Safe to run again on the same row. */
function processStudy_(studyId, by) {
  var row = findRow_(studyId);
  if (!row) return;
  setStatus_(row, 'processing', by);

  var authorized = isActiveEditor(activeEditors_(), row.submitted_by);
  if (!authorized) return finish_(row, decideStatus({ authorized: false }), by);

  // A DOI or PMID typed into its own column (e.g., after a link gave none) wins.
  var ident = normalizeIdentifier(row.doi || row.pmid || row.raw_identifier);
  if (!ident.url && /^https?:\/\//i.test(String(row.raw_identifier))) ident.url = String(row.raw_identifier).trim();
  if (ident.error) return finish_(row, decideStatus({ authorized: true, identifierError: ident.error }), by);

  var meta;
  try {
    meta = getMetadata_(ident);
  } catch (e) {
    if (!(e instanceof TemporaryError)) throw e;
    var attempts = Number(row.attempts || 0) + 1;
    writeFields_(row._row, { attempts: attempts, notes: 'PubMed or Crossref did not respond (' + e.message + '). ' +
      (attempts < NW.MAX_ATTEMPTS ? 'Will retry automatically within the hour (attempt ' + attempts + ' of ' + NW.MAX_ATTEMPTS + ').'
        : 'Gave up after ' + NW.MAX_ATTEMPTS + ' attempts: use NET Worth → Re-check selected study.') });
    setStatus_(row, 'processing_error', by, e.message);
    return;
  }

  writeFields_(row._row, {
    doi: meta.doi, pmid: meta.pmid, publication_url: ident.url, title: meta.title,
    authors: (meta.authors || []).join('; '), journal: meta.journal, year: meta.year, citation: meta.citation,
  }, true);
  row = findRow_(studyId);

  var dups = findDuplicates({ study_id: studyId, doi: row.doi, pmid: row.pmid, title: row.title }, readQueue_());
  var decision = decideStatus({
    authorized: true,
    problems: String(row.notes || '').indexOf('Unrecognized choices') === 0 ? [row.notes] : [],
    narrative: checkNarrative(row),
    notFound: meta.notFound,
    exactDuplicates: dups.exact,
    possibleDuplicates: dups.possible,
  });
  writeFields_(row._row, {
    metadata_flags: (meta.flags || []).join(' '),
    duplicate_of: dups.exact.concat(dups.possible).join(', '),
    attempts: 0,
  });
  finish_(row, decision, by);
}

function finish_(row, decision, by) {
  writeFields_(row._row, { notes: decision.notes.join(' ') });
  setStatus_(row, decision.status, by, decision.notes.join(' '));
}

/** Hourly trigger: retry metadata lookups that failed for temporary reasons. */
function retryProcessingErrors() {
  readQueue_().forEach(function (r) {
    if (r.status === 'processing_error' && Number(r.attempts || 0) < NW.MAX_ATTEMPTS) processStudy_(r.study_id, 'script (retry)');
  });
}

/** Menu: re-check the study in the selected row (e.g., after fixing its identifier). */
function recheckSelected() {
  var ui = SpreadsheetApp.getUi();
  var sh = ss_().getActiveSheet();
  if (sh.getName() !== NW.TABS.queue) return ui.alert('Select a study row in the Queue tab first.');
  var rowNum = sh.getActiveRange().getRow();
  var row = readQueue_().filter(function (r) { return r._row === rowNum; })[0];
  if (!row) return ui.alert('Select a study row in the Queue tab first.');
  if (['approved', 'published', 'archived'].indexOf(row.status) >= 0) return ui.alert(row.study_id + ' is ' + row.status + ' and is not re-checked.');
  writeFields_(rowNum, { attempts: 0 });
  processStudy_(row.study_id, Session.getActiveUser().getEmail() || 'editor-in-chief');
  ui.alert(row.study_id + ' re-checked: ' + findRow_(row.study_id).status + '.');
}

// ============================================================ 6. Setup and menu

function onOpen() {
  SpreadsheetApp.getUi().createMenu('NET Worth')
    .addItem('Re-check selected study', 'recheckSelected')
    .addItem('Show form links', 'showFormLinks')
    .addSeparator()
    .addItem('Set up (first time, safe to repeat)', 'setUpNetWorth')
    .addToUi();
}

function env_() {
  return (PropertiesService.getScriptProperties().getProperty('ENV') || 'TEST').toUpperCase();
}

function ensureTab_(name, headers, index) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name, index);
  var have = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String) : [];
  headers.forEach(function (h) {
    if (have.indexOf(h) < 0) { sh.getRange(1, have.length + 1).setValue(h); have.push(h); }
  });
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, have.length).setFontWeight('bold');
  return sh;
}

function protectForOwner_(sh, description) {
  var existing = sh.getProtections(SpreadsheetApp.ProtectionType.SHEET);
  var p = existing.length ? existing[0] : sh.protect();
  p.setDescription(description);
  var me = Session.getEffectiveUser();
  p.addEditor(me);
  p.removeEditors(p.getEditors().filter(function (u) { return u.getEmail() !== me.getEmail(); }));
  if (p.canDomainEdit()) p.setDomainEdit(false);
}

/** Form settings every run; questions only when the form is new or empty
 * (rebuilding questions would add duplicate columns to the raw responses tab). */
function buildForm_(form) {
  var Q = NW.Q;
  form.setTitle('NET Worth · Submit a study' + (env_() === 'LIVE' ? '' : ' (' + env_() + ')'))
    .setDescription('For NET Worth editors. Sign in with the Google account on the editors list. ' +
      'Bibliographic details are looked up automatically from the DOI or PubMed ID. ' +
      'Nothing is published until Julie or Thor approves it.')
    .setConfirmationMessage('Thank you. Your submission is in the queue for review.')
    .setAllowResponseEdits(false)
    .setLimitOneResponsePerUser(false)
    .setShowLinkToRespondAgain(true)
    .setCollectEmail(true);
  try { form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED); } catch (e) { /* older API: setCollectEmail is enough */ }

  if (form.getItems().length) return false;

  var words = function (n) { return '^\\s*\\S+(\\s+\\S+){0,' + (n - 1) + '}\\s*$'; };
  var para = function (title, help, n, required) {
    var v = FormApp.createParagraphTextValidation().requireTextMatchesPattern(words(n))
      .setHelpText('Please keep this to ' + n + ' words or fewer.').build();
    form.addParagraphTextItem().setTitle(title).setHelpText(help).setRequired(required).setValidation(v);
  };
  var boxes = function (title, help, list) {
    var it = form.addCheckboxItem().setTitle(title).setHelpText(help).setRequired(true);
    it.setChoices(list.map(function (x) { return it.createChoice(x.label); }));
  };

  form.addTextItem().setTitle(Q.identifier).setRequired(true)
    .setHelpText('DOI (preferred), PubMed ID, or a link to the article. Examples: 10.1056/NEJMoa1316158 · 25014687');
  boxes(Q.sites, 'Tick all that apply.', NW.SITES);
  boxes(Q.domains, 'Tick all that apply.', NW.DOMAINS);
  boxes(Q.types, 'Tick all that apply.', NW.TYPES);
  var s = form.addMultipleChoiceItem().setTitle(Q.stripe).setRequired(true)
    .setHelpText('How specific is this evidence? Specificity, not quality.');
  s.setChoices(stripeChoices().map(function (c) { return s.createChoice(c); }));
  para(Q.question, 'Up to 30 words. The clinical question and the study in brief.', NW.WORD_LIMITS.question, true);
  para(Q.findings, 'Up to 30 words. The main results, with numbers.', NW.WORD_LIMITS.findings, true);
  para(Q.so_what, 'Up to 50 words. Why it matters for practice.', NW.WORD_LIMITS.so_what, true);
  para(Q.caveats, 'Up to 30 words. Leave blank if none.', NW.WORD_LIMITS.caveats, false);
  form.addParagraphTextItem().setTitle(Q.notes).setRequired(false)
    .setHelpText('Anything Julie or Thor should know. Not published.');
  return true;
}

function showFormLinks() {
  var id = PropertiesService.getScriptProperties().getProperty('FORM_ID');
  if (!id) return SpreadsheetApp.getUi().alert('Run NET Worth → Set up first.');
  var form = FormApp.openById(id);
  SpreadsheetApp.getUi().alert('Link for editors:\n' + form.getPublishedUrl() + '\n\nEdit the form:\n' + form.getEditUrl());
}
