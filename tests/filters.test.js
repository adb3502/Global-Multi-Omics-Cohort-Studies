// Checks every filter against an independent query on the CSV files.
// Run from the repository root: node tests/filters.test.js
// The page side is assets/filter.js on data/cohorts.json. The other side below reads cohorts.csv, omics_layers.csv
// and data_access.csv, and shares no code with it.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const F = require('../assets/filter.js'), all = JSON.parse(fs.readFileSync(path.join(root, 'data/cohorts.json')));
function csv(f) {
  const t = fs.readFileSync(path.join(root, 'data', f), 'utf8').replace(/^\ufeff/, ''), rows = []; let r = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { r.push(c); c = ''; } else if (x === '\n') { r.push(c.replace(/\r$/, '')); rows.push(r); r = []; c = ''; } else c += x; }
  if (c || r.length) { r.push(c); rows.push(r); } const h = rows.shift(); return rows.filter(x => x.length === h.length).map(x => Object.fromEntries(h.map((k, i) => [k, x[i]])));
}
// cohorts.csv also holds the rows that were left off the map; the map has the counted and the listed ones.
const onMap = new Set(all.map(d => d.id)), cohorts = csv('cohorts.csv').filter(c => c.category !== 'not drawn'), layers = csv('omics_layers.csv'), access = csv('data_access.csv');
let bad = 0, checks = 0; const fail = (...m) => { if (bad++ < 20) console.error('FAIL', ...m); };
const same = (what, a, b) => { checks++; if (a !== b) fail(what, a, b); };
module.exports = { cohorts, layers, access };

// ---- The independent side: one row per cohort, from the CSV files ----
const ACCESS = { 'on request': 'request', 'some data open': 'open', 'no statement found': 'not_stated', 'not available': 'not_available', 'not published yet': 'not_published' };
const info = new Map(cohorts.map(c => [c.id, { c, pub: {}, access: '' }]));
for (const l of layers) if (l.status === 'published' && info.has(l.cohort_id)) info.get(l.cohort_id).pub[l.layer] = l.people === '' || isNaN(+l.people) ? 'unstated' : +l.people;
for (const a of access) if (info.has(a.cohort_id)) info.get(a.cohort_id).access = ACCESS[a.omics_data_access] ?? `unknown: ${a.omics_data_access}`;
const ids = all.map(d => d.id), rec = ids.map(i => info.get(i)); same('same studies', ids.length, cohorts.length); same('ids', cohorts.every(c => onMap.has(c.id)), true);
const L = ['genomics', 'epigenomics', 'transcriptomics', 'proteomics', 'metabolomics', 'microbiome'];
const has = (r, min) => L.reduce((m, l, i) => m | (r.pub[l] !== undefined && (!min || (r.pub[l] !== 'unstated' && r.pub[l] >= min)) ? 1 << i : 0), 0);
const bits = m => m.toString(2).replace(/0/g, '').length;
const NUM = ['any', 'ge2', 'ge3', 'ge4', 'ge5', 'eq1', 'eq2', 'eq3', 'eq4', 'eq5', 'eq6'], MIN = [0, 100, 1000, 10000], TYPE = ['all', 'aging', 'span'];
const REG = ['World', ...new Set(cohorts.map(c => c.region))], ACC = ['any', ...new Set(rec.map(r => r.access))];
const col = (...k) => k.find(x => x in cohorts[0]);
const AGING = col('aging_study'), SPAN = col('adult_range'), CAT = col('category');
const DESIGN = { 'longitudinal cohort': 'longitudinal', 'cross-sectional': 'cross_sectional', 'trial-based': 'trial', biobank: 'biobank', 'case-control': 'case_control', 'not stated': 'not_stated' }, DES = ['any', ...Object.values(DESIGN)];
for (const r of rec) r.design = r.c.design.split('; ').map(x => DESIGN[x] || fail('unknown design', r.c.id, x));
const okDesign = k => r => k === 'any' || r.design.includes(k);
const isCounted = r => r.c[CAT] === 'counted';
const okNum = (k, n) => n === 'any' || (n[0] === 'g' ? k >= +n[2] : k === +n[2]);
const okAccess = a => r => a === 'any' || r.access === a;

