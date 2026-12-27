// The home page: one map that the story moves and the search explores. Data comes from /data.
{
const $ = id => document.getElementById(id);
const fmt = n => Number(n).toLocaleString('en-US');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null && k !== '')); return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const REPORT = 'https://github.com/adb3502/Global-Multi-Omics-Cohort-Studies/issues/new?template=correction.yml&title=';
const LAYERS = [['genomics', 'Genes', 'Genomics'], ['epigenomics', 'Marks on genes', 'Epigenomics'], ['transcriptomics', 'Active genes', 'Transcriptomics'], ['proteomics', 'Proteins', 'Proteomics'], ['metabolomics', 'Small molecules', 'Metabolomics'], ['microbiome', 'Microbes', 'Microbiome']];
const ACCESS = { open: 'Some of it is free to download', request: 'On request', not_published: 'Not published yet', not_available: 'Not available', not_stated: 'We found no statement' };
const counted = d => d.category === 'counted', open = d => d.category.startsWith('listed');
const multi = d => d.layers_100_plus >= 2;
const multiPlanned = d => !multi(d) && d.layers_100_plus + d.layers_planned.split(', ').filter(Boolean).length >= 2;
const span = d => d.adult_range === 'yes' || d.adult_range === 'planned';
const inType = (d, f) => f === 'all' || (f === 'span' ? span(d) : (!f.startsWith('aging') || d.aging_study === 'yes') && (!f.endsWith('multi') || multi(d) || multiPlanned(d)));
const inRegion = (d, r) => r === 'World' || d.region === r, inAccess = (d, a) => a === 'any' || d.access === a;
const label = d => d.acronym || d.name, long = d => { const n = d.name.replace(/ \(formerly[^)]*\)/, ''), a = d.acronym.split(' (')[0]; return a && !n.includes(a) ? `${n} (${a})` : n; }, web = u => /^https?:\/\//.test(u);
let all = [], shown = [], need = new Set(), sort = { key: 'people', dir: -1 }, more = false, picked = null, step = 0, ready = false;

// ---------- The map ----------
const cv = $('map'), ctx = cv.getContext('2d');
const proj = d3.geoEqualEarth().rotate([-11, 0]).scale(160).translate([0, 0]);
let W = 0, H = 0, dpr = 1, land, india, box = { t: 0, h: 1 }, kw = 1;
const css = getComputedStyle(document.documentElement), C = n => css.getPropertyValue(n).trim();
const INK = C('--ink'), BG = C('--bg'), LAND = C('--land'), NEAR = d3.interpolateRgb(LAND, '#dfc89a'), FAR = d3.interpolateRgb(LAND, '#f6efe0'), BLUE = C('--blue');
// now: what is on screen. k is pixels per map unit; o holds each dot's nudge, a its strength.
let now = { x: 0, y: 0, k: 1 }, nodes = [], raf = 0, tint = 0; // tint: how far India stands out from its neighbors
const bounds = (a, b, c, d) => { // west, south, east, north
  const p = []; for (let i = 0; i <= 8; i++) for (const y of [b, d]) p.push(proj([a + (c - a) * i / 8, y])); for (let i = 0; i <= 8; i++) for (const x of [a, c]) p.push(proj([x, b + (d - b) * i / 8]));
  return [d3.min(p, q => q[0]), d3.min(p, q => q[1]), d3.max(p, q => q[0]), d3.max(p, q => q[1])];
};
const fit = ([x0, y0, x1, y1], pad = 0) => { const k = Math.min((W - pad * 2) / (x1 - x0), (box.h - pad * 2) / (y1 - y0)); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k }; };
const PLACE = { World: [-158, -50, 180, 74], Europe: [-23, 35.5, 32, 70.5], India: [66, 5, 99, 37.5], 'North America': [-128, 15, -58, 58], 'Latin America': [-108, -40, -34, 26], Africa: [-19, -36, 52, 37], 'Middle East': [28, 11, 64, 42], 'South Asia': [61, 4, 97, 37], 'East Asia': [98, 19, 146, 47], 'Southeast Asia': [92, -11, 128, 22], Oceania: [111, -46, 179, -9] };
// The world view reaches from the westernmost dot (Hawaii) to the easternmost (Fiji).
const view = n => { const b = bounds(...PLACE[n]); if (n === 'World' && nodes.length) { b[0] = d3.min(nodes, d => d.x) - 4; b[2] = d3.max(nodes, d => d.x) + 4; } return fit(b, n === 'World' ? 8 : 0); };
const base = () => Math.max(2.3, Math.min(4.6, 1.4 + W / 420)), rad = k => base() * Math.min(2.6, Math.pow(Math.max(1, k / kw), .4));
const sx = (x, c = now) => (x - c.x) * c.k + W / 2, sy = (y, c = now) => (y - c.y) * c.k + box.t + box.h * (box.up ?? .5);

