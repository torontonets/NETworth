/**
 * NET Worth · editorial intake, approval and publication (Milestones 5 and 6)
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
 *  - approveSelected(): menu, approvers only (Julie, Thor). Records who approved
 *    and a fingerprint of the exact content, then sends the study to GitHub as
 *    a pull request that merges itself once the site's build check passes.
 *  - withdrawSelected(): menu, approvers only. Republishes the study with a
 *    withdrawal notice; its web address stays live (open question Q18).
 *  - syncPublications(): every 5 minutes; marks studies published (or
 *    archived) once GitHub has merged them.
 *  - announce_(): when a NEW study goes live, emails a ready-to-post WhatsApp
 *    Channel message (and the poll from the whatsapp_poll column) to
 *    ANNOUNCE_EMAILS. WhatsApp has no official way to post to a Channel
 *    automatically, so a person pastes it (docs/10-whatsapp-channel-guide.md).
 *  - handleEdit(): any edit to a study's content after approval sends it back to
 *    ready_for_review (open question Q17); the website keeps the approved version.
 *
 * Rules kept here on purpose
 *  - Metadata is never invented. A field that PubMed and Crossref do not
 *    provide stays empty and is listed in metadata_flags.
 *  - Possible duplicates are flagged, never merged or deleted.
 *  - Re-processing never overwrites a cell someone has filled in.
 *  - Nothing is published without an approver's click, and only the exact
 *    content that was approved is published.
 *  - The one secret (GITHUB_TOKEN) lives only in Project Settings → Script
 *    properties, never in GitHub. Published records never contain email addresses.
 *
 * The functions in section 2 are pure (no Google services) and are tested in
 * tests/editorial.test.ts. Sections 3–7 use Google services.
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
  if (editors.getLastRow() < 2) editors.appendRow([me, '', 'yes', '', 'yes']);
  // The owner is always an approver.
  var emap = headerMap_(editors);
  editorRows_().forEach(function (r, i) {
    if (String(r[0]).trim().toLowerCase() === me && !String(r[4] || '').trim()) editors.getRange(i + 2, emap.approver).setValue('yes');
  });
  protectForOwner_(editors, 'Only the owner can change who may submit or approve.');

  // Fill assigned_to for studies not yet published (routing added 9 Dec 2026).
  var qrows = readQueue_(), erows = editorRows_(), qmap0 = headerMap_(queue);
  qrows.forEach(function (r) {
    if (['published', 'archived', 'rejected'].indexOf(r.status) >= 0 || String(r.assigned_to || '').trim()) return;
    var owner = assignedApprover(erows, r.clinical_domains);
    if (owner) queue.getRange(r._row, qmap0.assigned_to).setValue(owner.name || owner.email);
  });

  // Approvers need to write the Audit log when they approve, so they are
  // allowed to edit it; nobody else is.
  var audit = ensureTab_(NW.TABS.audit, NW.AUDIT_HEADERS, 2);
  protectForOwner_(audit, 'Audit log: written by the script only.', approverEmails_());

  // Columns the script fills during approval: a warning appears if someone types in them.
  var qmap = headerMap_(queue);
  NW.SCRIPT_COLUMNS.forEach(function (h) {
    var range = queue.getRange(1, qmap[h], queue.getMaxRows(), 1);
    var p = queue.getProtections(SpreadsheetApp.ProtectionType.RANGE).filter(function (x) { return x.getDescription() === 'script:' + h; })[0] || range.protect();
    p.setDescription('script:' + h).setWarningOnly(true);
  });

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
    if (['handleFormSubmit', 'retryProcessingErrors', 'handleEdit', 'syncPublications'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('handleFormSubmit').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('retryProcessingErrors').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('handleEdit').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('syncPublications').timeBased().everyMinutes(5).create();

  audit_('', 'setup', me, '', '', 'Setup run (' + env_() + ').');
  // No pop-up here: when run from the script editor, a pop-up waits in the Sheet
  // tab and the run times out if nobody clicks OK. Results go to the log and a toast.
  console.log('NET Worth setup complete (' + env_() + ').');
  console.log('Link for editors: ' + form.getPublishedUrl());
  console.log('Edit the form (owner only): ' + form.getEditUrl());
  console.log(props.getProperty('GITHUB_TOKEN') ? 'Publishing to GitHub: set up.' : 'Publishing to GitHub: not set up (no GITHUB_TOKEN).');
  ss.toast('Setup complete. Use NET Worth → Show form links for the form addresses.', 'NET Worth', 10);
}

// ============================================================ 1. Settings

var NW = {
  // Statuses from the project brief. archived = withdrawn from the website.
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
    // Added in Milestone 6 (setup appends them at the end of an existing Sheet).
    'curated_by', 'withdrawn_reason', 'github_pr',
    // Added 1 Dec 2026: short headline shown above the paper title.
    'topic',
    // Added 1 Dec 2026: private poll for the WhatsApp Channel, never published.
    // Format: Question? | option | option | option
    'whatsapp_poll',
    // Added 9 Dec 2026: the approver who owns the study's first clinical domain
    // (from the domains column of the Editors tab). Routing only: either
    // approver can still approve.
    'assigned_to',
  ],

  // Columns whose change after approval needs a new approval (Q17: any change).
  CONTENT_COLUMNS: [
    'doi', 'pmid', 'publication_url', 'title', 'authors', 'journal', 'year', 'citation',
    'primary_tumour_sites', 'clinical_domains', 'study_types', 'stripe_index',
    'question', 'findings', 'so_what', 'caveats', 'curated_by', 'topic',
  ],
  // Filled by the script during approval and publication.
  SCRIPT_COLUMNS: ['approved_by', 'approved_at', 'approved_version_hash', 'published_at', 'version', 'withdrawn_reason', 'github_pr'],

  TABS: { queue: 'Queue', editors: 'Editors', audit: 'Audit log', raw: 'Form responses (raw)' },
  EDITOR_HEADERS: ['email', 'name', 'active', 'domains (optional)', 'approver'],
  AUDIT_HEADERS: ['when', 'study_id', 'action', 'by', 'from_status', 'to_status', 'details'],

  // Must match src/data/taxonomy.ts and src/data/stripe.ts (a test checks this).
  SITES: [
    { id: 'small-bowel', label: 'Small bowel' },
    { id: 'pancreas', label: 'Pancreas' },
    { id: 'other-gi', label: 'Other gastrointestinal' },
    { id: 'lung', label: 'Lung' },
    { id: 'metastases', label: 'Metastases' },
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
    { id: 'meta-review', label: 'Meta-analysis / systematic review' },
    { id: 'review', label: 'Review' },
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

  WORD_LIMITS: { question: 50, findings: 50, so_what: 50, caveats: 30, total: 180 },
  TOPIC_WORDS: 12,
  MAX_ATTEMPTS: 3,
  TITLE_SIMILARITY: 0.85,

  // Form question titles. Changing a title here changes the form at the next setup.
  Q: {
    identifier: 'Study identifier',
    sites: 'Primary tumour site',
    domains: 'Clinical domain',
    types: 'Study type',
    stripe: 'Stripe Index',
    topic: 'Topic',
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
//   GITHUB_TOKEN   Fine-grained GitHub token, this repository only, Contents and
//                  Pull requests read/write. Without it nothing can be published.
//                  Put it ONLY in the Sheet that is meant to publish.
//   GITHUB_REPO    Default torontonets/NETworth.
//   NOTIFY_EMAILS  Who gets an email when a new study is waiting for review,
//                  comma-separated (e.g. one address now, a second later).
//                  Kept here, not in the code, because the repository is public.
//   ANNOUNCE_EMAILS Who gets the "ready to post on WhatsApp" email when a new
//                  study goes live. Default: the NOTIFY_EMAILS addresses.
//   SITE_URL       Website address used in WhatsApp posts.
//                  Default https://torontonets.github.io/NETworth (change it
//                  when the custom domain goes live).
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
  if (f.topic != null && wordCount(f.topic) > NW.TOPIC_WORDS) out.push('Topic has ' + wordCount(f.topic) + ' words (limit ' + NW.TOPIC_WORDS + ').');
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
    topic: text(Q.topic),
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

// ---- Approval and publication (Milestone 6)

/** Is this email an active approver? rows = Editors tab rows [email, name, active, domains, approver]. */
function isApprover(rows, email) {
  var e = String(email || '').trim().toLowerCase();
  var yes = function (v) { return ['yes', 'y', 'true'].indexOf(String(v == null ? '' : v).trim().toLowerCase()) >= 0; };
  return !!e && (rows || []).some(function (r) {
    return String(r[0] || '').trim().toLowerCase() === e && yes(r[2]) && yes(r[4]);
  });
}