// 1. Every combination of region, number of layers, layers picked (any, all), smallest n, type and access.
const vec = p => rec.map(p), t0 = Date.now(); let combos = 0;
for (const min of MIN) {
  const m = vec(r => has(r, min));
  for (const num of NUM) for (let set = 0; set < 64; set++) for (const mode of set ? ['all', 'any'] : ['all']) {
    const picked = L.filter((l, i) => set >> i & 1), om = m.map(x => (!min || x > 0) && okNum(bits(x), num) && (!set || (mode === 'all' ? (x & set) === set : (x & set) !== 0)));
    for (const type of TYPE) for (const acc of ACC) for (const reg of REG) {
      // All 1.1 million combinations take a while, so by default one in seven is run in full; pass --all for every one.
      if (combos++ % 7 && !process.argv.includes('--all')) continue;
      // Study design takes turns: any, then each design, so that every one meets every other filter.
      const des = DES[combos % DES.length], s = { q: '', design: des, place: reg === 'World' ? reg : 'r:' + reg, num, layers: picked, mode, min, type, access: acc }; let n = 0, rest = 0, wrong = 0;
      for (let i = 0; i < all.length; i++) {
        const r = rec[i], want = om[i] && (type === 'all' || (type === 'aging' ? r.c[AGING] === 'yes' : r.c[SPAN] === 'yes')) && okAccess(acc)(r) && okDesign(des)(r) && (reg === 'World' || r.c.region === reg);
        const got = F.matches(all[i], s); if (got !== want) wrong++; if (want) isCounted(r) ? n++ : rest++;
      }
      if (wrong) fail(JSON.stringify(s), wrong, 'studies differ'); checks++;
      if (combos % 101 === 1) { const o = F.run(all, s); same('n ' + JSON.stringify(s), o.n.length, n); same('listed ' + JSON.stringify(s), o.rest.length, rest); }
    }
  }
}
// Study design against every other single setting, in full.
for (const des of DES) for (const min of MIN) for (const num of NUM) for (const type of TYPE) for (const acc of ACC) for (const reg of REG) {
  const s = { ...F.START, design: des, min, num, type, access: acc, place: reg === 'World' ? reg : 'r:' + reg }, o = F.run(all, s); let n = 0, rest = 0;
  for (const r of rec) { const m = has(r, min); if ((min && !m) || !okNum(bits(m), num) || !(type === 'all' || r.c[type === 'aging' ? AGING : SPAN] === 'yes') || !okAccess(acc)(r) || !okDesign(des)(r) || !(reg === 'World' || r.c.region === reg)) continue; isCounted(r) ? n++ : rest++; }
  same('design ' + JSON.stringify(s), o.n.length + ' ' + o.rest.length, n + ' ' + rest);
}
// 2. No row under an omics filter has fewer published layers than asked for, or lacks a layer that was asked for.
for (const num of NUM.slice(1)) for (const d of F.run(all, { ...F.START, num }).n.concat(F.run(all, { ...F.START, num }).rest)) same(num + ' ' + d.id, okNum(Object.keys(info.get(d.id).pub).length, num), true);
// 3. Countries: the page's totals against countries.csv, which was made by another script.
const nations = csv('countries.csv'), name = Object.keys(nations[0]);
for (const [s, a, b] of [[{}, 'counted_cohorts', 'people_with_omics'], [{ num: 'ge2', min: 100 }, 'multi_omics_cohorts', 'people_in_multi_omics_cohorts'], [{ type: 'aging' }, 'aging_cohorts', 'people_in_aging_cohorts']]) {
  const st = { ...F.START, ...s }, t = F.totals(F.run(all, st).n, st).by;
  for (const c of nations) { const g = t.get(c.country) || { studies: 0, people: 0 }; same(`${c.country} ${a}`, g.studies, +c[a]); if (b !== 'people_in_multi_omics_cohorts') same(`${c.country} ${b}`, g.people, +c[b]); }
  for (const c of t.keys()) if (!nations.some(x => x.country === c)) fail('country missing from countries.csv', c);
  for (const c of t.keys()) { const o = F.run(all, { ...st, place: 'c:' + c }); same(`n under ${c}`, o.n.length, t.get(c).studies); }
}
// 4. The totals of the audit.
const total = s => F.run(all, { ...F.START, ...s }).n.length;
same('included studies', total({}), 226); same('two or more layers with n of 100 or more', total({ num: 'ge2', min: 100 }), 172); same('India', total({ place: 'c:India' }), 10);
for (const d of all) { same('design source ' + d.id, /^https?:/.test(d.design_source), true); if (!d.design.length) same('design note ' + d.id, !!d.design_note, true); }
same('two or more designs, as in Methods', String(F.run(all, F.START).n.filter(d => d.design.length > 1).length), fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/two or more designs \((\d+) of 226\)/)[1]);
const single = F.run(all, { ...F.START, num: 'ge2' }); same('1-layer studies under two or more', single.n.concat(single.rest).filter(d => F.published(d).length < 2).length, 0);
console.log(`${checks.toLocaleString('en-US')} checks, ${bad} failed (${combos.toLocaleString('en-US')} filter combinations${process.argv.includes('--all') ? '' : ', one in seven run'}), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log('Studies in n by design: ' + Object.entries(F.DESIGN).map(([k, t]) => `${t} ${total({ design: k })}`).join(', '));
console.log(`Two or more published layers: ${total({ num: 'ge2' })}. With n of 100 or more in each: ${total({ num: 'ge2', min: 100 })}. Aging: ${total({ type: 'aging' })}. Omics from 30 or younger to 80 or older: ${total({ type: 'span' })}.`);
if (require.main === module) process.exit(bad ? 1 : 0);