// Dots that share a spot are nudged apart just enough to see and tap each one.
function settle(c, lit) {
  const r = rad(c.k), l = nodes.filter(n => lit(n.d)).map(n => ({ n, x: n.x * c.k, y: n.y * c.k }));
  l.forEach((p, i) => { p.X = p.x; p.Y = p.y; p.x += Math.cos(i * 2.4) * .5; p.y += Math.sin(i * 2.4) * .5; });
  d3.forceSimulation(l).force('x', d3.forceX(p => p.X).strength(.14)).force('y', d3.forceY(p => p.Y).strength(.14)).force('c', d3.forceCollide(r + .55).iterations(3)).stop().tick(80);
  nodes.forEach(n => { n.to = [0, 0]; n.ta = 0; }); l.forEach(p => { p.n.to = [p.x - p.X, p.y - p.Y]; p.n.ta = 1; });
}
let zoomer, anim = null, goal = now;
function sync() { cv.__zoom = d3.zoomIdentity.translate(W / 2 - now.x * now.k, box.t + box.h * (box.up ?? .5) - now.y * now.k).scale(now.k); }
function go(c, lit, dim = 0, ms = 1300) {
  goal = c; settle(c, lit); nodes.forEach(n => { if (!n.ta) n.ta = dim; n.fo = n.o; n.fa = n.a; });
  if (calm.matches || !ready) ms = 0;
  const f = { ...now }, t1 = step === 2 || (step === 3 && query() === 'india') ? 1 : 0, ft = tint, z = d3.interpolateZoom([f.x, f.y, W / f.k], [c.x, c.y, W / c.k]), t0 = performance.now(), run = anim = {};
  const tick = t => {
    if (anim !== run) return;
    const p = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1, e = d3.easeCubicInOut(p), v = p === 1 ? [c.x, c.y, W / c.k] : z(e);
    now = { x: v[0], y: v[1], k: W / v[2] }; tint = ft + (t1 - ft) * e;
    nodes.forEach(n => { n.o = [n.fo[0] + (n.to[0] - n.fo[0]) * e, n.fo[1] + (n.to[1] - n.fo[1]) * e]; n.a = n.fa + (n.ta - n.fa) * e; });
    draw(); if (p < 1) requestAnimationFrame(tick); else { anim = null; sync(); }
  };
  ms ? requestAnimationFrame(tick) : tick(t0);
}
function draw() {
  const X = sx(0), Y = sy(0), k = now.k;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * X, dpr * Y); ctx.lineJoin = 'round';
  ctx.strokeStyle = BG; ctx.lineWidth = .9 / k; for (const p of [land, india]) { ctx.fillStyle = (p === land ? FAR : NEAR)(tint); ctx.fill(p); ctx.stroke(p); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = rad(k), top = [...nodes].sort((a, b) => a.a - b.a);
  for (const n of top) {
    if (n.a < .02) continue; n.sx = sx(n.x) + n.o[0]; n.sy = sy(n.y) + n.o[1];
    if (n.sx < -20 || n.sx > W + 20 || n.sy < -20 || n.sy > H + 20) continue;
    ctx.globalAlpha = n.a; ctx.beginPath(); ctx.arc(n.sx, n.sy, counted(n.d) ? r : r - .7, 0, 7);
    if (counted(n.d)) { ctx.fillStyle = BLUE; ctx.fill(); } else { ctx.fillStyle = BG; ctx.fill(); ctx.strokeStyle = BLUE; ctx.lineWidth = r > 4 ? 1.8 : 1.2; ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  const s = picked && nodes.find(n => n.d === picked); if (s && step === 3) { ctx.beginPath(); ctx.arc(s.sx, s.sy, r + 4, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke(); }
  if (step === 3 && !anim) names(r, s);
}
// Up close, a dot gets its name when there is clear room for it.
function names(r, s) {
  if (now.k < kw * 5 && !s) return;
  const on = nodes.filter(n => n.a > .9 && n.sx > 0 && n.sx < W && n.sy > box.t && n.sy < H), used = [];
  ctx.font = '600 15px "Anek Latin",sans-serif'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = BG; ctx.fillStyle = INK;
  for (const n of s ? [s, ...on.filter(m => m !== s)] : on) {
    if (n !== s && now.k < kw * 5) break;
    const t = label(n.d), w = ctx.measureText(t).width; if (t.length > 24 && n !== s) continue;
    const x = n.sx + r + 6 + w < W ? n.sx + r + 6 : n.sx - r - 6 - w, b = [x - 3, n.sy - 9, x + w + 3, n.sy + 9];
    if (used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue;
    if (n !== s && on.some(m => m !== n && m.sx + r > b[0] && m.sx - r < b[2] && Math.abs(m.sy - n.sy) < r + 8)) continue;
    used.push(b); ctx.strokeText(t, x, n.sy + 1); ctx.fillText(t, x, n.sy + 1);
  }
}

// ---------- The story ----------
const says = [...document.querySelectorAll('.say')];
const listed = () => { const s = new Set(shown); return d => s.has(d); };
function frame(i) { const b = says[i].offsetTop + says[i].offsetHeight; box.t = b - 14; box.h = Math.max(120, H - box.t - (i === 3 || i === 0 ? 76 : 16)); box.up = i === 0 || i === 3 ? (W < 700 ? .4 : .5) : .5; }
function show(i, ms) {
  step = i; says.forEach((s, j) => s.classList.toggle('on', i === j)); $('zoom').hidden = i !== 3; $('skip').hidden = i === 3;
  frame(i); kw = view('World').k;
  if (i === 0) go(view('World'), counted, 0, ms);
  if (i === 1) go(view('Europe'), d => counted(d) && d.region === 'Europe', 0, ms);
  if (i === 2) go(view('India'), d => counted(d) && d.country === 'India', 0, ms);
  if (i === 3) aim(ms);
  cv.classList.remove('free');
}
const where = () => Math.max(0, Math.min(3, Math.round(-$('story').getBoundingClientRect().top / $('stage').offsetHeight)));
function onScroll() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; const i = where(); if (ready && i !== step) show(i); }); }
function toFinder() { if (step === 3 && where() === 3) return; $('find').scrollIntoView({ behavior: 'auto' }); if (where() !== step) show(where()); }

// ---------- Finding ----------
// Moves the map to whatever the search and filters leave.
function aim(ms = 900) {
  const lit = listed(), r = $('r').value, l = nodes.filter(n => lit(n.d)); frame(3);
  let c = view('World');
  if (r !== 'World') c = view(r);
  else if (picked && lit(picked)) { const n = nodes.find(m => m.d === picked); c = { x: n.x, y: n.y, k: Math.max(now.k, kw * 5) };
    // Keep the dot in the part of the map that the card leaves open.
    const p = $('card'), mid = box.t + box.h * box.up; if (!p.hidden) W < 760 ? c.y += (mid - Math.max(box.t + 24, (box.t + H - p.offsetHeight) / 2)) / c.k : c.x += Math.min(p.offsetWidth, W / 3) / 2 / c.k; }
  else if ($('q').value.trim() === 'India') c = view('India');
  else if (l.length && l.length < nodes.length) { const b = [d3.min(l, n => n.x) - 14, d3.min(l, n => n.y) - 14, d3.max(l, n => n.x) + 14, d3.max(l, n => n.y) + 14], f = fit(b, 24); c = f.k < kw * 1.4 ? c : { ...f, k: Math.min(f.k, kw * 9) }; }
  go(c, lit, .1, ms); cv.classList.toggle('free', c.k > kw * 1.2);
}
const parts = d => d.country.split(' and ');
function find(q) {
  if (!q) return all; const nation = all.some(d => parts(d).some(p => p.toLowerCase() === q));
  return all.filter(d => nation ? parts(d).some(p => p.toLowerCase() === q) : [d.name, d.acronym, d.country, d.place].join(' ').toLowerCase().includes(q));
}
const NICK = { uk: 'united kingdom', britain: 'united kingdom', us: 'usa', 'united states': 'usa', america: 'usa', uae: 'united arab emirates' };
const query = () => { const q = $('q').value.trim().toLowerCase(); return NICK[q] || q; };
const plural = (n, w = 'study', s = 'studies') => `${fmt(n)} ${n === 1 ? w : s}`;
function filter(move = true) {
  const q = query(), f = $('f').value, r = $('r').value, a = $('a').value;
  const found = find(q).filter(d => [...need].every(l => d[l + '_people'] !== ''));
  shown = found.filter(d => inRegion(d, r) && inType(d, f) && inAccess(d, a));
  const tally = (l, f) => fmt(l.filter(d => counted(d) && (!f.endsWith('multi') || multi(d))).length);
  names2('r', v => tally(found.filter(d => inRegion(d, v) && inType(d, f) && inAccess(d, a)), f));
  names2('f', v => { const l = found.filter(d => inRegion(d, r) && inType(d, v) && inAccess(d, a)), p = l.filter(d => v === 'span' ? d.adult_range === 'planned' : v.endsWith('multi') && multiPlanned(d)).length; return tally(l, v) + (p ? ` + ${p} planned` : ''); });
  names2('a', v => { const l = found.filter(d => inRegion(d, r) && inType(d, f) && inAccess(d, v)); return v === 'not_published' ? `${l.length}, not counted` : tally(l, f); });
  document.querySelectorAll('[data-layer]').forEach(b => b.setAttribute('aria-pressed', String(need.has(b.dataset.layer))));
  $('clear').hidden = !q && f === 'all' && r === 'World' && a === 'any' && !need.size;
  document.querySelectorAll('[data-try]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.try === 'India' ? q === 'india' : b.dataset.try === 'aging' ? f === 'aging' : a === 'open')));
  const c = shown.filter(d => counted(d) && (!f.endsWith('multi') || multi(d))), shared = q && c.filter(d => parts(d).length > 1 && parts(d).some(p => p.toLowerCase() === q)).length, rest = shown.length - c.length;
  $('count').textContent = !shown.length ? 'Nothing matches. Try a country.' : shown.length === all.length ? 'Tap a dot. The hollow ones are left out of our count, and each says why.'
    : !c.length ? `${plural(rest)}, left out of our count. Tap to see why.` : `${plural(c.length - shared)}${shared ? `, ${shared} shared with another country` : ''}${rest ? `, and ${rest} left out of our count (hollow)` : ''}.`;
  if (picked && !shown.includes(picked)) close(); more = false; table(); if (move && step === 3) aim();
  document.dispatchEvent(new Event('cohortfilter'));
}
function names2(id, n) { for (const o of $(id).options) { o.dataset.name ??= o.textContent; o.textContent = `${o.dataset.name} (${n(o.value)})`; } }
function reset() { $('q').value = ''; $('f').value = 'all'; $('r').value = 'World'; $('a').value = 'any'; need.clear(); close(); filter(); }
function hits() {
  const q = query(), u = $('hits'); u.replaceChildren(); if (q.length < 2) { u.hidden = true; return; }
  const item = (t, s, f) => u.append(el('li', {}, el('button', { type: 'button', textContent: t, onclick: f }, el('span', { textContent: s }))));
  const lands = [...new Set(all.flatMap(parts))].filter(c => c.toLowerCase().startsWith(q) && !c.startsWith('Multi')).slice(0, 2);
  lands.forEach(c => item(c, plural(all.filter(d => counted(d) && d.country === c).length), () => { $('q').value = c; u.hidden = true; $('q').blur(); filter(); }));
  const score = d => { const a = label(d).toLowerCase(), n = d.name.toLowerCase(); return a === q ? 0 : a.startsWith(q) ? 1 : n.startsWith(q) ? 2 : a.includes(q) || n.includes(q) ? 3 : 4; };
  find(q).sort((a, b) => score(a) - score(b) || (b.enrolled || 0) - (a.enrolled || 0)).slice(0, 6 - lands.length).forEach(d => item(label(d), [d.acronym && d.acronym !== d.name ? d.name : '', d.country].filter(Boolean).join(', '), () => { u.hidden = true; $('q').blur(); reset(); pick(d, true); }));
  u.hidden = !u.children.length;
}
function table() {
  const size = d => d.enrolled === '' ? null : d.enrolled, by = sort.key === 'name' ? d => long(d).toLowerCase() : size;
  const rows = [...shown].sort((a, b) => { const x = by(a), y = by(b); if (x === null || y === null) return (x === null) - (y === null); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
  document.querySelectorAll('th[data-sort]').forEach(h => h.dataset.sort === sort.key ? h.setAttribute('aria-sort', sort.dir < 0 ? 'descending' : 'ascending') : h.removeAttribute('aria-sort'));
  const cut = more || rows.length <= 40 ? rows : rows.slice(0, 20);
  $('rows').replaceChildren(...cut.map(d => el('tr', {}, el('td', {}, el('button', { type: 'button', textContent: long(d), onclick: () => pick(d) }, el('span', { textContent: d.country + (counted(d) ? '. ' + did(d).join(', ') : open(d) ? '. Nothing published yet' : '. Not counted') }))), el('td', { className: 'n', textContent: d.enrolled === '' ? (open(d) ? '' : 'Unverified') : fmt(d.enrolled) }))));
  $('more').hidden = cut.length === rows.length; $('more').textContent = `Show all ${rows.length}`; $('empty').hidden = rows.length > 0;
  const c = $('q').value.trim(); $('tablehead').textContent = shown.length === all.length ? 'All studies' : 'Studies that match';
}
const did = d => LAYERS.filter(([l]) => d[l + '_people'] !== '').map(([, n], i) => i ? n.toLowerCase() : n);

// ---------- One study ----------
const link = u => web(u) ? el('a', { href: u, target: '_blank', rel: 'noopener', textContent: u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 60) }) : u;
const row = (t, ...v) => v.some(x => x != null && x !== '') ? [el('div', {}, el('dt', { textContent: t }), el('dd', {}, ...v))] : [];
const sub = t => el('span', { className: 'sub', textContent: t }), cap = t => t[0].toUpperCase() + t.slice(1);
let back = null;
function pick(d, move) {
  if (!d) return; picked = d; const c = $('card'); back ??= document.activeElement;
  const pub = LAYERS.filter(([l]) => d[l + '_people'] !== ''), dl = el('dl', { className: 'big' });
  if (!counted(d)) dl.append(...row(open(d) ? 'Listed, not counted' : 'Not counted with the rest', `${d.reason}.`));
  dl.append(...row('People', d.enrolled !== '' ? fmt(d.enrolled) : d.target !== '' ? `${fmt(d.target)} planned` : open(d) ? 'No total published' : 'We could not confirm a total', d.enrolled !== '' && d.enrolled_check !== 'read at the source' ? sub(`Unverified: ${d.enrolled_check}`) : ''),
    ...row(pub.length ? 'What it measured' : 'What it plans to measure', pub.length ? cap(pub.map(p => p[1].toLowerCase()).join(', ')) : d.layers_planned ? cap(LAYERS.filter(l => d.layers_planned.includes(l[0])).map(l => l[1].toLowerCase()).join(', ')) : 'Nothing published yet'),
    ...row('Can you use the data?', ACCESS[d.access], d.access_route ? el('span', { className: 'sub' }, d.access === 'open' ? 'For the rest: ' : 'Ask through ', d.access_url ? el('a', { href: d.access_url, target: '_blank', rel: 'noopener', textContent: d.access_route }) : d.access_route) : ''));
  const src = d.sources.split(' ').filter(web), copy = el('button', { type: 'button', textContent: 'Copy link' });
  copy.onclick = () => navigator.clipboard.writeText((window.SHARE || location.href.replace(/#.*/, '')) + '#study-' + d.id).then(() => copy.textContent = 'Copied', () => copy.textContent = 'Copy it from the address bar');
  const h = el('h3', { id: 'cardname', tabIndex: -1, textContent: label(d) });
  c.replaceChildren(h, el('p', { className: 'where', textContent: [d.acronym && d.acronym !== d.name ? d.name : '', [d.place, d.country].filter((x, i, l) => x && l.indexOf(x) === i).join(', ')].filter(Boolean).join('. ') }),
    el('button', { type: 'button', className: 'x', ariaLabel: 'Close', textContent: '\u00d7', onclick: close }), dl,
    el('p', { className: 'acts' }, src[0] ? el('a', { href: src[0], target: '_blank', rel: 'noopener', textContent: 'Read the source' }) : '', copy), el('details', {}, el('summary', { textContent: 'More details' }), full(d)));
  c.hidden = false; c.scrollTop = 0; h.focus({ preventScroll: true });
  try { history.replaceState(null, '', '#study-' + d.id); } catch {}
  const n = nodes.find(m => m.d === d), hid = step === 3 && where() === 3 && n && (W < 760 ? n.sy > H - c.offsetHeight - 20 : n.sx > W - c.offsetWidth - 20);
  if (move) { toFinder(); aim(); } else if (hid && !anim) aim(500); else if (!anim) draw();
}
function close() { if (!picked) return; const n = nodes.find(m => m.d === picked); picked = null; $('card').hidden = true; try { history.replaceState(null, '', location.pathname + location.search); } catch {} back?.focus?.({ preventScroll: true }); back = null; if (step === 3 && W < 760 && n && now.k > kw * 3) go({ x: n.x, y: n.y, k: now.k }, listed(), .1, 400); else if (!anim) draw(); }
function full(d) {
  const dl = el('dl'), pub = LAYERS.filter(([l]) => d[l + '_people'] !== ''), of = l => LAYERS.find(x => x[0] === l)[2];
  dl.append(...row('People enrolled', d.enrolled === '' ? '' : fmt(d.enrolled) + (d.enrolled_as_of ? ` (as of ${d.enrolled_as_of})` : '')), ...row('Planned enrollment', d.target === '' ? '' : fmt(d.target), d.target_note ? sub(d.target_note) : ''),
    ...row('Published omics', pub.map(([l, , n]) => `${n} ${typeof d[l + '_people'] === 'number' ? fmt(d[l + '_people']) : '(people not stated)'}`).join(', ')),
    ...row('Counted, but unclear', d.who_unclear ? cap(d.who_unclear) + '.' : ''), ...row('Sampled before diagnosis', d.before_diagnosis ? `${cap(d.before_diagnosis)}. Some later had the illness or outcome that the study looked at.` : ''),
    ...row('Patient samples, not counted', ...d.patient_samples.map(o => el('span', { className: 'set' }, `${of(o.layer)}, ${o.people ? fmt(o.people) + ' people' : 'number not stated'}: `, link(o.url), ...o.open.flatMap(x => [', free to download at ', el('a', { href: x.url, target: '_blank', rel: 'noopener', textContent: x.name })]), sub(cap(o.contents))))),
    ...row('Planned, not published', d.layers_planned), ...row('Aging study', d.aging_study === 'yes' ? 'Yes' : ''), ...row('Ages', d.age_min === '' ? '' : d.age_max === '' ? `${d.age_min} and over` : `${d.age_min} to ${d.age_max}`),
    ...(d.omics_ages || span(d) ? row('Ages with omics', d.omics_ages ? `${d.omics_ages}, ${d.omics_ages_layer}${d.omics_ages_people === '' ? '' : ` (${fmt(d.omics_ages_people)} people)`}` : 'None yet', d.omics_ages_note ? sub(d.omics_ages_note) : '', d.omics_ages_source ? el('span', { className: 'sub' }, link(d.omics_ages_source)) : '') : []),
    ...row('Visits', d.visits === 'repeated' ? 'Repeated' : d.visits === 'single' ? 'One' : ''), ...row('Data access', d.access_details),
    ...row('Free to download', ...d.open_data.map(o => el('span', { className: 'set' }, `${of(o.layer)}${o.people ? `, ${fmt(o.people)} people` : ''}: `, el('a', { href: o.url, target: '_blank', rel: 'noopener', textContent: `${o.repository} ${o.accession}`.slice(0, 70) }), sub(o.contents + (o.terms === 'free download' || !o.terms ? '' : `. Needs a ${o.terms}`))))),
    ...row('Who can apply', d.access_who), ...row('Cost', d.access_cost), ...row('Where it can be used', d.access_where), ...row('Free summary data', d.access_free_summary), ...row('Access read at', d.access_source ? link(d.access_source) : ''));
  const s = el('span'); d.sources.split(' ').filter(web).forEach((u, i) => s.append(i ? ', ' : '', link(u)));
  dl.append(...row('Sources', s), ...row('Checked', d.checked), ...row('Something wrong?', el('a', { href: REPORT + encodeURIComponent('Correction: ' + label(d)), target: '_blank', rel: 'noopener', textContent: 'Report a correction' })));
  return dl;
}

// ---------- Hands on the map ----------
zoomer = d3.zoom().filter(e => step === 3 && !anim && (e.type === 'wheel' ? e.ctrlKey || e.metaKey : e.touches && e.touches.length < 2 ? now.k > kw * 1.2 : !e.button))
  .on('zoom', e => { if (!e.sourceEvent) return; const t = e.transform; now = { k: t.k, x: (W / 2 - t.x) / t.k, y: (box.t + box.h * (box.up ?? .5) - t.y) / t.k }; draw(); })
  .on('end', e => { if (!e.sourceEvent) return; cv.classList.toggle('free', now.k > kw * 1.2); if (Math.abs(now.k / (end.k || 1) - 1) > .02) go({ ...now }, listed(), .1, 260); });
const end = {}; zoomer.on('start', () => { end.k = now.k; });
function by(f, x = W / 2, y = null) { // zooms about a point on screen, or the middle; a second press adds to the first
  const b = anim ? goal : now, mid = box.t + box.h * box.up, k = Math.max(kw, Math.min(kw * 60, b.k * f)), u = x - W / 2, v = (y ?? mid) - mid;
  const c = k === kw ? view('World') : { k, x: b.x + u / b.k - u / k, y: b.y + v / b.k - v / k }; go(c, listed(), .1, 420); cv.classList.toggle('free', k > kw * 1.2);
}
function tap(e) {
  if (step === 0 || anim) return; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const near = nodes.filter(n => n.a > .9).map(n => [Math.hypot(n.sx - x, n.sy - y), n]).filter(p => p[0] < 26).sort((p, q) => p[0] - q[0]);
  if (!near.length) return close();
  // A finger covers a crowd: go closer first. On one clear dot, open it.
  if (step === 3 && e.pointerType !== 'mouse' && near.length > 3 && now.k < kw * 25 && near[1][0] - near[0][0] < 7) return by(3, x, y);
  pick(near[0][1].d);
}
function size() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight; if (!w || (w === W && Math.abs(h - H) < 2)) return;
  W = w; H = h; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
  if (!land) return; show(where(), 0); zoomer.extent([[0, 0], [W, H]]).scaleExtent([kw, kw * 60]).translateExtent([[-440, -260], [440, 260]]);
}
const get = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
// d3 wants clockwise outer rings; the boundary files follow the GeoJSON standard, so turn them round.
function wind(f) { const g = f.geometry; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(c => { if (d3.geoArea({ type: 'Polygon', coordinates: c }) > 2 * Math.PI) c.forEach(r => r.reverse()); }); return f; }
Promise.all([get('data/cohorts.json'), get('boundaries/world.topojson'), document.fonts?.ready]).then(([c, m]) => {
  all = shown = c;
  const f = topojson.feature(m, m.objects.countries).features.map(wind), path = d3.geoPath(proj), shape = l => { const p = new Path2D(); l.forEach(g => p.addPath(new Path2D(path(g)))); return p; };
  land = shape(f.filter(g => !['Antarctica', 'India'].includes(g.properties.name))); india = shape(f.filter(g => g.properties.name === 'India'));
  nodes = all.filter(d => d.lat !== '').map(d => { const [x, y] = proj([+d.lon, +d.lat]); return { d, x, y, o: [0, 0], a: 0, sx: -99, sy: -99 }; });
  W = 0; size(); ready = true; d3.select(cv).call(zoomer).on('dblclick.zoom', null); filter(false); table();
  let t; $('q').oninput = () => { hits(); clearTimeout(t); t = setTimeout(filter, 260); }; $('q').onkeydown = e => { if (e.key === 'Enter') { $('hits').hidden = true; $('q').blur(); filter(); } if (e.key === 'Escape') $('hits').hidden = true; };
  $('q').onfocus = () => { toFinder(); $('filters').hidden = true; $('filt').setAttribute('aria-expanded', 'false'); hits(); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.search')) $('hits').hidden = true; });
  ['r', 'f', 'a'].forEach(i => { $(i).onchange = () => filter(); });
  document.querySelectorAll('[data-layer]').forEach(b => { b.onclick = () => { const l = b.dataset.layer; need.has(l) ? need.delete(l) : need.add(l); filter(); }; });
  document.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => { const on = b.getAttribute('aria-pressed') === 'true', t = b.dataset.try; $('filters').hidden = true; $('filt').setAttribute('aria-expanded', 'false'); reset(); if (on) return; if (t === 'India') $('q').value = 'India'; if (t === 'aging') $('f').value = 'aging'; if (t === 'open') $('a').value = 'open'; filter(); }; });
  const panel = on => { $('filters').hidden = !on; $('filt').setAttribute('aria-expanded', String(on)); if (!on) aim(); };
  $('filt').onclick = () => panel($('filters').hidden); $('done').onclick = () => panel(false); $('clear').onclick = reset;
  $('in').onclick = () => by(2); $('out').onclick = () => by(.5); $('reset').onclick = () => { go(view('World'), listed(), .1, 700); cv.classList.remove('free'); };
  $('more').onclick = () => { more = true; table(); }; cv.onclick = tap; $('skip').onclick = e => { e.preventDefault(); toFinder(); };
  document.querySelectorAll('th[data-sort] button').forEach(b => { b.onclick = () => { const k = b.parentNode.dataset.sort; sort = { key: k, dir: sort.key === k ? -sort.dir : k === 'name' ? 1 : -1 }; table(); }; });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); addEventListener('scroll', onScroll, { passive: true });
  const route = () => { const id = (location.hash.match(/^#study-(\w+)$/) || [])[1], d = id && all.find(x => x.id === id); if (d && d !== picked) pick(d, true); };
  addEventListener('hashchange', route); new ResizeObserver(size).observe($('stage')); route();
}).catch(e => { console.error(e); $('count').textContent = 'The map did not load. Reload the page, or open the data files listed below.'; });
}