/**
 * Domain ids named in an Editors-tab domains cell. Accepts the domain numbers
 * shown in the form (1 = first domain), ids or labels, separated by commas,
 * semicolons or "and". Anything else is ignored.
 */
function domainsInCell(cell) {
  var out = [];
  String(cell == null ? '' : cell).split(/[,;\n]|\band\b/i).forEach(function (part) {
    var t = part.trim().toLowerCase();
    if (!t) return;
    var hit = /^\d+$/.test(t) ? NW.DOMAINS[Number(t) - 1]
      : NW.DOMAINS.filter(function (d) { return d.id === t || d.label.toLowerCase() === t; })[0];
    if (hit && out.indexOf(hit.id) < 0) out.push(hit.id);
  });
  return out;
}

/**
 * The approver who owns a study: the first active approver (Editors tab order)
 * whose domains include the study's FIRST clinical domain. clinicalDomains is
 * the queue cell ("surgery, systemic-therapy"), in form order. null if nobody.
 */
function assignedApprover(rows, clinicalDomains) {
  var first = splitList_(clinicalDomains, ',')[0];
  if (!first) return null;
  var hit = (rows || []).filter(function (r) {
    return isApprover(rows, r[0]) && domainsInCell(r[3]).indexOf(first) >= 0;
  })[0];
  return hit ? { email: String(hit[0]).trim().toLowerCase(), name: String(hit[1] || '').trim() } : null;
}

/** Name of an editor from the Editors tab, '' if none. Never the email. */
function editorName(rows, email) {
  var e = String(email || '').trim().toLowerCase();
  var hit = (rows || []).filter(function (r) { return String(r[0] || '').trim().toLowerCase() === e; })[0];
  return hit ? String(hit[1] || '').trim() : '';
}

function splitList_(s, sep) {
  return String(s == null ? '' : s).split(sep).map(function (x) { return x.trim(); }).filter(Boolean);
}

/** Public file name of a study. TEST studies get a test- prefix so they never collide with real ones. */
function publishedId(studyId, env) {
  return (env === 'LIVE' ? '' : 'test-') + String(studyId).trim().toLowerCase();
}

/** Version the next publication will carry: 1 the first time, then one more each time. */
function nextVersion(row) {
  return String(row.published_at || '').trim() ? (Number(row.version) || 1) + 1 : 1;
}

/**
 * The public record (same shape as src/data/studies/*.json) built from a
 * queue row. o: { env, version, publishedAt (yyyy-MM-dd), today, withdrawn }.
 */
function recordFromRow(row, o) {
  var text = function (v) { return String(v == null ? '' : v).trim(); };
  var orNull = function (v) { return text(v) || null; };
  var rec = {
    study_id: publishedId(row.study_id, o.env),
    sample: o.env !== 'LIVE',
    title: text(row.title),
    authors: splitList_(row.authors, ';'),
    journal: text(row.journal),
    year: Number(row.year) || 0,
    volume_pages: orNull(row.citation),
    doi: orNull(row.doi),
    pmid: orNull(row.pmid),
    publication_url: orNull(row.publication_url),
    primary_tumour_sites: splitList_(row.primary_tumour_sites, ','),
    clinical_domains: splitList_(row.clinical_domains, ','),
    study_types: splitList_(row.study_types, ','),
    stripe_index: Number(row.stripe_index) || 0,
    question: text(row.question),
    findings: text(row.findings),
    so_what: text(row.so_what),
    caveats: orNull(row.caveats),
    curated_by: text(row.curated_by),
    published_at: o.publishedAt || o.today,
    version: o.version,
  };
  if (text(row.topic)) rec.topic = text(row.topic);
  if (o.version > 1) rec.updated_on = o.today;
  if (o.withdrawn) rec.withdrawn = { date: o.today, reason: text(o.withdrawn) };
  return rec;
}

