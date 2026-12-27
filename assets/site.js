// Both pages (index.html and india.html): table and map of the filtered studies. Matching is in filter.js.
{
const F = StudyFilter, { LAYERS, KEYS, counted, published } = F, INDIA = document.body.dataset.page === 'india';
const $ = id => document.getElementById(id), each = (q, f) => document.querySelectorAll(q).forEach(f);
const fmt = n => Math.round(n).toLocaleString('en-US'), short = n => n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(n < 1e4 ? 1 : 0)}k` : fmt(n);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null && k !== '')); return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)'), touch = matchMedia('(pointer:coarse)');
const REPORT = 'https://github.com/adb3502/Global-Multi-Omics-Cohort-Studies/issues/new?template=correction.yml&title=';
const REGIONS = ['North America', 'Latin America', 'Europe', 'Africa', 'Middle East', 'South Asia', 'East Asia', 'Southeast Asia', 'Oceania'];
const ACCESS = { open: 'Open', request: 'On request', not_published: 'Not published', not_available: 'Not available', not_stated: 'Not stated' };
const NUM = { any: 'Any', ge2: '2 or more', ge3: '3 or more', ge4: '4 or more', ge5: '5 or more', eq1: 'Exactly 1', eq2: 'Exactly 2', eq3: 'Exactly 3', eq4: 'Exactly 4', eq5: 'Exactly 5', eq6: 'All 6' };
const MIN = { 0: 'None', 100: '100', 1000: '1,000', 10000: '10,000' }, TYPE = { all: 'All', aging: 'Aging studies', span: 'Omics at ages \u226430 to \u226580' };
const CHECK = { 'official page, not double-checked': 'official page, single reading', 'sum or second source, not double-checked': 'sum or secondary source, single reading', 'cited source, not double-checked': 'cited source, single reading' };
const wide = d => d.category === 'wide'; // an aging study with no published omics, on the India page only
const label = d => (d.acronym || d.name).replace(/ \(also[^)]*\)/, ''), web = u => /^https?:\/\//.test(u), cap = t => t && t[0].toUpperCase() + t.slice(1);
const S = { ...F.START }; let all = [], nations = null, got = { n: [], open: [], rest: [] }, tot = { by: new Map(), nowhere: 0 }, pop = new Map(), mode = 'dots', sort = { key: 'people', dir: -1 }, more = false, picked = null, ready = false;
const sum = r => `n=${r.n.length}${r.open.length ? ` + ${r.open.length} unpublished` : ''}`, brief = r => [`n=${r.n.length}`, r.open.length ? el('b', { className: 'plus', textContent: `+${r.open.length}`, title: 'with unpublished layers' }) : ''];
const home = INDIA ? d => d.state : F.country, run = s => F.run(all, s, nations, INDIA);

// ---------- Filters ----------
function options(id, list) { // list: [value, text, group]
  const s = $(id), v = String(S[id]); s.replaceChildren(); let g = s, name = '';
  for (const [k, t, group] of list) { if (group && group !== name) { g = el('optgroup', { label: name = group }); s.append(g); } const r = run({ ...S, [id]: id === 'min' ? +k : k }); g.append(new Option(`${t} (${sum(r)}${!r.n.length && !r.open.length && r.rest.length ? `; ${r.rest.length} not included` : ''})`, k, false, k === v)); }
}
const places = () => [...new Set(all.flatMap(d => INDIA ? d.state || [] : F.country(d) ? F.parts(d) : []))].sort();
function controls() {
  const list = places(), here = S.place.slice(2); if (S.place[1] === ':' && S.place[0] !== 'r' && !list.includes(here)) list.push(here);
  options('place', [['World', INDIA ? 'All' : 'World'], ...(INDIA ? list.map(s => ['s:' + s, s]) : [...REGIONS.map(r => ['r:' + r, r, 'Region']), ...list.map(c => ['c:' + c, c, 'Country'])])]);
  options('num', Object.entries(NUM).map(([k, t]) => [k, t, k === 'any' ? '' : k[0] === 'g' ? 'At least' : 'Exactly']));
  options('design', [['any', 'Any'], ...Object.entries(F.DESIGN)]); options('min', Object.entries(MIN)); options('type', Object.entries(TYPE)); options('access', [['any', 'Any'], ...Object.entries(ACCESS)]);
  each('[data-layer]', b => { const l = b.dataset.layer, on = S.layers.includes(l); b.setAttribute('aria-pressed', on); b.lastChild.replaceChildren(...brief(run(on ? S : { ...S, layers: [...S.layers, l] }))); });
  each('[data-mode]', b => { const m = b.dataset.mode; b.setAttribute('aria-pressed', S.mode === m); b.replaceChildren(m === 'all' ? 'All selected ' : 'Any selected ', S.layers.length ? el('i', {}, ...brief(run({ ...S, mode: m }))) : ''); });
  $('unpub').setAttribute('aria-checked', S.unpub);
  const set = active().length; $('filt').textContent = set ? `Filters (${set})` : 'Filters'; $('filt').classList.toggle('on', set > 0); $('done').textContent = `Show ${got.n.length}${got.open.length ? ` + ${got.open.length}` : ''}`;
}
const layerNames = () => S.layers.map(l => LAYERS[KEYS.indexOf(l)][2]);
const active = () => [S.place === 'World' ? '' : S.place.slice(2), S.num === 'any' ? '' : S.num.startsWith('ge') ? `\u2265${S.num[2]} layers` : `${S.num[2]} layer${S.num[2] === '1' ? '' : 's'}`,
  S.layers.length ? (S.layers.length > 1 ? (S.mode === 'any' ? 'any of ' : 'all of ') : '') + layerNames().join(', ') : '', S.min ? `n\u2265${fmt(S.min)} per layer` : '', S.design === 'any' ? '' : F.DESIGN[S.design].toLowerCase(), S.type === 'all' ? '' : TYPE[S.type], S.access === 'any' ? '' : `access: ${ACCESS[S.access].toLowerCase()}`, S.unpub ? '' : 'published layers'].filter(Boolean);
let lastPlace = 'World', lastQ = '';
function filter(move = true) {
  got = run(S); tot = F.totals(got.n, S, home); more = false;
  const kind = new Map([[got.n, 'yes'], [got.open, 'open'], [got.rest, 'rest']].flatMap(([l, k]) => l.map(d => [d, k]))); nodes.forEach(n => n.kind = kind.get(n.d) || n.kind);
  if (picked && !kind.has(picked)) close();
  controls(); table(); shade(); info();
  const c = $('count'), a = active(); c.replaceChildren(el('b', { textContent: `n = ${got.n.length}` }), S.unpub ? ' published' : got.n.length === 1 ? ' study' : ' studies', got.open.length ? ' + ' : '', got.open.length ? el('button', { type: 'button', textContent: `${got.open.length} with unpublished layers`, onclick: () => { document.querySelector('[data-tab=list]').click(); const y = $('open').getBoundingClientRect().top - (split() ? 0 : $('stage').getBoundingClientRect().height + 54) - 8; scrollTo({ top: scrollY + y, behavior: calm.matches ? 'auto' : 'smooth' }); } }) : '', `${S.q ? ` for \u201c${S.q.trim()}\u201d` : ''}${a.length ? `: ${a.join('; ')}` : INDIA ? '' : ', world'}`);
  if (a.length || S.q) c.append(' ', el('button', { type: 'button', textContent: 'Clear', onclick: reset }));
  if (move && ready) { const go1 = S.place !== lastPlace || S.q !== lastQ; aim(go1); } lastPlace = S.place; lastQ = S.q;
  document.dispatchEvent(new CustomEvent('studies', { detail: { S, got, tot, run, pop, set, INDIA, fmt } }));
}
function set(change, move) { Object.assign(S, change); if ('q' in change) $('q').value = S.q; filter(move); }
function reset() { close(); set({ ...F.START, layers: [] }); }
const place = name => set({ place: (INDIA ? 's:' : 'c:') + name, q: '' });
function hits() {
  const q = F.words($('q').value), u = $('hits'); u.replaceChildren(); u.hidden = true; if (q.length < 2) return;
  const item = (t, s, f) => u.append(el('li', {}, el('button', { type: 'button', onclick: () => { u.hidden = true; $('q').blur(); f(); } }, t, el('span', { textContent: s }))));
  const lands = places().filter(c => c.toLowerCase().startsWith(q)).slice(0, 2);
  lands.forEach(c => item(c, `${INDIA ? 'State' : 'Country'}, ${sum(run({ ...F.START, place: (INDIA ? 's:' : 'c:') + c }))}`, () => { set({ ...F.START, layers: [] }, false); place(c); }));
  const score = d => { const a = label(d).toLowerCase(), n = d.name.toLowerCase(); return a === q ? 0 : a.startsWith(q) ? 1 : n.startsWith(q) ? 2 : a.includes(q) || n.includes(q) ? 3 : 4; };
  const r = F.run(all, { ...F.START, q }, nations, INDIA); r.n.concat(r.open, r.rest).sort((a, b) => score(a) - score(b) || (b.enrolled || 0) - (a.enrolled || 0)).slice(0, 6 - lands.length)
    .forEach(d => item(label(d), [d.acronym && d.acronym !== d.name ? d.name : '', INDIA ? d.place : d.country].filter(Boolean).join(', '), () => { reset(); pick(d, true); }));
  u.hidden = !u.children.length;
}

// ---------- Table ----------
const why = d => wide(d) ? 'aging study, no omics data' : counted(d) ? `counted in ${F.country(d)}` : d.category.startsWith('listed') ? 'no published omics data' : 'hospital-based or case-control recruitment';
const designs = d => d.design.length ? d.design.map(k => F.DESIGN[k]) : [F.DESIGN.not_stated];
const unpub = (d, l) => F.unpublished(d).includes(l);
function line(d, extra, open) {
  const cells = LAYERS.map(([l, , n]) => { const p = F.people(d, l), k = p === undefined ? (unpub(d, l) ? 'p' : '') : S.min && (p === null || p < S.min) ? 's' : 'y'; return el('td', { className: 'k' }, k ? el('i', { className: k, title: `${n}: ${k === 'p' ? 'unpublished' : p === null ? 'n not stated' : `n=${fmt(p)}`}`, ariaLabel: `${n} ${k === 'p' ? 'unpublished' : 'published'}`, role: 'img' }) : ''); });
  const name = el('button', { type: 'button', textContent: label(d) }), sub = [INDIA ? d.place : d.country, d.design.length ? [...designs(d)].join(', ').toLowerCase() : 'design not stated', open ? (d.study_status || '').toLowerCase().replace('not stated', 'status not stated') : extra ? why(d) : ''].filter(Boolean).join(' \u00b7 '), access = extra ? '' : ACCESS[d.access]?.toLowerCase();
  const r = el('tr', { onclick: () => pick(d, true) }, el('td', {}, name, d.acronym && d.acronym !== d.name ? el('span', { className: 'full', textContent: d.name }) : '', el('span', {}, sub, access ? el('span', { className: 'more', textContent: ` \u00b7 data ${access}` }) : '')),
    el('td', { className: 'n' }, d.enrolled !== '' ? fmt(d.enrolled) : d.target !== '' ? fmt(d.target) : '\u2013', d.enrolled === '' ? el('span', { textContent: d.target !== '' ? 'target' : 'not stated' }) : ''), ...cells);
  r.dataset.id = d.id; return r;
}
function table() {
  const by = sort.key === 'name' ? d => label(d).toLowerCase() : sort.key === 'layers' ? d => published(d, S.min).length : d => d.enrolled === '' ? null : d.enrolled;
  const order = l => [...l].sort((a, b) => { const x = by(a), y = by(b); if (x === null || y === null) return (x === null) - (y === null); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || (b.enrolled || 0) - (a.enrolled || 0); });
  each('.studies th[data-sort]', h => h.dataset.sort === sort.key ? h.setAttribute('aria-sort', sort.dir < 0 ? 'descending' : 'ascending') : h.removeAttribute('aria-sort'));
  const rows = order(got.n), cut = more || rows.length <= 40 ? rows : rows.slice(0, 25);
  $('rows').replaceChildren(...(rows.length ? cut.map(d => line(d)) : [el('tr', {}, el('td', { colSpan: 8, textContent: 'n = 0' }))]));
  $('more').hidden = cut.length === rows.length; $('more').textContent = `Show all ${rows.length}`;
  $('open').hidden = !got.open.length; $('openn').textContent = `With unpublished layers: ${got.open.length}`; $('openrows').replaceChildren(...order(got.open).map(d => line(d, true, true)));
  $('other').hidden = !got.rest.length; $('othern').textContent = `Not included: ${got.rest.length}`; $('rest').replaceChildren(...order(got.rest).map(d => line(d, true))); mark();
}
const mark = () => each('.studies tr[data-id]', r => r.classList.toggle('on', !!picked && r.dataset.id === picked.id));

// ---------- Map ----------
// The whole world is drawn in Equal Earth, which keeps sizes honest but leans places far from its middle.
// Closer in, the map eases into Mercator, so north is up and shapes are true wherever it stops.
const cv = $('map'), ctx = cv.getContext('2d'), RAD = Math.PI / 180, R = 160, MIDDLE = 11; // MIDDLE: the longitude at the world map's center
const ee = p => { const l = Math.asin(.8660254 * Math.sin(p)), q = l * l, z = q * q * q; return [Math.cos(l) / (.8660254 * (1.340264 - .243318 * q + z * (.006251 + .034164 * q))), l * (1.340264 - .081106 * q + z * (.000893 + .003796 * q))]; };
const merc = p => Math.log(Math.tan(Math.PI / 4 + p / 2));
const spot = (lon, lat) => { const p = Math.max(-84, Math.min(84, lat)) * RAD, [f, e] = ee(p); return { l: (lon - MIDDLE) * RAD, p, f, e, m: merc(p) }; };
const solve = (fn, y) => { let a = -1.466, b = 1.466; for (let i = 0; i < 34; i++) { const c = (a + b) / 2; fn(c) < y ? a = c : b = c; } return (a + b) / 2; }; // latitude for a height on the map
const css = getComputedStyle(document.documentElement), C = n => css.getPropertyValue(n).trim(), INK = C('--ink'), SOFT = C('--soft'), BG = C('--bg'), LAND = C('--land'), BLUE = C('--blue'), PICK = '#dfc89a', PALE = '#f8f2e6';
let W = 0, H = 0, dpr = 1, lands = [], areas = [], kw = 1, kmin = 1, nodes = [], hatch;
// A view: l and p are the longitude and latitude at its center, k is pixels per map unit there.
let now = { l: 0, p: 0, k: 1 }, anim = null, goal = now;
function P(v) {
  const x = Math.max(0, Math.min(1, (v.k / kw - 1.1) / .8)), t = x * x * (3 - 2 * x), c = Math.cos(v.p), Z = R * v.k, [f0, e0] = ee(v.p), F0 = f0 + (c - f0) * t, X0 = v.l * F0, Y0 = e0 + (c * merc(v.p) - e0) * t;
  const high = p => { const e = ee(p)[1]; return e + (c * merc(p) - e) * t; };
  return { t, c, S: Z, X0, Y0, xy: n => [W / 2 + Z * (n.l * (n.f + (c - n.f) * t) - X0), H / 2 - Z * (n.e + (c * n.m - n.e) * t - Y0)],
    inv: (x, y) => { const p = solve(high, Y0 - (y - H / 2) / Z), f = ee(p)[0]; return { p, l: ((x - W / 2) / Z + X0) / (f + (c - f) * t) }; } };
}
const lat = p => Math.max(-.98, Math.min(1.3, p)), lon = l => Math.max(-3.1, Math.min(3.1, l));
// Moves view v so that place g lands on screen point x, y.
function pin(v, g, x, y, keep) {
  const n = spot(g.l / RAD + MIDDLE, g.p / RAD), k = v.k, p0 = v.p;
  for (let i = 0; i < 5; i++) { const w = P(v), [a, b] = w.xy(n), q = w.inv(W / 2 + a - x, H / 2 + b - y); v.l = lon(q.l); v.p = lat(q.p); if (keep) v.k = k * Math.pow(Math.cos(p0) / Math.cos(v.p), w.t); }
  return v;
}
// On a phone the buttons sit in a strip along the foot of the map, so places are fitted above it.
let foot = 0; const HEAD = 30; // HEAD: room for the name of a chosen place
const lift = (v, head = 0) => foot || head ? pin({ ...v }, { l: v.l, p: v.p }, W / 2, (H - foot + head) / 2, true) : v;
const PLACE = { Europe: [-26, 35.5, 32, 70.5], India: [67, 6.5, 98.5, 37.5], 'North America': [-128, 15, -58, 58], 'Latin America': [-108, -40, -34, 26], Africa: [-19, -36, 52, 37], 'Middle East': [28, 11, 64, 42], 'South Asia': [61, 4, 97, 37], 'East Asia': [98, 19, 146, 47], 'Southeast Asia': [92, -11, 128, 22], Oceania: [111, -47, 191, -9] };
function fit([w, s, e, n], pad = 10, head = 0) {
  const y0 = merc(s * RAD), y1 = merc(n * RAD), p = solve(merc, (y0 + y1) / 2), c = Math.cos(p) * R;
  return { l: ((w + e) / 2 - MIDDLE) * RAD, p, k: Math.min((W - pad * 2) / ((e - w) * RAD * c), (H - foot - head - pad * 2) / ((y1 - y0) * c)) };
}
// The world view reaches from the westernmost dot (Hawaii) to the easternmost (Samoa, just past the date line).
const ENDS = [spot(-157.9, 21.3), spot(188.3, -13.8)];
function world() {
  const [a, b] = ENDS.map(n => n.l * n.f), hi = ee(77 * RAD)[1], lo = ee(-55 * RAD)[1], k = Math.min((W - base() * 2 - 8) / (b - a), (H - foot - 6) / (hi - lo)) / R, p = solve(q => ee(q)[1], (hi + lo) / 2);
  return { l: (a + b) / 2 / ee(p)[0], p, k };
}
const top = () => lift(INDIA ? fit(PLACE.India, 6) : world());
// A place fills the map: its largest piece of land, and its studies unless one sits far away.
function area(name) {
  const f = areas.find(a => a.name === name), l = nodes.filter(n => INDIA ? n.d.state === name : F.parts(n.d).includes(name) && F.country(n.d) === name); if (!f && !l.length) return top();
  const box = f ? [...f.main] : [Infinity, Infinity, -Infinity, -Infinity], more = [...box]; l.forEach(n => { const x = n.l / RAD + MIDDLE, y = n.p / RAD; more[0] = Math.min(more[0], x - .4); more[1] = Math.min(more[1], y - .4); more[2] = Math.max(more[2], x + .4); more[3] = Math.max(more[3], y + .4); });
  const wideView = fit(more, 14, HEAD), v = f && wideView.k < fit(box, 14, HEAD).k * .5 ? fit(box, 14, HEAD) : wideView; return lift({ ...v, k: Math.min(v.k, kw * 16) }, HEAD);
}
const base = () => Math.max(2.3, Math.min(4.2, 1.4 + W / 420)), rad = k => base() * (INDIA ? .8 : 1) * Math.min(touch.matches ? 3 : 2.5, Math.pow(Math.max(1, k / kw), touch.matches ? .6 : .42));
const close2 = k => k > kw * 1.9; // close enough to one place for its dots to be told apart
const dotsOn = k => mode === 'dots' || (INDIA ? k > kmin * 1.7 : close2(k));
// Up close, each dot takes the free spot nearest its true place, starting where the fewest dots compete.
function pack(l, gap) {
  const near = l.map(p => l.filter(q => Math.hypot(p.X - q.X, p.Y - q.Y) < gap).length), order = d3.range(l.length).sort((a, b) => near[a] - near[b] || a - b), set = [];
  for (const i of order) { const p = l[i]; let best = null; for (let j = 0; j < 60 && !best; j++) { const R0 = j * gap / 5, m = j ? Math.max(8, Math.round(j * 6)) : 1; for (let a = 0; a < m && !best; a++) { const x = p.X + R0 * Math.cos(a / m * 2 * Math.PI), y = p.Y + R0 * Math.sin(a / m * 2 * Math.PI); if (set.every(q => Math.hypot(q.x - x, q.y - y) >= gap - .01)) best = [x, y]; } } if (best) [p.x, p.y] = best; set.push(p); }
}
// Dots that share a spot are moved apart enough to see and tap each one.
function settle(c) {
  const r = rad(c.k), gap = touch.matches && close2(c.k) ? 1.6 : .6, w = P(c), on = dotsOn(c.k) ? new Set([...got.n, ...got.open, ...got.rest]) : new Set(), l = nodes.filter(n => on.has(n.d)).map(n => { const [x, y] = w.xy(n); return { n, x, y, X: x, Y: y }; });
  l.forEach((p, i) => { p.x += Math.cos(i * 2.4) * .5; p.y += Math.sin(i * 2.4) * .5; });
  if (INDIA || close2(c.k)) pack(l.filter(p => p.X > -60 && p.X < W + 60 && p.Y > -60 && p.Y < H + 60), 2 * r + gap);
  else d3.forceSimulation(l).force('x', d3.forceX(p => p.X).strength(.14)).force('y', d3.forceY(p => p.Y).strength(.14)).force('c', d3.forceCollide(r + gap).iterations(3)).stop().tick(80);
  nodes.forEach(n => { n.to = [0, 0]; n.ta = 0; }); l.forEach(p => { p.n.to = [p.x - p.X, p.y - p.Y]; p.n.ta = 1; });
}
const flat = v => { const [f, e] = ee(v.p); return [v.l * f * R, -e * R, W / v.k]; };
function go(c, ms = 650) {
  goal = c; settle(c); nodes.forEach(n => { n.fo = n.o; n.fa = n.a; }); if (calm.matches || !ready) ms = 0;
  const z = d3.interpolateZoom(flat(now), flat(c)), t0 = performance.now(), mine = anim = {}; $('tip').hidden = true;
  const tick = t => {
    if (anim !== mine) return;
    const p = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1, e = d3.easeCubicInOut(p);
    if (p === 1) now = { ...c }; else { const v = z(e), q = solve(u => ee(u)[1], -v[1] / R); now = { p: q, l: v[0] / R / ee(q)[0], k: W / v[2] }; }
    nodes.forEach(n => { n.o = [n.fo[0] + (n.to[0] - n.fo[0]) * e, n.fo[1] + (n.to[1] - n.fo[1]) * e]; n.a = n.fa + (n.ta - n.fa) * e; });
    if (p === 1) anim = null; draw(); if (p < 1) requestAnimationFrame(tick);
  };
  ms ? requestAnimationFrame(tick) : tick(t0);
  const away = c.k > kmin * 1.05; cv.classList.toggle('free', away); $('reset').hidden = !away && S.place === 'World';
}
// Moves the map to the place or the search. Other filters leave it where it is.
function aim(move, ms) {
  const q = F.words(S.q), nation = nations?.has(q) && places().find(c => c.toLowerCase() === q); let c = now;
  if (picked) c = near(picked);
  else if (move) {
    c = S.place.startsWith('r:') ? lift(fit(PLACE[S.place.slice(2)])) : S.place !== 'World' ? area(S.place.slice(2)) : nation ? area(nation) : top();
    const s = new Set([...got.n, ...got.open, ...got.rest]), l = nodes.filter(n => s.has(n.d));
    if (q && !nation && S.place === 'World' && l.length) { const x = l.map(n => n.l / RAD + MIDDLE), y = l.map(n => n.p / RAD), v = fit([d3.min(x) - 5, d3.min(y) - 5, d3.max(x) + 5, d3.max(y) + 5]); if (v.k > kmin * 1.4) c = lift({ ...v, k: Math.min(v.k, kw * 8) }); }
  }
  go({ ...c }, ms);
}
function near(d) { // stays put when the study is already in view, up close
  const v = goal, n = nodes.find(m => m.d === d); if (n && v.k > (INDIA ? kmin * .99 : kw * 1.9)) { const [x, y] = P(v).xy(n); if (x > 24 && x < W - 24 && y > HEAD + 10 && y < H - foot - 14) return v; } return n ? lift({ l: n.l, p: n.p, k: Math.max(now.k, INDIA ? kmin * 1.8 : kw * 5) }) : now; }
// Outlines are kept as coordinates and turned into a path for the mix of projections in use.
function shape(name, features) {
  const rings = features.flatMap(g => (g.geometry.type === 'Polygon' ? [g.geometry.coordinates] : g.geometry.coordinates).flat()).map(c => {
    // A country that crosses the 180th meridian (Russia, Fiji) is kept in one piece, on the side where most of it lies.
    let u = c[0][0]; const xs = c.map(([x]) => u = x - Math.round((x - u) / 360) * 360), mid = d3.mean(xs), turn = Math.round((MIDDLE - mid) / 360) * 360;
    const g = c.map((q, i) => spot(xs[i] + turn, q[1])); g.box = [d3.min(xs) + turn, d3.min(c, q => q[1]), d3.max(xs) + turn, d3.max(c, q => q[1])]; return g;
  });
  const thin = rings.map(g => { let u = g[0]; return g.filter((q, i) => { const on = !i || i === g.length - 1 || Math.abs(q.l - u.l) + Math.abs(q.p - u.p) > .004; if (on) u = q; return on; }); }).filter(g => g.length > 3);
  const trace = (set, x, y) => { const p = new Path2D(); for (const g of set) { p.moveTo(x(g[0]), y(g[0])); for (let i = 1; i < g.length; i++) p.lineTo(x(g[i]), y(g[i])); p.closePath(); } return p; };
  const main = d3.greatest(rings, g => (g.box[2] - g.box[0]) * Math.cos((g.box[1] + g.box[3]) / 2 * RAD) * (g.box[3] - g.box[1])).box; let far, close;
  return { name, main, path: (t, c) => t <= 0 ? far ??= trace(rings, n => n.l * n.f, n => -n.e) : t >= 1 ? close ??= trace(rings, n => n.l, n => -n.m) : trace(thin, n => n.l * (n.f + (c - n.f) * t), n => -(n.e + (c * n.m - n.e) * t)),
    has: (l, p) => { const x = l / RAD + MIDDLE, y = p / RAD; let odd = false; for (const g of rings) { const b = g.box; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i].p > p) !== (g[j].p > p) && l < (g[j].l - g[i].l) * (p - g[i].p) / (g[j].p - g[i].p) + g[i].l) odd = !odd; } return odd; } };
}

// ---------- Shading ----------
const RAMP = ['#9ab1ff', '#7894ff', '#5475f5', '#2f54d8', '#1d399b', '#0f1e56'];
const SCALE = {
  studies: { v: a => a.studies, at: INDIA ? [1, 2, 3, 4] : [1, 2, 5, 10, 20], text: INDIA ? ['1', '2', '3', '4'] : ['1', '2-4', '5-9', '10-19', '20+'] },
  people: { v: a => a.stated ? a.people : null, at: [0, 1e3, 1e4, 1e5, 1e6], text: ['<1k', '1k', '10k', '100k', '1M+'] },
  rate: { v: (a, n) => a.stated && pop.get(n) ? a.people / pop.get(n) * 1e6 : null, at: [0, 10, 100, 1e3, 1e4], text: ['<10', '10', '100', '1k', '10k+'] },
  layers: { v: a => a.layers.size, at: [1, 2, 3, 4, 5, 6], text: ['1', '2', '3', '4', '5', '6'] },
};
let listedIn = new Set(), used = {};
function shade() {
  used = {}; const m = SCALE[mode], chosen = S.place === 'World' ? '' : S.place.slice(2);
  const paint = f => {
    if (!m) return f.name === chosen || (INDIA && !chosen) ? PICK : chosen && S.place[0] !== 'r' ? '#f3ead8' : LAND;
    const a = tot.by.get(f.name); if (!a) { const l = listedIn.has(f.name); used[l ? 'zero' : 'none'] = true; return l ? '#eadcc2' : PALE; }
    const v = m.v(a, f.name); if (v === null) { used.hatch = true; return 'hatch'; } return RAMP[Math.max(0, d3.bisectRight(m.at, v) - 1)];
  };
  lands.forEach(f => f.fill = INDIA ? (f.name === 'India' ? (m ? PALE : PICK) : m ? '#fcf8f0' : '#f6efe0') : paint(f)); if (INDIA) areas.forEach(f => f.fill = paint(f));
  const k = $('key'), sw = (c, t) => el('span', {}, el('u', { className: c === 'hatch' ? 'hatch' : '', style: c === 'hatch' ? '' : `background:${c}` }), t); k.replaceChildren();
  each('[data-show]', b => b.setAttribute('aria-pressed', b.dataset.show === mode));
  if (!m) return k.append(el('span', {}, el('i', { className: 'dot' }), 'published'), S.unpub ? el('span', {}, el('i', { className: 'dot o' }), 'unpublished') : '', el('span', {}, el('i', { className: 'dot g' }), 'not included'), INDIA ? el('span', {}, el('i', { className: 'dot w' }), 'aging study, no omics data') : '', el('span', { textContent: 'approximate location' }));
  const inMap = got.n.length - tot.nowhere, pl = S.layers.length ? ` (${layerNames().join(', ').toLowerCase()})` : '';
  const title = { studies: INDIA ? 'Studies with published omics data, by state of coordinating center' : 'Studies with published omics data', people: `Participants with omics data${pl}`, rate: `Participants with omics data per million population${pl}`, layers: 'Number of omics layers' }[mode];
  k.append(el('b', { textContent: `${title}, n=${inMap}` }), el('span', { className: 'ramp' }, ...m.text.map((t, i) => { const e = el('i', { className: i > 2 ? 'd' : '', textContent: t }); e.style.background = RAMP[i]; return e; })), used.hatch ? sw('hatch', 'n not stated') : '', used.zero ? sw('#eadcc2', '0 included') : '', used.none ? sw(PALE, 'no study identified') : '',
    tot.nowhere && !INDIA ? el('span', { textContent: 'EPIC (10 countries) not shown' }) : '');
}
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;
const also = name => { const k = got.open.filter(d => home(d) === name).length; return k ? ` + ${k} unpublished` : ''; };
function facts(name) {
  const a = tot.by.get(name); if (!a) return listedIn.has(name) ? 'n=0' + also(name) : 'no study identified'; const r = pop.get(name) && a.stated ? a.people / pop.get(name) * 1e6 : null;
  return INDIA ? `n=${a.studies}${also(name)}` : `n=${a.studies}${also(name)}, ${a.stated ? `${plural(a.people, 'participant')}` : 'participants not stated'}${r === null ? '' : `, ${r >= 10 ? fmt(r) : r.toFixed(1)} per million`}`;
}
function info() { const h = $('here'), n = S.place.slice(2); h.hidden = S.place === 'World' || S.place[0] === 'r'; if (!h.hidden) h.replaceChildren(el('b', { textContent: n }), ' ' + facts(n)); }

function draw() {
  const w = P(now), z = w.t >= 1 ? w.S * w.c : w.S, k = now.k, chosen = S.place === 'World' ? '' : S.place.slice(2);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - w.S * w.X0), dpr * (H / 2 + w.S * w.Y0)); ctx.lineJoin = 'round';
  if (hatch) hatch.setTransform(new DOMMatrix().scale(1 / z / 2));
  let edge = null, rim = null;
  for (const f of INDIA ? [...lands, ...areas] : lands) { const p = f.path(w.t, w.c), pale = f.fill === PALE; ctx.fillStyle = f.fill === 'hatch' ? hatch : f.fill; ctx.fill(p); ctx.strokeStyle = pale ? '#e2d6bd' : BG; ctx.lineWidth = (pale ? .5 : .8) / z; ctx.stroke(p); if (f.name === chosen) edge = p; if (INDIA && mode !== 'dots' && f.name === 'India') rim = p; }
  if (rim) { ctx.strokeStyle = SOFT; ctx.lineWidth = 1 / z; ctx.stroke(rim); }
  if (edge) { ctx.strokeStyle = INK; ctx.lineWidth = 1.4 / z; ctx.stroke(edge); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = rad(k), halo = mode !== 'dots';
  for (const n of nodes) {
    const [x, y] = w.xy(n); n.sx = x + n.o[0]; n.sy = y + n.o[1]; if (n.a < .02 || n.sx < -20 || n.sx > W + 20 || n.sy < -20 || n.sy > H + 20) continue;
    ctx.globalAlpha = n.a; ctx.beginPath();
    if (wide(n.d)) { ctx.rect(n.sx - r * .86, n.sy - r * .86, r * 1.72, r * 1.72); ctx.fillStyle = SOFT; ctx.fill(); continue; }
    const full = n.kind !== 'open'; ctx.arc(n.sx, n.sy, full ? r : r - .7, 0, 7); if (halo) { ctx.strokeStyle = BG; ctx.lineWidth = 4.5; ctx.stroke(); }
    ctx.fillStyle = n.kind === 'rest' ? SOFT : full ? BLUE : BG; ctx.fill(); if (!full) { ctx.strokeStyle = BLUE; ctx.lineWidth = r > 4 ? 1.8 : 1.2; ctx.stroke(); }
  }
  ctx.globalAlpha = 1; const s = picked && nodes.find(n => n.d === picked && n.a > .5);
  if (s) { ctx.beginPath(); ctx.arc(s.sx, s.sy, r + 4, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke(); }
  if (!anim) names(r, s);
}
// Up close, a dot gets its name when there is clear room for it.
function names(r, s) {
  const far = now.k < (INDIA ? kmin * 1.6 : kw * 4.5); if (far && !s) return;
  const on = nodes.filter(n => n.a > .9 && n.sx > 0 && n.sx < W && n.sy > 0 && n.sy < H), used = [];
  ctx.font = `600 14px ${getComputedStyle(document.body).fontFamily}`; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = BG; ctx.fillStyle = INK;
  for (const n of s ? [s, ...on.filter(m => m !== s)] : on) {
    if (n !== s && far) break; const t = label(n.d), w = ctx.measureText(t).width; if (t.length > 24 && n !== s) continue;
    const x = n.sx + r + 6 + w < W - 60 ? n.sx + r + 6 : n.sx - r - 6 - w, b = [x - 3, n.sy - 9, x + w + 3, n.sy + 9];
    if (used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue;
    if (n !== s && on.some(m => m !== n && m.sx + r > b[0] && m.sx - r < b[2] && Math.abs(m.sy - n.sy) < r + 8)) continue;
    used.push(b); ctx.strokeText(t, x, n.sy + 1); ctx.fillText(t, x, n.sy + 1);
  }
}

// ---------- Hands on the map ----------
// One finger moves the map once it is zoomed in; at the full view it scrolls the page. Two fingers zoom at any time.
let last = d3.zoomIdentity, k0 = 1, moved = false;
const limit = k => Math.max(kmin * .92, Math.min(kw * 60, k)), split = () => matchMedia('(min-width:900px),(min-width:640px) and (max-height:520px)').matches;
const zoomer = d3.zoom().scaleExtent([1e-9, 1e9]).clickDistance(5).filter(e => e.type === 'wheel' ? split() || e.ctrlKey || e.metaKey : e.touches && e.touches.length < 2 ? now.k > kmin * 1.05 : !e.button)
  .on('start', e => { if (e.sourceEvent) anim = null; last = e.transform; k0 = last.k; moved = false; })
  .on('zoom', e => {
    if (!e.sourceEvent) return; const T = e.transform, b = cv.getBoundingClientRect(), q = e.sourceEvent.touches?.length ? [...e.sourceEvent.touches] : [e.sourceEvent];
    const x = d3.mean(q, t => t.clientX) - b.left, y = d3.mean(q, t => t.clientY) - b.top, [u, v] = last.apply(T.invert([x, y])), g = P(now).inv(u, v);
    now = pin({ ...now, k: limit(now.k * T.k / last.k) }, g, x, y, true); last = T; moved = true; $('tip').hidden = true; draw();
  })
  .on('end', e => { if (!e.sourceEvent || !moved) return; now.k < kmin * 1.05 ? go(top(), 300) : go({ ...now }, Math.abs(e.transform.k / k0 - 1) > .02 ? 220 : 0); });
function by(f, x = W / 2, y = H / 2) { // zooms about a point on screen, or the middle; a second press adds to the first
  const b = anim ? goal : now, k = Math.max(kmin, Math.min(kw * 60, b.k * f)); go(k <= kmin * 1.02 ? top() : pin({ ...b, k }, P(b).inv(x, y), x, y), 320);
}
const dotsAt = (x, y, max) => nodes.filter(n => n.a > .9).map(n => [Math.hypot(n.sx - x, n.sy - y), n]).filter(p => p[0] < max).sort((p, q) => p[0] - q[0]);
const landAt = (x, y) => { const g = P(now).inv(x, y); return areas.find(f => f.has(g.l, g.p))?.name; };
function tap(e) {
  const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, finger = e.pointerType !== 'mouse', l = dotsAt(x, y, finger ? 24 : 9), into = INDIA || close2(now.k);
  // From the full view a finger can't single out a dot, so a tap goes to the country. Closer in, it opens the nearest dot.
  if (l.length && (into || !finger)) { if (finger && l.length > 1 && l[1][0] - l[0][0] < 4 && now.k < kw * 24) return by(2.2, x, y); return pick(l[0][1].d); }
  // Dots in a crowd are moved apart and can sit over a neighbor, so a dot under the finger counts before the land under it.
  const land = landAt(x, y), c = l.length && (l[0][0] < rad(now.k) + 2 || !land || !tot.by.has(land)) ? (INDIA ? l[0][1].d.state : F.country(l[0][1].d)) : land;
  if (c && S.place.slice(2) !== c) { close(); return place(c); }
  if (picked) return close(); if (l.length) pick(l[0][1].d, true);
}
function hover(e) {
  const t = $('tip'); if (e.pointerType !== 'mouse' || e.buttons || anim) return t.hidden = true; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, l = dotsAt(x, y, 9), c = l.length ? '' : landAt(x, y);
  cv.style.cursor = l.length || c ? 'pointer' : ''; if (!l.length && (!c || (mode === 'dots' && !tot.by.has(c)))) return t.hidden = true;
  t.replaceChildren(l.length ? label(l[0][1].d) : `${c}: ${facts(c)}`); t.hidden = false; t.style.left = Math.min(x + 12, W - t.offsetWidth - 4) + 'px'; t.style.top = Math.max(4, y - t.offsetHeight - 8) + 'px';
}
function size() {
  const w = $('mapbox').clientWidth, h = $('mapbox').clientHeight; if (!w || !h || (w === W && h === H)) return; const first = !W, stay = goal.k > kmin * 1.05;
  W = w; H = h; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; if (!areas.length) return; const r0 = kmin; foot = split() ? 0 : 48; kw = world().k; kmin = top().k;
  if (!first && stay && S.place === 'World' && !S.q) go({ ...goal, k: goal.k * kmin / r0 }, 0); else aim(true, 0); if (picked) seat();
}

// ---------- One study ----------
const link = (u, t) => web(u) ? el('a', { href: u, target: '_blank', rel: 'noopener', textContent: t || u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 60) }) : u;
const row = (t, ...v) => v.some(x => x != null && x !== '') ? [el('dt', { textContent: t }), el('dd', {}, ...v)] : [], sub = t => el('span', { className: 'sub' }, t);
const plain = t => cap(t.replace(/^Real(, finished| and being built)?[;:] /, '')).replace(/\.$/, ''); let back = null;
function seat() { const c = $('card'); if (split()) { c.style.top = ''; return; } const b = $('stage').getBoundingClientRect().bottom; c.style.top = Math.max(120, Math.min(b, innerHeight * .62)) + 'px'; }
function pick(d, move) {
  if (!d) return; picked = d; const c = $('card'); back ??= document.activeElement; const has = published(d), ages = wide(d) ? d.ages : d.age_min === '' ? '' : d.age_max === '' ? `\u2265${d.age_min}` : `${d.age_min} to ${d.age_max}`;
  const copy = el('button', { type: 'button', textContent: 'Copy link' }); copy.onclick = () => navigator.clipboard.writeText((window.SHARE || location.href.replace(/#.*/, '')) + '#study-' + d.id).then(() => copy.textContent = 'Copied', () => copy.textContent = 'Copy failed');
  const t = el('table', {}, el('thead', {}, el('tr', {}, el('th', { textContent: 'Layer' }), el('th', { className: 'n', textContent: 'n' }), el('th', { textContent: 'Individual-level data' }))), el('tbody'));
  for (const [l, , n] of LAYERS) {
    const p = F.people(d, l), o = d.open_data.filter(o => o.layer === l), sick = d.patient_samples.filter(o => o.layer === l); if (p === undefined && !unpub(d, l) && !sick.length && !o.length) continue;
    t.tBodies[0].append(el('tr', {}, el('td', {}, n, p !== undefined && d.before_diagnosis.includes(l) ? sub('sampled before diagnosis') : '', ...sick.map(o => sub(el('span', {}, `Patient samples, excluded${o.people ? `, n=${fmt(o.people)}` : ''}: `, link(o.url, 'source'))))), el('td', { className: 'n', textContent: p === undefined ? (unpub(d, l) ? 'unpublished' : '\u2013') : p === null ? 'not stated' : fmt(p) }),
      el('td', {}, ...o.map(o => el('span', { className: 'set' }, link(o.url, `${o.repository} ${o.accession}`.slice(0, 60)), sub(`${o.people ? `n=${fmt(o.people)}. ` : ''}${o.contents}${o.terms && o.terms !== 'free download' ? `. ${cap(o.terms)}` : ''}`))))));
  }
  const src = el('span'); d.sources.split(' ').filter(web).forEach((u, i) => src.append(i ? ', ' : '', link(u))); const h = el('h3', { id: 'cardname', tabIndex: -1, textContent: label(d) }), first = d.sources.split(' ').find(web);
  c.replaceChildren(el('button', { type: 'button', className: 'x', ariaLabel: 'Close', textContent: '\u00d7', onclick: close }), h, el('p', { className: 'full', textContent: d.name === label(d) ? '' : d.name }),
    el('dl', {}, ...row('Enrolled', d.enrolled !== '' ? fmt(d.enrolled) : 'not stated', d.enrolled !== '' && d.enrolled_as_of ? sub(d.enrolled_as_of) : '', d.enrolled !== '' && d.enrolled_check !== 'read at the source' ? sub(cap(CHECK[d.enrolled_check] || d.enrolled_check)) : '', d.people_note ? sub(cap(d.people_note)) : ''), ...row('Target', d.target !== '' ? fmt(d.target) : '', d.target_note ? sub(d.target_note) : ''),
      ...row('Design', [...designs(d)].join('; '), d.design_note ? sub(d.design_note) : ''), ...row('Study status', d.study_status || '', d.study_status_detail ? sub(d.study_status_detail) : '', d.study_status_source ? sub(el('span', {}, link(d.study_status_source), `, ${d.study_status_date}`)) : ''), ...row('Inclusion', counted(d) ? (OMICS(d) ? `Included, counted in ${F.country(d)}` : 'Included') : wide(d) ? 'Not included; no published omics data found' : 'Not included', counted(d) || wide(d) ? '' : sub(plain(d.reason))), ...row('Site', [d.place, d.country].filter((x, i, l) => x && l.indexOf(x) === i).join(', ')),
      ...row('Age', ages), ...row('Visits', d.visits === 'repeated' ? 'Repeated' : d.visits === 'single' ? 'Single' : ''), ...row('Aging study', d.aging_study === 'yes' ? 'Yes' : '')),
    t.tBodies[0].children.length ? t : '',
    el('dl', {}, ...row('Data access', ACCESS[d.access] || '', d.access_route ? sub(d.access_url ? link(d.access_url, cap(d.access_route)) : cap(d.access_route)) : ''), ...row('Eligible applicants', cap(d.access_who || '')), ...row('Access fee', cap(d.access_cost || '')), ...row('Analysis environment', cap(d.access_where || '')), ...row('Access conditions', d.access_details), ...row('Summary statistics', d.access_free_summary),
      ...(d.omics_ages ? row('Age, omics participants', `${d.omics_ages}, ${d.omics_ages_layer}${d.omics_ages_people === '' ? '' : ` (n=${fmt(d.omics_ages_people)})`}`, d.omics_ages_note ? sub(d.omics_ages_note) : '', d.omics_ages_source ? sub(link(d.omics_ages_source)) : '') : []), ...row('Participant selection', d.who_unclear ? cap(d.who_unclear) : ''), ...row('Sources', src), ...row('Access source', d.access_source ? link(d.access_source) : ''), ...row('Last checked', d.checked)),
    el('p', { className: 'acts' }, first ? link(first, 'Main source') : '', copy, link(REPORT + encodeURIComponent('Correction: ' + label(d)), 'Report a correction')));
  c.dataset.id = d.id; c.hidden = false; c.scrollTop = 0; seat(); h.focus({ preventScroll: true }); mark(); try { history.replaceState(null, '', '#study-' + d.id); } catch {}
  if (move) go(near(d)); else if (!anim) draw();
}
const OMICS = d => d.id in F.OMICS_FROM;
function close() { if (!picked) return; picked = null; $('card').hidden = true; mark(); try { history.replaceState(null, '', location.pathname + location.search); } catch {} back?.focus?.({ preventScroll: true }); back = null; if (!anim) draw(); }

// ---------- Start ----------
const panel = on => { $('filters').classList.toggle('on', on); $('filt').setAttribute('aria-expanded', on); };
const get = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
// Aging studies without published omics are kept in a file of their own; here they take the same form as the rest.
const same = d => ({ ...d, acronym: d.acronym || '', country: 'India', region: 'South Asia', category: 'wide', enrolled: d.people, enrolled_check: d.check, enrolled_as_of: '', target: '', target_note: '', layers_unpublished: '', before_diagnosis: '', who_unclear: '', patient_samples: [], open_data: [], aging_study: 'yes', age_min: '', sources: d.source, access: 'none' });
const NAME = { 'United States of America': 'USA', Gambia: 'The Gambia', 'Dem. Rep. Congo': 'DR Congo', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Central African Rep.': 'Central African Republic', 'S. Sudan': 'South Sudan', 'Dominican Rep.': 'Dominican Republic', 'Eq. Guinea': 'Equatorial Guinea', 'Solomon Is.': 'Solomon Islands', 'W. Sahara': 'Western Sahara', Macedonia: 'North Macedonia' };
Promise.all([get('data/cohorts.json'), get('boundaries/world.topojson'), INDIA ? get('data/india_aging_studies_without_omics.json') : [], INDIA ? get('boundaries/india_states.geojson') : null, INDIA ? null : get('data/countries.json'), document.fonts?.ready]).then(([c, m, w, st, cc]) => {
  all = INDIA ? c.filter(d => F.parts(d).includes('India')).concat(w.map(same)) : c; if (cc) cc.countries.forEach(x => pop.set(x.country, x.population));
  lands = topojson.feature(m, m.objects.countries).features.filter(g => g.properties.name !== 'Antarctica').map(g => shape(NAME[g.properties.name] || g.properties.name, [g]));
  areas = INDIA ? st.features.map(g => shape(g.properties.state, [g])) : lands;
  nodes = all.filter(d => d.lat !== '').map(d => ({ d, kind: 'rest', ...spot(+d.lon < MIDDLE - 180 ? +d.lon + 360 : +d.lon, +d.lat), o: [0, 0], a: 0, sx: -99, sy: -99 }));
  if (INDIA) nodes.forEach(n => n.d.state = areas.find(f => f.has(n.l, n.p))?.name || d3.least(areas, f => Math.hypot((f.main[0] + f.main[2]) / 2 - n.d.lon, (f.main[1] + f.main[3]) / 2 - n.d.lat)).name);
  else { nations = new Set(places().map(x => x.toLowerCase())); }
  listedIn = new Set(all.flatMap(d => INDIA ? d.state || [] : F.parts(d)));
  const h = el('canvas', { width: 12, height: 12 }), g = h.getContext('2d'); g.fillStyle = BG; g.fillRect(0, 0, 12, 12); g.strokeStyle = '#7f9cff'; g.lineWidth = 3; g.beginPath(); for (const i of [-12, 0, 12]) { g.moveTo(i, 12); g.lineTo(i + 12, 0); } g.stroke(); hatch = ctx.createPattern(h, 'repeat');
  $('layers').append(...LAYERS.map(([l, , n]) => el('button', { type: 'button', onclick: () => set({ layers: S.layers.includes(l) ? S.layers.filter(x => x !== l) : KEYS.filter(k => k === l || S.layers.includes(k)) }) }, n, el('i')))); [...$('layers').children].forEach((b, i) => b.dataset.layer = KEYS[i]);
  W = 0; filter(false); size(); ready = true; d3.select(cv).call(zoomer).on('dblclick.zoom', null);
  let t; const typed = () => { clearTimeout(t); set({ q: $('q').value }); };
  $('q').oninput = () => { hits(); clearTimeout(t); t = setTimeout(typed, 250); }; $('q').onfocus = () => { panel(false); hits(); };
  $('q').onkeydown = e => { if (e.key === 'Enter') { $('hits').hidden = true; $('q').blur(); typed(); } if (e.key === 'Escape') $('hits').hidden = true; };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.search')) $('hits').hidden = true; if (!e.target.closest('#bar')) panel(false); });
  for (const id of ['place', 'design', 'num', 'min', 'type', 'access']) $(id).onchange = e => { const v = e.target.value; set(id === 'place' && nations?.has(F.words(S.q)) ? { place: v, q: '' } : { [id]: id === 'min' ? +v : v }); };
  each('[data-mode]', b => b.onclick = () => set({ mode: b.dataset.mode }));
  each('[data-show]', b => b.onclick = () => { mode = b.dataset.show; shade(); info(); go({ ...(anim ? goal : now) }, 200); });
  $('unpub').onclick = () => set({ unpub: !S.unpub }); $('filt').onclick = () => panel(!$('filters').classList.contains('on')); $('done').onclick = () => panel(false); $('clear2').onclick = reset;
  $('in').onclick = () => by(2); $('out').onclick = () => by(.5); $('big').onclick = () => { const on = $('stage').classList.toggle('big'); $('big').setAttribute('aria-pressed', on); };
  $('reset').onclick = () => { close(); if (S.place !== 'World') set({ place: 'World' }); else go(top()); };
  $('more').onclick = () => { more = true; table(); }; cv.onclick = tap; cv.onpointermove = hover; cv.onpointerleave = () => $('tip').hidden = true;
  each('.studies th[data-sort] button', b => b.onclick = () => { const k = b.parentNode.dataset.sort; sort = { key: k, dir: sort.key === k ? -sort.dir : k === 'name' ? 1 : -1 }; table(); });
  each('[data-tab]', b => b.onclick = () => { each('[data-tab]', x => { const on = x === b; x.setAttribute('aria-selected', on); $(x.dataset.tab).hidden = !on; }); $('count').hidden = b.dataset.tab === 'about'; document.querySelector('main').dataset.view = b.dataset.tab; document.dispatchEvent(new Event('tab')); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { close(); panel(false); } }); addEventListener('resize', () => picked && seat());
  const route = () => { const id = (location.hash.match(/^#study-([\w-]+)$/) || [])[1], d = id && all.find(x => x.id === id); if (d && d !== picked) { if (![got.n, got.open, got.rest].some(l => l.includes(d))) reset(); pick(d, true); } };
  window.studyMap = { view: () => now, still: () => !anim, top: () => kmin, dots: () => nodes.filter(n => n.a > .9).map(n => ({ id: n.d.id, country: INDIA ? n.d.state : F.country(n.d), x: n.sx, y: n.sy })), at: (x, y) => P(now).inv(x, y), xy: (l, p) => P(now).xy(spot(l / RAD + MIDDLE, p / RAD)), state: () => S }; // read by tests/touch.html
  addEventListener('hashchange', route); new ResizeObserver(size).observe($('mapbox')); route();
}).catch(e => { console.error(e); $('count').textContent = 'Data not loaded'; });
}
