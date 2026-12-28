// Drives both pages and checks that every n equals the rows it gives.
// Needs jsdom (npm install jsdom). Run from the repository root: node tests/page.test.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..') + '/', { JSDOM } = require('jsdom');
const wait = ms => new Promise(r => setTimeout(r, ms)), read = f => fs.readFileSync(root + f, 'utf8');
let checks = 0, bad = 0; const ok = (what, a, b) => { checks++; if (a !== b && bad++ < 30) console.error('FAIL', what, a, b); };
async function load(page) {
  const w = new JSDOM(read(page).replace(/<script src[^>]*><\/script>/g, ''), { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.org/' + page }).window;
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 40 }) : k === 'createPattern' ? () => ({ setTransform() {} }) : () => {}, set: (t, k, v) => (t[k] = v, true) });
  Object.assign(w, { matchMedia: () => ({ matches: false }), DOMMatrix: class { scale() { return this; } }, Path2D: class { moveTo() {} lineTo() {} closePath() {} }, ResizeObserver: class { observe() {} }, fetch: f => Promise.resolve({ ok: true, json: () => JSON.parse(read(f)) }) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx; for (const [k, v] of [['clientWidth', 360], ['clientHeight', 260]]) Object.defineProperty(w.HTMLElement.prototype, k, { get: () => v }); w.SVGElement.prototype.getBoundingClientRect = () => ({ width: 360, height: 300 }); Object.defineProperty(w.SVGElement.prototype, 'clientWidth', { get: () => 340 });
  for (const f of ['d3-7.min', 'topojson-client-3.min', 'filter', 'site', 'charts']) w.eval(read(`assets/${f}.js`)); for (let i = 0; i < 60 && !w.document.querySelector('#rows tr[data-id]'); i++) await wait(100); return w;
}
// The two counts of a label: 'n=22 + 8 unpublished' or, in a button, 'n=22' and a second element '+8'.
const n = t => { const m = t.match(/n=(\d+)(?: ?\+ ?(\d+))?/); return m ? m[1] + ' ' + (m[2] || 0) : t; };
(async () => {
  const [only, state] = process.argv.slice(2); // for example: node tests/page.test.js index.html on
  for (const page of only ? [only] : ['index.html', 'india.html']) for (const on of state ? [state === 'on'] : [true, false]) {
    const w = await load(page), $ = i => w.document.getElementById(i), all = q => [...w.document.querySelectorAll(q)], data = new Map(JSON.parse(read('data/cohorts.json')).map(d => [d.id, d]));
    const rows = () => { if (!$('more').hidden) $('more').click(); return all('#rows tr[data-id]').map(r => r.dataset.id); }, rest = () => all('#rest tr[data-id]').map(r => r.dataset.id), open = () => all('#openrows tr[data-id]').map(r => r.dataset.id), two = () => rows().length + ' ' + open().length, head = () => { const t = $('count').textContent; return t.match(/n = (\d+)/)[1] + ' ' + (t.match(/(\d+) with unpublished/)?.[1] || 0); };
    const layers = id => data.has(id) ? ['genomics', 'epigenomics', 'transcriptomics', 'proteomics', 'metabolomics', 'microbiome'].filter(l => data.get(id)[l + '_people'] !== '') : [];
    const seen = id => [...layers(id), ...(on ? later(id) : [])], later = id => data.get(id)?.layers_unpublished.split(', ').filter(Boolean) || [], change = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event('change')); }, clear = () => { $('clear2').click(); if (!on) $('unpub').click(); }; ok('on at the start', $('unpub').getAttribute('aria-checked'), 'true'); if (!on) $('unpub').click();
    ok(page + ' start', rows().length, page === 'index.html' ? 226 : 10); const table = () => new Map(all('#rows tr[data-id]').map(r => [r.dataset.id, r.querySelectorAll('i.y').length]));
    async function every(name) { // each option of each control, on top of whatever is set
      for (const id of ['place', 'design', 'num', 'min', 'type', 'access']) { const was = $(id).value; for (const v of [...$(id).options].map(o => o.value)) { const say = n([...$(id).options].find(o => o.value === v).textContent); change(id, v); ok(`${page} ${name} ${id}=${v}`, two(), say); ok(`${page} ${name} ${id}=${v} heading`, head(), say); if (id === 'num' && v !== 'any') for (const [r, k] of table()) ok(`${page} ${name} ${v} ${r} layers shown`, v[0] === 'g' ? k >= +v[2] : k === +v[2], true); if (id === 'num' && v !== 'any') for (const r of all('#openrows tr[data-id]')) { const y = r.querySelectorAll('i.y').length, k = y + r.querySelectorAll('i.p').length, fit = x => v[0] === 'g' ? x >= +v[2] : x === +v[2]; ok(`${page} ${name} ${v} ${r.dataset.id} filled and hollow`, fit(k) && k > y && (name !== 'alone' || !fit(y)), true); } } change(id, was); }
      for (const b of all('[data-layer]')) { const say = n(b.textContent), on = b.getAttribute('aria-pressed') === 'true'; if (!on) { b.click(); ok(`${page} ${name} layer ${b.dataset.layer}`, two(), say); b.click(); } else ok(`${page} ${name} layer ${b.dataset.layer} on`, two(), say); }
      const mode = all('[data-mode]').find(b => b.getAttribute('aria-pressed') === 'true'); for (const b of all('[data-mode]')) { if (!/n=/.test(b.textContent)) continue; const say = n(b.textContent); b.click(); ok(`${page} ${name} ${b.dataset.mode}`, two(), say); } mode.click();
    }
    await every('alone'); clear();
    const layer = k => all('[data-layer]')[k].click(), mode = m => all('[data-mode]').find(b => b.dataset.mode === m).click();
    layer(0); layer(3); await every('genomics and proteomics'); for (const r of [...rows(), ...rest()]) ok('has both ' + r, seen(r).includes('genomics') && seen(r).includes('proteomics'), true);
    mode('any'); await every('genomics or proteomics'); clear(); change('num', 'ge2'); await every('two or more'); for (const r of [...rows(), ...rest()]) ok('two or more ' + r, seen(r).length >= 2, true);
    change('access', 'open'); await every('two or more, open'); clear(); change('design', 'cross_sectional'); await every('cross-sectional'); for (const r of [...rows(), ...rest()]) if (data.has(r)) ok('cross-sectional ' + r, data.get(r).design.includes('cross_sectional'), true); clear(); change('min', '100'); change('num', 'ge2'); if (page === 'index.html') ok('two or more, n of 100', rows().length, 172); await every('two or more, n of 100'); clear();
    if (page === 'index.html') { change('place', 'r:Europe'); layer(4); await every('Europe, metabolomics'); clear(); change('place', 'c:India'); ok('India rows', rows().length, 10); await every('India'); clear(); }
    $('q').value = page === 'index.html' ? 'biobank' : 'aging'; $('q').onkeydown({ key: 'Enter' }); await every('search'); clear();
    // The figures: a bar or a cell gives the rows it says, and the country table adds up.
    all('[data-tab]').find(b => b.dataset.tab === 'charts').click(); const say = b => n(b.getAttribute('aria-label'));
    for (let i = 0; i < 6; i++) { const b = all('#f1 button')[i], s = say(b); b.click(); ok(`${page} bar ${i + 1}`, two(), s); all('#f1 button')[i].click(); }
    for (let i = 0; i < 6; i++) { const b = all('#f5 button')[i], s = say(b); b.click(); ok(`${page} design bar ${i + 1}`, two(), s); all('#f5 button')[i].click(); }
    for (let i = 0; i < 21; i++) { const b = all('#f2 td button')[i], s = say(b); b.click(); ok(`${page} cell ${i}`, two(), s); clear(); }
    const c = all('#f4 tbody tr').map(r => [r.cells[0].textContent, n('n=' + r.cells[1].textContent)]); for (const [name, k] of c) { change('place', (page === 'index.html' ? 'c:' : 's:') + name); ok(`${page} table ${name}`, two(), k); } clear();
    for (const r of table()) if (data.has(r[0])) ok('marks ' + r[0], r[1], layers(r[0]).length);
    if (page === 'index.html') { $('q').value = 'BHARAT'; $('q').onkeydown({ key: 'Enter' }); ok('BHARAT is listed', open().length + ' ' + rest().length, on ? '1 0' : '0 1'); clear(); change('num', 'eq5'); ok('BHARAT at 5', open().includes('p90'), on); clear(); }
    for (const id of open()) ok('has unpublished layers ' + id, later(id).length > 0, true);
  }
  console.log(`${checks.toLocaleString('en-US')} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