/** Problems that stop a record from being published, as plain sentences. */
function checkRecord(rec) {
  var out = [];
  if (!rec.title) out.push('Title is missing.');
  if (!rec.authors.length) out.push('Authors are missing.');
  if (!rec.journal) out.push('Journal is missing.');
  if (!/^\d{4}$/.test(String(rec.year))) out.push('Year is missing or not a 4-digit year.');
  if (!rec.doi && !rec.pmid && !rec.publication_url) out.push('Add a DOI, a PMID or a link to the publication.');
  var dims = [['primary_tumour_sites', NW.SITES, 'Primary tumour site'], ['clinical_domains', NW.DOMAINS, 'Clinical domain'], ['study_types', NW.TYPES, 'Study type']];
  dims.forEach(function (d) {
    var ok = d[1].map(function (x) { return x.id; });
    if (!rec[d[0]].length) out.push(d[2] + ': at least one is needed.');
    rec[d[0]].forEach(function (v) { if (ok.indexOf(v) < 0) out.push(d[2] + ': "' + v + '" is not a known choice.'); });
  });
  if ([1, 2, 3, 4, 5].indexOf(rec.stripe_index) < 0) out.push('Stripe Index must be 1 to 5.');
  out = out.concat(checkNarrative(rec));
  if (!rec.curated_by) out.push('Curated by is empty: add the editor\'s name in the Editors tab or the curated_by column.');
  else if (rec.curated_by.indexOf('@') >= 0) out.push('Curated by must be a name, not an email address.');
  if (rec.withdrawn && !rec.withdrawn.reason) out.push('A withdrawal needs a reason.');
  return out;
}

/**
 * The approved content as one text, used for the approval fingerprint.
 * Version, dates and the sample flag are left out: only what an approver reads counts.
 */
function contentText(rec) {
  var keys = ['study_id', 'title', 'authors', 'journal', 'year', 'volume_pages', 'doi', 'pmid', 'publication_url',
    'primary_tumour_sites', 'clinical_domains', 'study_types', 'stripe_index', 'question', 'findings', 'so_what', 'caveats', 'curated_by'];
  var pairs = keys.map(function (k) { return [k, rec[k] == null ? null : rec[k]]; });
  // topic was added later: only part of the fingerprint when filled, so earlier approvals stay valid.
  if (rec.topic) pairs.push(['topic', rec.topic]);
  return JSON.stringify(pairs);
}

/** Branch name for one publication; one per study and version, so re-runs reuse it. */
function branchName(publicId, version) {
  return 'publish/' + publicId + '-v' + version;
}

function versionFromBranch(ref) {
  var m = String(ref || '').match(/-v(\d+)$/);
  return m ? Number(m[1]) : null;
}

function prNumberFromUrl(url) {
  var m = String(url || '').match(/\/pull\/(\d+)/);
  return m ? Number(m[1]) : null;
}

// ---- Email notification of new submissions

/** Valid email addresses from a comma- or semicolon-separated setting. */
function parseEmails(s) {
  return String(s || '').split(/[,;\s]+/).map(function (x) { return x.trim(); })
    .filter(function (x) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x); });
}

/** Statuses after automatic processing that need an approver's attention. */
var NOTIFY_STATUSES = ['ready_for_review', 'revision_required', 'duplicate'];

/** Subject and plain-text body of the notification for one queue row. */
function notificationFor(row, curatorName, sheetUrl) {
  var what = { ready_for_review: 'ready for review', revision_required: 'needs revision', duplicate: 'possible duplicate' }[row.status] || row.status;
  var title = String(row.title || '').trim() || String(row.raw_identifier || '').trim() || '(no title found)';
  var lines = [
    'A new study was submitted to NET Worth and is ' + what + '.',
    '',
    'Study: ' + row.study_id,
    'Title: ' + title,
  ];
  var src = [String(row.journal || '').trim(), String(row.year || '').trim()].filter(Boolean).join(', ');
  if (src) lines.push('Journal: ' + src);
  lines.push('Submitted by: ' + (curatorName ? curatorName + ' (' + row.submitted_by + ')' : row.submitted_by));
  if (String(row.notes || '').trim()) lines.push('Notes: ' + String(row.notes).trim());
  if (String(row.submitter_notes || '').trim()) lines.push('Message from the curator: ' + String(row.submitter_notes).trim());
  lines.push('', 'Review and approve it in the queue:', sheetUrl);
  return { subject: 'NET Worth: ' + row.study_id + ' ' + what + ' – ' + title.slice(0, 80), body: lines.join('\n') };
}

// ---- WhatsApp Channel announcement (new studies only)

var DEFAULT_SITE_URL = 'https://torontonets.github.io/NETworth';

