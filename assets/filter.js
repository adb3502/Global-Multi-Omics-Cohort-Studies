// The one place where a study is matched to the filters. The table, the map, the charts and every n use it.
// Also loaded by tests/filters.test.js in Node.
(root => {
const LAYERS = [['genomics', 'G', 'Genomics'], ['epigenomics', 'E', 'Epigenomics'], ['transcriptomics', 'T', 'Transcriptomics'], ['proteomics', 'P', 'Proteomics'], ['metabolomics', 'M', 'Metabolomics'], ['microbiome', 'B', 'Microbiome']];
const KEYS = LAYERS.map(l => l[0]);
// Two studies recruit in two countries, and their published omics come from one of them. They count there and are only listed under the other.
const OMICS_FROM = { aspree: 'Australia', carrs: 'Pakistan' };
const NICK = { uk: 'united kingdom', britain: 'united kingdom', us: 'usa', 'united states': 'usa', america: 'usa', uae: 'united arab emirates', gambia: 'the gambia' };
const START = { q: '', place: 'World', num: 'any', layers: [], mode: 'all', min: 0, type: 'all', design: 'any', access: 'any' };
const DESIGN = { longitudinal: 'Longitudinal cohort', cross_sectional: 'Cross-sectional', trial: 'Trial-based', biobank: 'Biobank', case_control: 'Case-control', not_stated: 'Not stated' };

const counted = d => d.category === 'counted';
const parts = d => d.country.split(' and ');
const manyCountries = d => /^Multi/.test(d.country); // EPIC: ten countries, no split published
const country = d => OMICS_FROM[d.id] || (manyCountries(d) ? null : d.country);
// People in a published layer: a number, or null when the source gives none. Undefined when nothing is published.
const people = (d, l) => { const v = d[l + '_people']; return v === '' || v === undefined ? undefined : typeof v === 'number' ? v : null; };
// Only published layers. Planned layers and samples from patients are never in here.
const published = (d, min = 0) => KEYS.filter(l => { const n = people(d, l); return n !== undefined && (!min || (n !== null && n >= min)); });

const words = q => { q = q.trim().toLowerCase(); return NICK[q] || q; };
function matches(d, s, nations) {
  const have = published(d, s.min), k = have.length;
  if (s.min && !k) return false;
  if (s.num !== 'any') { const n = +s.num.slice(2); if (s.num.startsWith('ge') ? k < n : k !== n) return false; }
  if (s.layers.length && !(s.mode === 'any' ? s.layers.some(l => have.includes(l)) : s.layers.every(l => have.includes(l)))) return false;
  if (s.type === 'aging' && d.aging_study !== 'yes') return false;
  if (s.type === 'span' && d.adult_range !== 'yes') return false; // published only; "planned" does not match
  if (s.design !== 'any' && !(d.design.length ? d.design.includes(s.design) : s.design === 'not_stated')) return false; // a study with two designs matches both
  if (s.access !== 'any' && d.access !== s.access) return false;
  if (s.place.startsWith('r:') && d.region !== s.place.slice(2)) return false;
  if (s.place.startsWith('c:') && !parts(d).includes(s.place.slice(2))) return false;
  if (s.place.startsWith('s:') && d.state !== s.place.slice(2)) return false;
  const q = words(s.q);
  if (q) { if (nations && nations.has(q)) { if (!parts(d).some(p => p.toLowerCase() === q)) return false; } else if (![d.name, d.acronym, d.country, d.place].join(' ').toLowerCase().includes(q)) return false; }
  return true;
}
// Whether a matching study is part of n. Under a country, a study counted in another country is listed but not in n.
function inN(d, s, nations, india) {
  if (!counted(d)) return false;
  const q = words(s.q), c = india ? 'India' : s.place.startsWith('c:') ? s.place.slice(2) : nations && nations.has(q) ? q : '';
  return !c || manyCountries(d) || (country(d) || '').toLowerCase() === c.toLowerCase();
}
function run(all, s, nations, india) { const n = [], rest = []; for (const d of all) if (matches(d, s, nations)) (inN(d, s, nations, india) ? n : rest).push(d); return { n, rest }; }
// People measured in one study: its largest published layer, or the largest of the layers picked in the filter.
function measured(d, s) { let m = null; for (const l of s.layers.length ? s.layers : KEYS) { const n = people(d, l); if (n != null && (!s.min || n >= s.min) && n > (m ?? -1)) m = n; } return m; }
// Totals by place, from the studies in n.
function totals(rows, s, where = country) {
  const t = new Map(); let nowhere = 0;
  for (const d of rows) { const c = where(d); if (!c) { nowhere++; continue; } const a = t.get(c) || { studies: 0, people: 0, stated: 0, layers: new Set(), rows: [] }; const m = measured(d, s); a.studies++; if (m !== null) { a.people += m; a.stated++; } published(d, s.min).forEach(l => a.layers.add(l)); a.rows.push(d); t.set(c, a); }
  return { by: t, nowhere };
}
const api = { LAYERS, KEYS, START, DESIGN, OMICS_FROM, counted, parts, country, people, published, words, matches, inN, run, measured, totals };
if (typeof module === 'object') module.exports = api; else root.StudyFilter = api;
})(this);
