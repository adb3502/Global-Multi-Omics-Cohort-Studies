// Draws the population chart on index.html from data/countries.json.
{
const $ = id => document.getElementById(id), svg = d3.select('#quad'), fmt = n => Math.round(n).toLocaleString('en-US');
const SHORT = { 'United Kingdom': 'UK', 'United Arab Emirates': 'UAE' };
const BIG = 50e6; // splits smaller from larger populations
const CUT = { all: 1e5, multi: 1e5, aging: 1e4 }; // splits fewer from more people measured
const pop = n => n >= 1e9 ? `${(n / 1e9).toFixed(2)} billion` : `${n >= 1e7 ? Math.round(n / 1e6) : (n / 1e6).toFixed(1)} million`;
const tick = n => n >= 1e9 ? `${n / 1e9}B` : n >= 1e6 ? `${n / 1e6}M` : n >= 1e3 ? `${n / 1e3}k` : `${n}`;
const per = n => n >= 10 ? fmt(n) : n.toFixed(1);
let data, picked = null, pts = [];
function draw() {
  const W = $('quad').clientWidth || 600, H = Math.round(Math.max(380, Math.min(560, W * .72))), m = { l: 44, r: 14, t: 24, b: 46 };
  const area = $('r').value, set = $('cs').value, rate = $('cy').value === 'rate';
  const rows = data.countries.filter(c => c[set].people > 0).map(c => ({ ...c, n: c[set].people, rate: c[set].people / c.population * 1e6 }));
  const val = d => rate ? d.rate : d.n, avg = d3.sum(rows, d => d.n) / data.world * 1e6, cut = rate ? avg : CUT[set];
  const x = d3.scaleLog([1.5e5, 2.2e9], [m.l, W - m.r]);
  const y = d3.scaleLog([d3.min(rows, val) / 1.8, d3.max(rows, val) * 1.8], [H - m.b, m.t]);
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).selectAll('*').remove();
  const line = (c, x1, y1, x2, y2) => svg.append('line').attr('class', c).attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2);
  const text = (c, X, Y, t, a = 'start') => svg.append('text').attr('class', c).attr('x', X).attr('y', Y).attr('text-anchor', a).text(t);
  d3.range(0, 8).map(e => 10 ** e).filter(v => v >= y.domain()[0] && v <= y.domain()[1]).forEach(v => { line('qx', m.l, y(v), W - m.r, y(v)); text('qt', m.l - 6, y(v) + 4, tick(v), 'end'); });
  [1e6, 1e7, 1e8, 1e9].forEach(v => { line('qx', x(v), m.t, x(v), H - m.b); text('qt', x(v), H - m.b + 17, tick(v), 'middle'); });
  line('ql', x(BIG), m.t, x(BIG), H - m.b); line('ql', m.l, y(cut), W - m.r, y(cut));
  text('qa', 0, 13, rate ? 'People measured per million residents' : 'People measured'); text('qa', W - m.r, H - 8, 'Population', 'end');
  const taken = [], hit = b => taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
  const hi = rate ? 'above average' : 'many measured', lo = rate ? 'below average' : 'few measured';
  [[m.l + 6, m.t + 14, 'Smaller,', hi, 'start'], [W - m.r - 4, m.t + 14, 'Larger,', hi, 'end'], [m.l + 6, H - m.b - 24, 'Smaller,', lo, 'start'], [W - m.r - 4, H - m.b - 24, 'Larger,', lo, 'end']].forEach(([X, Y, a, b, s]) => {
    text('qq', X, Y, a, s); text('qq', X, Y + 16, b, s); const w = b.length * 7.4; taken.push(s === 'start' ? [X, Y - 12, X + w, Y + 20] : [X - w, Y - 12, X, Y + 20]); });
  pts = rows.map(d => ({ d, x: x(d.population), y: y(val(d)) }));
  const R = W < 500 ? 4.5 : 5.5;
  pts.forEach(p => taken.push([p.x - R, p.y - R, p.x + R, p.y + R]));
  pts.sort((a, b) => (a.d.region === area) - (b.d.region === area));
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', p => 'cd' + (p.d.region === area ? ' sa' : '')).attr('cx', p => p.x).attr('cy', p => p.y).attr('r', R);
  // The picked region is named first, then the most populous; a name that would cover something is left off.
  [...pts].sort((a, b) => (b.d.region === area) - (a.d.region === area) || b.d.population - a.d.population).forEach(p => {
    const t = SHORT[p.d.country] || p.d.country, w = t.length * 6.9 + 2;
    for (const [dx, dy, a] of [[R + 3, 4, 'start'], [-R - 3, 4, 'end'], [0, -R - 4, 'middle'], [0, R + 13, 'middle']]) {
      const X = p.x + dx, Y = p.y + dy, l = a === 'start' ? X : a === 'end' ? X - w : X - w / 2, b = [l, Y - 11, l + w, Y + 3];
      if (l < m.l || l + w > W || Y < m.t || Y > H - m.b || hit(b)) continue;
      taken.push(b); text('lab', X, Y, t, a); break;
    }
  });
  $('quadkey').hidden = area === 'World'; $('quadarea').textContent = area; $('cr').value = area;
  const cur = picked && pts.find(p => p.d.country === picked);
  if (cur) svg.append('circle').attr('class', 'sel').attr('cx', cur.x).attr('cy', cur.y).attr('r', R + 4);
  $('quadinfo').textContent = cur ? `${cur.d.country}: ${pop(cur.d.population)} people, ${fmt(cur.d.n)} measured in ${cur.d[set].cohorts} ${cur.d[set].cohorts === 1 ? 'cohort' : 'cohorts'}, or ${per(cur.d.rate)} per million. Largest: ${cur.d[set].top.join(', ')}.` : 'Tap a dot to see its numbers and largest cohorts.';
  if (cur) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'List its cohorts'; b.className = 'go';
    b.onclick = () => { $('r').value = 'World'; $('a').value = 'any'; $('f').value = set; $('q').value = cur.d.country; $('r').onchange(); $('tablehead').scrollIntoView({ block: 'start' }); };
    $('quadinfo').append(document.createElement('br'), b);
  }
  const none = data.countries.filter(c => c.population >= BIG && !c[set].people).map(c => c.country);
  $('quadnote').textContent = `The upright line is at 50 million people. The level line is ${rate ? `the world average, ${fmt(avg)} per million` : `at ${fmt(cut)} people measured`}. Both scales go up in steps of ten. Countries over 50 million with nothing to plot in this view: ${none.join(', ')}. EPIC, which covers ten European countries, and five cohorts that don't state a number are left out. Population: World Bank, 2025; Taiwan, Ministry of the Interior, end of 2025.`;
  const body = $('quadrows'); body.replaceChildren(...rows.sort((a, b) => b.population - a.population).map(d => { const tr = document.createElement('tr'); [d.country, fmt(d.population), fmt(d.n), per(d.rate)].forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (i) td.className = 'n'; tr.append(td); }); return tr; }));
}
fetch('data/countries.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  data = d; draw(); $('cs').onchange = draw; $('cy').onchange = draw;
  $('cr').onchange = () => { $('r').value = $('cr').value; $('r').onchange(); };
  document.addEventListener('cohortfilter', draw);
  const near = e => { const [X, Y] = d3.pointer(e, $('quad')); const p = d3.least(pts, p => Math.hypot(p.x - X, p.y - Y)); return p && Math.hypot(p.x - X, p.y - Y) < 28 ? p.d.country : null; };
  $('quad').onclick = e => { picked = near(e); draw(); };
  $('quad').onpointermove = e => { if (e.pointerType !== 'mouse') return; const n = near(e); if (n && n !== picked) { picked = n; draw(); } };
  let w = 0; new ResizeObserver(() => { const n = $('quad').clientWidth; if (n !== w) { w = n; draw(); } }).observe($('quad'));
}).catch(() => { $('quadinfo').textContent = 'The country data did not load. Reload the page, or open the countries file listed below.'; });
}