/** Public address of a study page. ref=whatsapp lets GoatCounter count visits from WhatsApp. */
function studyUrl(siteUrl, studyId, ref) {
  var base = String(siteUrl || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  return base + '/studies/' + studyId + '/' + (ref ? '?ref=' + ref : '');
}

/** The whatsapp_poll cell ("Question? | option | option") as { question, options }, or null. */
function parsePoll(s) {
  var parts = splitList_(s, '|');
  if (!parts.length) return null;
  return { question: parts[0], options: parts.slice(1) };
}

/** Problems with a poll, as plain sentences (WhatsApp: 2 to 12 options). */
function checkPoll(p) {
  if (!p) return [];
  var out = [];
  if (p.options.length < 2) out.push('A poll needs a question and at least 2 options, separated by |.');
  if (p.options.length > 12) out.push('WhatsApp polls allow at most 12 options.');
  return out;
}

/** The Channel post for one published record (WhatsApp formatting: *bold*, _italic_). Format agreed with Julie, 1 Dec 2026. */
function whatsappPost(rec, siteUrl) {
  return [
    '*New on NET Worth*',
    '',
    '*' + (rec.topic || rec.title) + '*',
    '_' + rec.journal + '_, ' + rec.year,
    '',
    'To know more, check out the summary on NET Worth:',
    studyUrl(siteUrl, rec.study_id, 'whatsapp'),
  ].join('\n');
}

/** Link that opens WhatsApp with the post filled in, ready to choose where to send it. */
function whatsappShareLink(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

function escapeHtml_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * The "ready to post" email for one or more newly published studies.
 * items: [{ rec, poll }] where poll is the raw whatsapp_poll cell. Returns { subject, body, htmlBody }.
 */
function announcementFor(items, siteUrl, env) {
  var test = env && env !== 'LIVE' ? '[TEST] ' : '';
  var n = items.length;
  var subject = test + 'NET Worth: ready to post on WhatsApp – ' +
    (n === 1 ? (items[0].rec.topic || items[0].rec.title).slice(0, 80) : n + ' new studies');
  var intro = (n === 1 ? 'A new study is' : n + ' new studies are') + ' live on NET Worth' +
    ' (the page can take up to 5 minutes to appear). For each one: post the poll first, then the post.';
  var text = [intro], html = ['<p>' + escapeHtml_(intro) + '</p>'];
  items.forEach(function (it) {
    var post = whatsappPost(it.rec, siteUrl);
    var poll = parsePoll(it.poll);
    var problems = checkPoll(poll);
    text.push('', '==== ' + it.rec.study_id + ' ====', '', '1. POLL (WhatsApp: tap + or the paperclip, then Poll)');
    html.push('<hr><h3 style="font-family:Arial,sans-serif">' + escapeHtml_(it.rec.study_id) + '</h3>',
      '<p><b>1. Poll</b> (in the Channel: tap + or the paperclip, then Poll)</p>');
    if (!poll) {
      text.push('No poll: the whatsapp_poll column was empty. Write one in WhatsApp, or skip it.');
      html.push('<p><i>No poll: the whatsapp_poll column was empty. Write one in WhatsApp, or skip it.</i></p>');
    } else {
      text.push('Question: ' + poll.question);
      poll.options.forEach(function (o) { text.push('  - ' + o); });
      html.push('<p>Question: <b>' + escapeHtml_(poll.question) + '</b></p><ul>' +
        poll.options.map(function (o) { return '<li>' + escapeHtml_(o) + '</li>'; }).join('') + '</ul>');
      if (problems.length) {
        text.push('Check: ' + problems.join(' '));
        html.push('<p><i>Check: ' + escapeHtml_(problems.join(' ')) + '</i></p>');
      }
    }
    var share = whatsappShareLink(post);
    text.push('', '2. POST (copy everything between the lines)', '----------', post, '----------',
      'Or open it in WhatsApp: ' + share);
    html.push('<p><b>2. Post</b>: <a href="' + escapeHtml_(share) + '">Open in WhatsApp</a>, or copy the text below.</p>',
      '<pre style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap;border:1px solid #ccc;padding:12px">' +
      escapeHtml_(post) + '</pre>');
  });
  var tail = 'If your Channel is not offered when you open the post in WhatsApp, open the Channel and paste the copied text instead.';
  text.push('', tail);
  html.push('<p style="color:#555">' + escapeHtml_(tail) + '</p>');
  return { subject: subject, body: text.join('\n'), htmlBody: html.join('\n') };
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

/** Editors tab rows, by column name order of NW.EDITOR_HEADERS: [email, name, active, domains, approver]. */
function editorRows_() {
  var sh = ss_().getSheetByName(NW.TABS.editors);
  if (!sh || sh.getLastRow() < 2) return [];
  var map = headerMap_(sh);
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
  return values.map(function (v) {
    return NW.EDITOR_HEADERS.map(function (h) { return map[h] ? v[map[h] - 1] : ''; });
  });
}

function activeEditors_() { return editorRows_(); }

function approverEmails_() {
  var rows = editorRows_();
  return rows.filter(function (r) { return isApprover(rows, r[0]); }).map(function (r) { return String(r[0]).trim().toLowerCase(); });
}

function today_() {
  return Utilities.formatDate(new Date(), ss_().getSpreadsheetTimeZone() || 'Etc/UTC', 'yyyy-MM-dd');
}

/** A date cell as yyyy-MM-dd (Sheets turns typed dates into Date objects). */
function isoDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, ss_().getSpreadsheetTimeZone() || 'Etc/UTC', 'yyyy-MM-dd');
  return String(v || '').trim().slice(0, 10);
}

/** Who is using the menu. Blank if Google will not say. */
function currentUser_() {
  return String(Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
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
      question: sub.question, findings: sub.findings, so_what: sub.so_what, caveats: sub.caveats, topic: sub.topic,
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
  var owner = assignedApprover(editorRows_(), row.clinical_domains);
  writeFields_(row._row, { notes: decision.notes.join(' '), assigned_to: owner ? (owner.name || owner.email) : '' });
  setStatus_(row, decision.status, by, decision.notes.join(' '));
  // New submissions only (not a re-check someone ran by hand).
  if (String(by).indexOf('script') === 0 && NOTIFY_STATUSES.indexOf(decision.status) >= 0) notify_(row.study_id);
}

/**
 * Email the approver who owns the study's first clinical domain; if nobody owns
 * it, the addresses in NOTIFY_EMAILS. Never stops processing if mail fails.
 */
function notify_(studyId) {
  var row = findRow_(studyId);
  var owner = row ? assignedApprover(editorRows_(), row.clinical_domains) : null;
  var to = owner ? [owner.email] : parseEmails(PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAILS'));
  if (!to.length) return;
  try {
    var msg = notificationFor(row, editorName(editorRows_(), row.submitted_by), ss_().getUrl());
    MailApp.sendEmail({ to: to.join(','), subject: msg.subject, body: msg.body, name: 'NET Worth' });
    audit_(studyId, 'notified', 'script', '', '', 'Email sent to ' + to.length + ' address(es).');
  } catch (e) {
    audit_(studyId, 'notify_failed', 'script', '', '', String(e && e.message || e));
  }
}

/** Menu: send a test email to NOTIFY_EMAILS, so the setting can be checked. */
function sendTestNotification() {
  var ui = SpreadsheetApp.getUi();
  var to = parseEmails(PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAILS'));
  if (!to.length) return ui.alert('No addresses set. Add NOTIFY_EMAILS in Extensions → Apps Script → Project Settings → Script properties.');
  MailApp.sendEmail({ to: to.join(','), subject: 'NET Worth: test notification', name: 'NET Worth',
    body: 'This is a test. New studies waiting for review will be announced to: ' + to.join(', ') + '.\n\nQueue: ' + ss_().getUrl() });
  ui.alert('Test email sent to ' + to.join(', ') + '.');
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
    .addSeparator()
    .addItem('Approve and publish selected study', 'approveSelected')
    .addItem('Approve and publish all selected studies', 'approveSelectedBulk')
    .addItem('Withdraw selected study', 'withdrawSelected')
    .addItem('Check publication status', 'checkPublicationsNow')
    .addSeparator()
    .addItem('Send a test notification email', 'sendTestNotification')
    .addItem('Email WhatsApp post for selected studies', 'announceSelected')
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

function protectForOwner_(sh, description, alsoAllowed) {
  var existing = sh.getProtections(SpreadsheetApp.ProtectionType.SHEET);
  var p = existing.length ? existing[0] : sh.protect();
  p.setDescription(description);
  var me = Session.getEffectiveUser();
  var keep = [me.getEmail().toLowerCase()].concat(alsoAllowed || []);
  p.addEditor(me);
  p.removeEditors(p.getEditors().filter(function (u) { return keep.indexOf(u.getEmail().toLowerCase()) < 0; }));
  (alsoAllowed || []).forEach(function (email) {
    try { p.addEditor(email); } catch (e) { console.log('Could not allow ' + email + ' (share the Sheet with them first).'); }
  });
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

  if (form.getItems().length) { syncChoices_(form); ensureTopicItem_(form); return false; }

  var para = function (title, help, n, required) {
    form.addParagraphTextItem().setTitle(title).setHelpText(help).setRequired(required).setValidation(wordValidation_(n));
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
  addTopicItem_(form);
  narrativeSpecs_().forEach(function (p) { para(p.title, p.help, p.limit, p.required); });
  form.addParagraphTextItem().setTitle(Q.notes).setRequired(false)
    .setHelpText('Anything Julie or Thor should know. Not published.');
  return true;
}

function addTopicItem_(form) {
  var n = NW.TOPIC_WORDS;
  var v = FormApp.createTextValidation().requireTextMatchesPattern('^\\s*\\S+(\\s+\\S+){0,' + (n - 1) + '}\\s*$')
    .setHelpText('Please keep this to ' + n + ' words or fewer.').build();
  return form.addTextItem().setTitle(NW.Q.topic).setRequired(true).setValidation(v)
    .setHelpText('Up to ' + n + ' words. A short headline shown above the paper title, e.g. "Cabozantinib after progression in advanced NETs".');
}

/** Existing form without the Topic question: add it, placed right after the Stripe Index. */
function ensureTopicItem_(form) {
  var items = form.getItems();
  if (items.some(function (it) { return it.getTitle() === NW.Q.topic; })) return;
  var item = addTopicItem_(form);
  var stripeAt = -1;
  items.forEach(function (it, i) { if (it.getTitle() === NW.Q.stripe) stripeAt = i; });
  if (stripeAt >= 0) form.moveItem(item.getIndex(), stripeAt + 1);
}

/** The four narrative questions: title, help text, word limit. */
function narrativeSpecs_() {
  var Q = NW.Q, L = NW.WORD_LIMITS;
  return [
    { title: Q.question, help: 'Up to ' + L.question + ' words. The clinical question and the study in brief.', limit: L.question, required: true },
    { title: Q.findings, help: 'Up to ' + L.findings + ' words. The main results, with numbers.', limit: L.findings, required: true },
    { title: Q.so_what, help: 'Up to ' + L.so_what + ' words. Why it matters for practice.', limit: L.so_what, required: true },
    { title: Q.caveats, help: 'Up to ' + L.caveats + ' words. Leave blank if none.', limit: L.caveats, required: false },
  ];
}

function wordValidation_(n) {
  var re = '^\\s*\\S+(\\s+\\S+){0,' + (n - 1) + '}\\s*$';
  return FormApp.createParagraphTextValidation().requireTextMatchesPattern(re)
    .setHelpText('Please keep this to ' + n + ' words or fewer.').build();
}

/** Existing form: bring the tick-box options up to date with NW.SITES, NW.DOMAINS and NW.TYPES.
 * Changing the options of an existing question does not add response columns. */
function syncChoices_(form) {
  var lists = {};
  lists[NW.Q.sites] = NW.SITES; lists[NW.Q.domains] = NW.DOMAINS; lists[NW.Q.types] = NW.TYPES;
  form.getItems(FormApp.ItemType.CHECKBOX).forEach(function (item) {
    var list = lists[item.getTitle()];
    if (!list) return;
    var it = item.asCheckboxItem();
    it.setChoices(list.map(function (x) { return it.createChoice(x.label); }));
  });
  // Word limits and their help text.
  var specs = {};
  narrativeSpecs_().forEach(function (p) { specs[p.title] = p; });
  form.getItems(FormApp.ItemType.PARAGRAPH_TEXT).forEach(function (item) {
    var p = specs[item.getTitle()];
    if (!p) return;
    item.asParagraphTextItem().setHelpText(p.help).setValidation(wordValidation_(p.limit));
  });
}

function showFormLinks() {
  var id = PropertiesService.getScriptProperties().getProperty('FORM_ID');
  if (!id) return SpreadsheetApp.getUi().alert('Run NET Worth → Set up first.');
  var form = FormApp.openById(id);
  SpreadsheetApp.getUi().alert('Link for editors:\n' + form.getPublishedUrl() + '\n\nEdit the form:\n' + form.getEditUrl());
}

// ============================================================ 7. Approval and publication

var GITHUB_API = 'https://api.github.com';

function repo_() { return PropertiesService.getScriptProperties().getProperty('GITHUB_REPO') || 'torontonets/NETworth'; }

/** One GitHub API call. Returns parsed JSON, null for 404; throws with GitHub's message otherwise. */
function gh_(method, path, body) {
  var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('Publishing is not set up in this Sheet (no GITHUB_TOKEN in Script properties).');
  var opts = {
    method: method, muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
  };
  if (body) { opts.contentType = 'application/json'; opts.payload = JSON.stringify(body); }
  var res = UrlFetchApp.fetch(GITHUB_API + path, opts);
  var code = res.getResponseCode();
  var json = null;
  try { json = res.getContentText() ? JSON.parse(res.getContentText()) : {}; } catch (e) { json = {}; }
  if (code === 404) return null;
  if (code >= 300) {
    var why = code === 401 ? 'the GitHub token is wrong or has expired' : code === 403 ? 'the GitHub token does not have permission' : (json && json.message) || ('HTTP ' + code);
    throw new Error('GitHub refused (' + code + '): ' + why + '.');
  }
  return json;
}

/** The record for a row, with its current fingerprint. */
function buildRecord_(row, withdrawn) {
  var editors = editorRows_();
  var r = {};
  for (var k in row) r[k] = row[k];
  if (!String(r.curated_by || '').trim()) r.curated_by = editorName(editors, row.submitted_by);
  var rec = recordFromRow(r, {
    env: env_(), version: nextVersion(r), publishedAt: isoDate_(r.published_at), today: today_(), withdrawn: withdrawn,
  });
  return { rec: rec, hash: fingerprint_(rec) };
}

function fingerprint_(rec) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, contentText(rec), Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

/**
 * Send one record to GitHub as a pull request that merges itself when the
 * site's build check passes. Safe to repeat: the same study and version reuse
 * the same branch and pull request, and the file is always the study's own,
 * so a study can never appear twice.
 */
function publishRecord_(rec, approverName) {
  var repo = repo_(), owner = repo.split('/')[0];
  var branch = branchName(rec.study_id, rec.version);
  var path = 'src/data/studies/' + rec.study_id + '.json';
  var open = gh_('get', '/repos/' + repo + '/pulls?state=open&head=' + encodeURIComponent(owner + ':' + branch)) || [];
  if (open.length) return { pr: open[0], note: '' };

  var main = gh_('get', '/repos/' + repo + '/git/ref/heads/main');
  if (!gh_('get', '/repos/' + repo + '/git/ref/heads/' + branch)) {
    gh_('post', '/repos/' + repo + '/git/refs', { ref: 'refs/heads/' + branch, sha: main.object.sha });
  }
  var existing = gh_('get', '/repos/' + repo + '/contents/' + path + '?ref=' + encodeURIComponent(branch));
  var action = rec.withdrawn ? 'Withdraw' : rec.version > 1 ? 'Update' : 'Publish';
  var message = action + ' ' + rec.study_id + ' (version ' + rec.version + '): ' + rec.title;
  var file = { message: message, branch: branch,
    content: Utilities.base64Encode(JSON.stringify(rec, null, 2) + '\n', Utilities.Charset.UTF_8) };
  if (existing && existing.sha) file.sha = existing.sha;
  gh_('put', '/repos/' + repo + '/contents/' + path, file);

  var pr = gh_('post', '/repos/' + repo + '/pulls', {
    title: message, head: branch, base: 'main',
    body: action + ' of study ' + rec.study_id + ', version ' + rec.version + ', approved by ' + approverName +
      ' in the NET Worth editorial queue (' + env_() + ').' + (rec.withdrawn ? '\n\nReason: ' + rec.withdrawn.reason : '') +
      '\n\nOpened automatically by the editorial script. It merges itself once the build check passes.',
  });
  var note = '';
  try {
    var auto = gh_('post', '/graphql', {
      query: 'mutation($id: ID!) { enablePullRequestAutoMerge(input: {pullRequestId: $id, mergeMethod: SQUASH}) { clientMutationId } }',
      variables: { id: pr.node_id },
    });
    if (auto && auto.errors && auto.errors.length) note = ' Automatic merge is not on, so merge the pull request on GitHub (' + auto.errors[0].message + ').';
  } catch (e) {
    note = ' Automatic merge is not on, so merge the pull request on GitHub (' + e.message + ').';
  }
  return { pr: pr, note: note };
}

/** The Queue row the user has selected, or null after telling them why. */
function selectedRow_() {
  var ui = SpreadsheetApp.getUi();
  var sh = ss_().getActiveSheet();
  if (sh.getName() !== NW.TABS.queue) { ui.alert('Select a study row in the Queue tab first.'); return null; }
  var rowNum = sh.getActiveRange().getRow();
  var row = readQueue_().filter(function (r) { return r._row === rowNum; })[0];
  if (!row || !row.study_id) { ui.alert('Select a study row in the Queue tab first.'); return null; }
  return row;
}

function requireApprover_() {
  var me = currentUser_();
  if (isApprover(editorRows_(), me)) return me;
  SpreadsheetApp.getUi().alert(me
    ? 'Only approvers can do this. ' + me + ' is not marked approver = yes in the Editors tab.'
    : 'Google did not say which account is using the Sheet, so approval is not possible. Reload the Sheet and try again.');
  return null;
}

/** Menu: approve the selected study and publish it. Also retries a failed publication. */
function approveSelected() {
  var ui = SpreadsheetApp.getUi();
  var row = selectedRow_();
  if (!row) return;
  var me = requireApprover_();
  if (!me) return;
  if (String(row.github_pr || '').trim()) return ui.alert(row.study_id + ' is already waiting on GitHub:\n' + row.github_pr + '\n\nUse NET Worth → Check publication status.');
  if (['ready_for_review', 'approved'].indexOf(row.status) < 0) {
    return ui.alert(row.study_id + ' is ' + row.status + '. Only a study that is ready_for_review can be approved.' +
      (row.status === 'duplicate' || row.status === 'revision_required' ? ' If it is fine as it is, set its status to ready_for_review first.' : ''));
  }
  var b = buildRecord_(row);
  var problems = checkRecord(b.rec);
  if (problems.length) return ui.alert(row.study_id + ' cannot be published yet:\n\n• ' + problems.join('\n• '));
  if (row.status === 'approved' && row.approved_version_hash !== b.hash) {
    setStatus_(row, 'ready_for_review', me, 'Content changed after approval.');
    writeFields_(row._row, { notes: 'Content changed after approval: approve again to publish it.' });
    return ui.alert(row.study_id + ' changed after it was approved, so it needs a new approval. Choose Approve and publish again.');
  }
  var answer = ui.alert('Approve and publish ' + b.rec.study_id + '?',
    b.rec.title + '\n\nVersion ' + b.rec.version + (b.rec.version > 1 ? ' (an update: the same web address keeps working)' : '') +
    '.\nIt appears on the website about 5 minutes after GitHub\'s check passes.', ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;

  var name = editorName(editorRows_(), me) || 'an editor-in-chief';
  if (row.status !== 'approved') {
    writeFields_(row._row, { approved_by: me, approved_at: now_(), approved_version_hash: b.hash, curated_by: b.rec.curated_by });
    setStatus_(row, 'approved', me, 'Approved version ' + b.rec.version + '.');
  }
  try {
    var out = publishRecord_(b.rec, name);
    writeFields_(row._row, { github_pr: out.pr.html_url, notes: 'Sent to GitHub (pull request #' + out.pr.number + ').' + out.note });
    audit_(row.study_id, 'publish_requested', me, 'approved', 'approved', out.pr.html_url + out.note);
    ui.alert(b.rec.study_id + ' sent to GitHub.\n\nIts status changes to published within about 10 minutes.' + out.note);
  } catch (e) {
    writeFields_(row._row, { notes: 'Approved, but publication failed: ' + e.message + ' Choose Approve and publish again once fixed.' });
    audit_(row.study_id, 'publish_failed', me, 'approved', 'approved', e.message);
    ui.alert('Approved, but publication failed:\n\n' + e.message);
  }
}

/** All Queue rows the user has selected (several rows, or several separate selections), or null. */
function selectedRows_() {
  var ui = SpreadsheetApp.getUi();
  var sh = ss_().getActiveSheet();
  if (sh.getName() !== NW.TABS.queue) { ui.alert('Select study rows in the Queue tab first.'); return null; }
  var nums = {};
  sh.getActiveRangeList().getRanges().forEach(function (r) {
    for (var i = r.getRow(); i <= r.getLastRow(); i++) nums[i] = true;
  });
  var rows = readQueue_().filter(function (r) { return nums[r._row] && r.study_id; });
  if (!rows.length) { ui.alert('Select study rows in the Queue tab first.'); return null; }
  return rows;
}

var BULK_MAX = 20; // keeps one run well inside Apps Script's 6-minute limit

/**
 * Menu: approve and publish every selected study that is ready_for_review, after one confirmation.
 * Each study gets the same checks as a single approval; any that fail are skipped and listed.
 */
function approveSelectedBulk() {
  var ui = SpreadsheetApp.getUi();
  var rows = selectedRows_();
  if (!rows) return;
  var me = requireApprover_();
  if (!me) return;
  var ready = [], skipped = [];
  rows.forEach(function (row) {
    if (String(row.github_pr || '').trim()) return skipped.push(row.study_id + ': already waiting on GitHub');
    if (row.status !== 'ready_for_review') return skipped.push(row.study_id + ': ' + row.status);
    var b = buildRecord_(row);
    var problems = checkRecord(b.rec);
    if (problems.length) return skipped.push(row.study_id + ': ' + problems.join('; '));
    ready.push({ row: row, b: b });
  });
  if (ready.length > BULK_MAX) {
    skipped = skipped.concat(ready.slice(BULK_MAX).map(function (x) { return x.row.study_id + ': more than ' + BULK_MAX + ' at once, run again'; }));
    ready = ready.slice(0, BULK_MAX);
  }
  var skippedText = skipped.length ? '\n\nSkipped:\n• ' + skipped.join('\n• ') : '';
  if (!ready.length) return ui.alert('Nothing to approve.' + skippedText);
  var answer = ui.alert('Approve and publish ' + ready.length + ' ' + (ready.length === 1 ? 'study' : 'studies') + '?',
    ready.map(function (x) { return '• ' + x.b.rec.study_id + ' · ' + (x.b.rec.topic || x.b.rec.title); }).join('\n') + skippedText,
    ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;

  var name = editorName(editorRows_(), me) || 'an editor-in-chief';
  var sent = [], failed = [];
  ready.forEach(function (x) {
    var row = x.row, b = x.b;
    writeFields_(row._row, { approved_by: me, approved_at: now_(), approved_version_hash: b.hash, curated_by: b.rec.curated_by });
    setStatus_(row, 'approved', me, 'Approved version ' + b.rec.version + ' (bulk).');
    try {
      var out = publishRecord_(b.rec, name);
      writeFields_(row._row, { github_pr: out.pr.html_url, notes: 'Sent to GitHub (pull request #' + out.pr.number + ').' + out.note });
      audit_(row.study_id, 'publish_requested', me, 'approved', 'approved', out.pr.html_url + out.note);
      sent.push(b.rec.study_id);
    } catch (e) {
      writeFields_(row._row, { notes: 'Approved, but publication failed: ' + e.message + ' Choose Approve and publish again once fixed.' });
      audit_(row.study_id, 'publish_failed', me, 'approved', 'approved', e.message);
      failed.push(b.rec.study_id + ': ' + e.message);
    }
  });
  ui.alert('Sent to GitHub: ' + (sent.length ? sent.join(', ') : 'none') + '.' +
    (failed.length ? '\n\nFailed (approved; choose Approve and publish again once fixed):\n• ' + failed.join('\n• ') : '') +
    '\n\nStatuses change to published within about 10 minutes.');
}

/** Menu: withdraw a published study. Its page stays, with a withdrawal notice (Q18). */
function withdrawSelected() {
  var ui = SpreadsheetApp.getUi();
  var row = selectedRow_();
  if (!row) return;
  var me = requireApprover_();
  if (!me) return;
  if (row.status !== 'published') return ui.alert(row.study_id + ' is ' + row.status + '. Only a published study can be withdrawn.');
  if (String(row.github_pr || '').trim()) return ui.alert(row.study_id + ' is already waiting on GitHub:\n' + row.github_pr);
  var reply = ui.prompt('Withdraw ' + row.study_id + '?', 'Reason, shown on the study page (for example: "Retracted by the journal on 2 March 2027."):', ui.ButtonSet.OK_CANCEL);
  if (reply.getSelectedButton() !== ui.Button.OK) return;
  var reason = reply.getResponseText().trim();
  if (!reason) return ui.alert('A reason is needed. Nothing was changed.');
  var b = buildRecord_(row, reason);
  try {
    var out = publishRecord_(b.rec, editorName(editorRows_(), me) || 'an editor-in-chief');
    writeFields_(row._row, { withdrawn_reason: reason, github_pr: out.pr.html_url, notes: 'Withdrawal sent to GitHub (pull request #' + out.pr.number + ').' + out.note });
    audit_(row.study_id, 'withdraw_requested', me, 'published', 'published', reason + ' · ' + out.pr.html_url);
    ui.alert('Withdrawal sent to GitHub. The status changes to archived within about 10 minutes.' + out.note);
  } catch (e) {
    audit_(row.study_id, 'withdraw_failed', me, 'published', 'published', e.message);
    ui.alert('Withdrawal failed, nothing changed on the website:\n\n' + e.message);
  }
}

/**
 * Every 5 minutes: for each study waiting on GitHub, record the outcome.
 * Merged → published (or archived for a withdrawal). Closed without merging → back to review.
 */
function syncPublications() {
  var fresh = [];
  readQueue_().forEach(function (row) {
    var n = prNumberFromUrl(row.github_pr);
    if (!n) return;
    var pr;
    try { pr = gh_('get', '/repos/' + repo_() + '/pulls/' + n); } catch (e) { console.log(row.study_id + ': ' + e.message); return; }
    if (!pr || (pr.state === 'open')) return;
    var withdrawal = !!String(row.withdrawn_reason || '').trim();
    if (pr.merged) {
      var version = versionFromBranch(pr.head.ref) || nextVersion(row);
      var day = String(pr.merged_at || '').slice(0, 10) || today_();
      writeFields_(row._row, { version: version, github_pr: '', notes: (withdrawal ? 'Withdrawn' : 'Published') + ' on the website (version ' + version + ', ' + day + ').' });
      if (!String(row.published_at || '').trim()) writeFields_(row._row, { published_at: day });
      audit_(row.study_id, withdrawal ? 'withdrawn' : 'published', 'script', row.status, '', pr.html_url);
      try { gh_('delete', '/repos/' + repo_() + '/git/refs/heads/' + pr.head.ref); } catch (e) { /* branch already gone */ }
      var now = findRow_(row.study_id);
      // Edited while GitHub was publishing? The approved version is online; the edit needs approval.
      var changed = !withdrawal && fingerprint_(buildRecordAsPublished_(now, version)) !== now.approved_version_hash;
      if (withdrawal) setStatus_(now, 'archived', 'script', 'Withdrawn: ' + row.withdrawn_reason);
      else if (changed) {
        setStatus_(now, 'ready_for_review', 'script', 'Published the approved version; later edits need approval.');
        writeFields_(now._row, { notes: 'Version ' + version + ' is online. The row was edited after approval: approve again to publish the edits.' });
      } else setStatus_(now, 'published', 'script', 'Version ' + version + ' is online.');
      // A new study (not an update or withdrawal): announce it on WhatsApp.
      if (!withdrawal && version === 1) fresh.push(now);
    } else {
      writeFields_(row._row, { github_pr: '', withdrawn_reason: '', notes: 'The pull request was closed on GitHub without publishing. ' +
        (withdrawal ? 'The study is still online.' : 'Approve and publish again when ready.') });
      audit_(row.study_id, 'publish_cancelled', 'script', row.status, '', pr.html_url);
      if (!withdrawal) setStatus_(findRow_(row.study_id), 'ready_for_review', 'script', 'Publication cancelled on GitHub.');
    }
  });
  if (fresh.length) announce_(fresh);
}

function announceEmails_() {
  var props = PropertiesService.getScriptProperties();
  return parseEmails(props.getProperty('ANNOUNCE_EMAILS') || props.getProperty('NOTIFY_EMAILS'));
}

/** Email the ready-to-post WhatsApp messages for these queue rows. Never stops publishing if mail fails. */
function announce_(rows) {
  var to = announceEmails_();
  if (!to.length) return false;
  try {
    var siteUrl = PropertiesService.getScriptProperties().getProperty('SITE_URL') || DEFAULT_SITE_URL;
    var items = rows.map(function (r) {
      return { rec: buildRecordAsPublished_(r, Number(r.version) || 1), poll: r.whatsapp_poll };
    });
    var msg = announcementFor(items, siteUrl, env_());
    MailApp.sendEmail({ to: to.join(','), subject: msg.subject, body: msg.body, htmlBody: msg.htmlBody, name: 'NET Worth' });
    rows.forEach(function (r) { audit_(r.study_id, 'announce_email', 'script', '', '', 'WhatsApp post emailed to ' + to.length + ' address(es).'); });
    return true;
  } catch (e) {
    rows.forEach(function (r) { audit_(r.study_id, 'announce_failed', 'script', '', '', String(e && e.message || e)); });
    return false;
  }
}

/** Menu: email the WhatsApp post again for the selected published studies (e.g. to test, or for studies published earlier). */
function announceSelected() {
  var ui = SpreadsheetApp.getUi();
  var rows = selectedRows_();
  if (!rows) return;
  var ok = rows.filter(function (r) { return r.status === 'published'; });
  if (!ok.length) return ui.alert('Select one or more published studies in the Queue tab.');
  if (!announceEmails_().length) return ui.alert('No addresses set. Add ANNOUNCE_EMAILS (or NOTIFY_EMAILS) in Extensions → Apps Script → Project Settings → Script properties.');
  ui.alert(announce_(ok)
    ? 'WhatsApp post emailed for ' + ok.map(function (r) { return r.study_id; }).join(', ') + ' to ' + announceEmails_().join(', ') + '.'
    : 'The email could not be sent. See the Audit log.');
}

/** Fingerprint input for a row as it stands, ignoring version (the fingerprint ignores it anyway). */
function buildRecordAsPublished_(row, version) {
  var r = {};
  for (var k in row) r[k] = row[k];
  return recordFromRow(r, { env: env_(), version: version, publishedAt: isoDate_(r.published_at), today: today_() });
}

/** Menu: check GitHub now instead of waiting for the 5-minute check. */
function checkPublicationsNow() {
  syncPublications();
  var waiting = readQueue_().filter(function (r) { return prNumberFromUrl(r.github_pr); });
  SpreadsheetApp.getUi().alert(waiting.length
    ? 'Still waiting on GitHub: ' + waiting.map(function (r) { return r.study_id; }).join(', ') + '.\nGitHub usually takes 1–3 minutes to check a study.'
    : 'Nothing is waiting on GitHub.');
}

/**
 * Edit trigger (installed by setup). Q17: any change to an approved or published
 * study's content needs a new approval. Status cannot be typed as approved,
 * published or archived: only the menu does that.
 */
function handleEdit(e) {
  var range = e && e.range;
  if (!range || range.getSheet().getName() !== NW.TABS.queue || range.getRow() < 2) return;
  var sh = range.getSheet(), map = headerMap_(sh), by = (e.user && e.user.getEmail && e.user.getEmail()) || 'someone with edit access';
  var cols = [];
  for (var h in map) if (map[h] >= range.getColumn() && map[h] < range.getColumn() + range.getNumColumns()) cols.push(h);

  if (cols.length === 1 && cols[0] === 'status' && range.getNumRows() === 1 && e.value !== e.oldValue &&
      ['approved', 'published', 'archived'].indexOf(e.value) >= 0) {
    range.setValue(e.oldValue || 'ready_for_review');
    ss_().toast('Use the NET Worth menu to approve, publish or withdraw a study.', 'Status not changed', 8);
    audit_(sh.getRange(range.getRow(), map.study_id).getValue(), 'blocked', by, e.oldValue || '', e.value, 'Status typed by hand; reverted.');
    return;
  }
  if (!cols.some(function (c) { return NW.CONTENT_COLUMNS.indexOf(c) >= 0; })) return;
  for (var r = range.getRow(); r < range.getRow() + range.getNumRows(); r++) {
    var row = readQueue_().filter(function (x) { return x._row === r; })[0];
    if (!row || ['approved', 'published'].indexOf(row.status) < 0) continue;
    if (String(row.github_pr || '').trim()) continue; // syncPublications handles edits made while GitHub is publishing
    setStatus_(row, 'ready_for_review', by, 'Edited after approval (' + cols.join(', ') + ').');
    writeFields_(row._row, { notes: 'Edited after approval: approve again to publish the change.' +
      (row.published_at ? ' The website keeps showing the approved version until then.' : '') });
  }
}
