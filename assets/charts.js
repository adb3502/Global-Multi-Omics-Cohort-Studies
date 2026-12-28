// The Charts tab. Every figure uses the studies that the filters leave in n.
{
const { LAYERS, KEYS, DESIGN, published, country } = StudyFilter, $ = id => document.getElementById(id), SHORT = { 'United Kingdom': 'UK', 'United Arab Emirates': 'UAE' };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const RAMP = ['#d3deff', '#9ab1ff', '#7894ff', '#5475f5', '#2f54d8', '#1d399b']; let D = null, chosen = null, pts = [], stale = true;
const list = () => document.querySelector('[data-tab=list]').click();
function draw() {
  if (!D || $('charts').hidden) return; stale = false; const { S, got, tot, run, pop, set, INDIA, fmt } = D;
  // Like the n in a menu, a figure that sets a filter leaves that filter itself out.
  const both = r => `n=${r.n.length}${r.open.length ? ` + ${r.open.length} unpublished` : ''}`;
  // Solid: published. Outlined: studies matched with unpublished layers.
  const bars = (id, items, key, head) => {
    const l = items.map(([k, t, say]) => ({ k, t, say, r: run({ ...S, [key]: k }) })), top = d3.max(l, x => x.r.n.length + x.r.open.length) || 1; $(head).textContent = both(run({ ...S, [key]: 'any' }));
    $(id).replaceChildren(...l.map(({ k, t, say, r }) => { const a = el('span'), o = el('span', { className: 'o' }); a.style.width = r.n.length / top * 100 + '%'; o.style.width = r.open.length / top * 100 + '%'; o.hidden = !r.open.length; const on = S[key] === k, b = el('button', { type: 'button', ariaLabel: `${say}, ${both(r)}`, onclick: () => set({ [key]: on ? 'any' : k }) }, t, el('div', {}, a, o), el('div', { className: 'v' }, String(r.n.length), r.open.length ? el('i', { textContent: ` +${r.open.length}` }) : '')); b.setAttribute('aria-pressed', on); return b; }));
  };
  bars('f1', [1, 2, 3, 4, 5, 6].map(k => ['eq' + k, String(k), `${k} layer${k > 1 ? 's' : ''}`]), 'num', 'f1n');
  bars('f5', Object.entries(DESIGN).map(([k, t]) => [k, t, t]), 'design', 'f5n');
  const free = run({ ...S, layers: [] }), pairs = free.n, most = d3.max(LAYERS, ([a]) => pairs.filter(d => published(d, S.min).includes(a)).length) || 1; $('f2n').textContent = both(free);
  $('f2').replaceChildren(el('thead', {}, el('tr', {}, el('th'), ...LAYERS.map(l => el('th', { textContent: l[1], title: l[2] })))), el('tbody', {}, ...LAYERS.map(([a, , an], i) => el('tr', {}, el('th', { textContent: an }), ...LAYERS.map(([b, , bn], j) => {
    if (j > i) return el('td', { className: 'none' }); const want = i === j ? [a] : KEYS.filter(k => k === a || k === b), r = run({ ...S, layers: want, mode: 'all' }), c = r.n.length, step = c ? Math.min(5, Math.ceil(c / most * 5)) : 0;
    const x = el('button', { type: 'button', ariaLabel: `${i === j ? an : `${an} and ${bn}`}: ${both(r)}`, title: i === j ? an : `${bn} and ${an}`, onclick: () => { set({ layers: want, mode: 'all' }); } }, String(c), r.open.length ? el('i', { textContent: `+${r.open.length}` }) : ''); x.style.background = c ? RAMP[step] : '#f8f2e6'; x.style.color = step > 3 ? '#fff' : '#171717'; x.className = S.layers.length === want.length && want.every(l => S.layers.includes(l)) && (S.mode === 'all' || want.length === 1) ? 'on' : ''; return el('td', {}, x);
  })))));
  const home = d => INDIA ? d.state : country(d), extra = d3.rollup(got.open.filter(home), l => l.length, home), none = [...extra.keys()].filter(c => !tot.by.has(c)).map(c => [c, { studies: 0, people: 0, stated: 0 }]);
  const rows = [...tot.by, ...none].map(([c, a]) => ({ c, ...a, open: extra.get(c) || 0, pop: pop.get(c), rate: a.stated && pop.get(c) ? a.people / pop.get(c) * 1e6 : null })).sort((a, b) => b.studies - a.studies || b.people - a.people || b.open - a.open);
  const per = r => r === null ? '\u2013' : r >= 10 ? fmt(r) : r.toFixed(1); $('f4n').textContent = `${both({ n: { length: got.n.length - tot.nowhere }, open: got.open.filter(home) })}`;
  $('f4').tBodies[0].replaceChildren(...rows.map(r => el('tr', { onclick: () => { set({ place: (INDIA ? 's:' : 'c:') + r.c, q: '' }); list(); } }, el('td', {}, el('button', { type: 'button', textContent: r.c })), el('td', { className: 'n', }, fmt(r.studies), r.open ? el('i', { textContent: ` +${r.open}` }) : ''), ...(INDIA ? [] : [el('td', { className: 'n', textContent: r.stated ? fmt(r.people) : 'not stated' }), el('td', { className: 'n', textContent: per(r.rate) })]))));
  if (!INDIA) scatter(rows.filter(r => r.people > 0 && r.pop), S, fmt, per);
}
function scatter(rows, S, fmt, per) {
  const svg = d3.select('#quad'), W = $('quad').clientWidth || 340, H = Math.round(Math.max(300, Math.min(460, W * .8))), m = { l: 40, r: 10, t: 22, b: 40 }, rate = $('cy').value === 'rate', val = d => rate ? d.rate : d.people;
  const tick = n => n >= 1e9 ? `${n / 1e9}B` : n >= 1e6 ? `${n / 1e6}M` : n >= 1e3 ? `${n / 1e3}k` : `${n}`; svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).selectAll('*').remove(); $('f3n').textContent = `n=${d3.sum(rows, r => r.stated)}, ${rows.length} ${rows.length === 1 ? 'country' : 'countries'}`; pts = []; if (!rows.length) return $('quadinfo').textContent = 'n = 0';
  const x = d3.scaleLog([1.5e5, 2.2e9], [m.l, W - m.r]), y = d3.scaleLog([d3.min(rows, val) / 1.8, d3.max(rows, val) * 1.8], [H - m.b, m.t]);
  const seg = (x1, y1, x2, y2) => svg.append('line').attr('class', 'qx').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2), text = (c, X, Y, t, a = 'start') => svg.append('text').attr('class', c).attr('x', X).attr('y', Y).attr('text-anchor', a).text(t);
  d3.range(-1, 8).map(e => 10 ** e).filter(v => v >= y.domain()[0] && v <= y.domain()[1]).forEach(v => { seg(m.l, y(v), W - m.r, y(v)); text('qt', m.l - 5, y(v) + 4, tick(v), 'end'); }); [1e6, 1e7, 1e8, 1e9].forEach(v => { seg(x(v), m.t, x(v), H - m.b); text('qt', x(v), H - m.b + 15, tick(v), 'middle'); });
  text('qa', 0, 12, rate ? 'Participants with omics data per million population (log scale)' : 'Participants with omics data (log scale)'); text('qa', W - m.r, H - 6, 'Population, 2025 (log scale)', 'end');
  const r = W < 500 ? 4.5 : 5, taken = []; pts = rows.map(d => ({ d, x: x(d.pop), y: y(val(d)) })); pts.forEach(p => taken.push([p.x - r, p.y - r, p.x + r, p.y + r])); svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'cd').attr('cx', p => p.x).attr('cy', p => p.y).attr('r', r);
  const hit = b => taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]), first = c => c === 'India' || S.place === 'c:' + c;
  [...pts].sort((a, b) => first(b.d.c) - first(a.d.c) || b.d.pop - a.d.pop).forEach(p => { const t = SHORT[p.d.c] || p.d.c, w = t.length * 6.5 + 2; for (const [dx, dy, a] of [[r + 3, 4, 'start'], [-r - 3, 4, 'end'], [0, -r - 4, 'middle'], [0, r + 12, 'middle']]) { const X = p.x + dx, Y = p.y + dy, l = a === 'start' ? X : a === 'end' ? X - w : X - w / 2, b = [l, Y - 11, l + w, Y + 3]; if (l < m.l || l + w > W || Y < m.t || Y > H - m.b || hit(b)) continue; taken.push(b); text('lab', X, Y, t, a); break; } });
  const q = pts.find(p => p.d.c === chosen); if (q) svg.append('circle').attr('class', 'sel').attr('cx', q.x).attr('cy', q.y).attr('r', r + 4);
  $('quadinfo').textContent = q ? `${chosen}: population ${fmt(q.d.pop)}; n=${q.d.studies}; ${fmt(q.d.people)} participants with omics data; ${per(q.d.rate)} per million population` : '';
}
document.addEventListener('studies', e => { D = e.detail; draw(); }); document.addEventListener('tab', draw);
if ($('cy')) { $('cy').onchange = draw; $('quad').onclick = e => { const [X, Y] = d3.pointer(e, $('quad')), p = d3.least(pts, p => Math.hypot(p.x - X, p.y - Y)); chosen = p && Math.hypot(p.x - X, p.y - Y) < 28 ? p.d.c : null; draw(); }; let w = 0; new ResizeObserver(() => { const n = $('quad').clientWidth; if (n && n !== w) { w = n; draw(); } }).observe($('quad')); }
}
