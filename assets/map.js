// Draws the world map (index.html) and the India map (india.html) from the files in /data.
{
const INDIA = document.body.dataset.page === 'india';
const LAYERS = [['genomics','G','Genomics'],['epigenomics','E','Epigenomics'],['transcriptomics','T','Transcriptomics'],['proteomics','P','Proteomics'],['metabolomics','M','Metabolomics'],['microbiome','B','Microbiome']];
const REPORT = 'https://github.com/adb3502/Global-Multi-Omics-Cohort-Studies/issues/new?template=correction.yml&title=';
const fmt = n => Number(n).toLocaleString('en-US');
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null && k !== '')); return e; };
const kind = d => d.scope ? 'age' : d.category === 'counted' ? 'full' : d.category.startsWith('counted sep') ? 'ring' : 'open';
const band = d => d.layers_published >= 4 ? 'l4' : d.layers_published >= 2 ? 'l2' : d.layers_published === 1 ? 'l1' : '';
const multi = d => d.layers_100_plus >= 2;
// Under two published layers now, two or more once the planned ones are out.
const multiPlanned = d => !multi(d) && d.layers_100_plus + d.layers_planned.split(', ').filter(Boolean).length >= 2;
// Omics from people aged 30 or younger to 80 or older, or a study built to cover that range.
const span = d => d.adult_range === 'yes' || d.adult_range === 'planned';
const ACCESS = { open: 'Some data open', request: 'On request', not_published: 'Not published yet', not_available: 'Not available', not_stated: 'No statement found' };
const people = d => d.scope ? d.people : d.enrolled;
const web = u => /^https?:\/\//.test(u);
let all = [], wider = [], shown = [], picked = [], more = false, opened = null, sort = { key: 'people', dir: -1 };
const need = new Set(); // omics layers a cohort must have published to be listed

const svg = d3.select('#map'), g = svg.append('g'), landG = g.append('g'), dotG = svg.append('g');
const proj = INDIA ? d3.geoMercator() : d3.geoEqualEarth();
const path = d3.geoPath(proj);
let W = 0, H = 0, T = d3.zoomIdentity, land = [];
const small = () => INDIA ? 1 : Math.max(.6, Math.min(1, W / 900)); // smaller dots on a phone
const radius = d => small() * mark(d);
const mark = d => people(d) === '' ? 5 : Math.max(INDIA ? 4.5 : 3.2, Math.min(19, Math.sqrt(people(d)) / (INDIA ? 18 : 55)));
const at = d => T.apply(proj([+d.lon, +d.lat]));

const zoom = d3.zoom().scaleExtent([1, INDIA ? 12 : 40])
  .filter(e => { if (e.type === 'wheel') return e.ctrlKey || e.metaKey || T.k > 1; if (e.touches && e.touches.length < 2) return T.k > 1; return !e.button; })
  .on('zoom', e => { T = e.transform; $('map').classList.toggle('in', T.k > 1); place(); });
svg.call(zoom).on('dblclick.zoom', null);

function size() {
  const w = $('stage').clientWidth; if (!w || w === W) return;
  W = w; H = INDIA ? Math.min(660, Math.max(430, w * 1.08)) : Math.max(220, Math.min(600, w * .5));
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  zoom.extent([[0, 0], [W, H]]).translateExtent([[0, 0], [W, H]]);
  if (INDIA) proj.fitExtent([[14, 14], [W - 14, H - 14]], { type: 'FeatureCollection', features: land });
  else proj.fitExtent([[2, 6], [W - 2, H - 6]], { type: 'MultiPoint', coordinates: [[-168, 30], [179, 30], [0, 78], [0, -54]] });
  landG.selectAll('path').data(land).join('path').attr('class', 'land').attr('d', path);
  svg.call(zoom.transform, d3.zoomIdentity);
}
// Marks that crowd one spot are pushed apart a little so each can be tapped.
function place() {
  landG.attr('transform', T);
  const pts = shown.filter(d => d.lat !== '').map(d => { const [x, y] = at(d); return { d, x, y, r: radius(d) * Math.min(1.7, Math.pow(T.k, .22)) }; }).sort((a, b) => b.r - a.r);
  if (INDIA || T.k > 3) {
    const near = pts.filter(p => p.x > -30 && p.x < W + 30 && p.y > -30 && p.y < H + 30);
    near.forEach(p => { p.x0 = p.x; p.y0 = p.y; });
    d3.forceSimulation(near).force('x', d3.forceX(p => p.x0).strength(.12)).force('y', d3.forceY(p => p.y0).strength(.12)).force('c', d3.forceCollide(p => p.r + 1.5).iterations(3)).stop().tick(70);
  } else for (const s of d3.group(pts, p => p.d.lat + ',' + p.d.lon).values()) if (s.length > 1) s.forEach((p, i) => { const a = i * 2.4, q = 4 * Math.sqrt(i); p.x += Math.cos(a) * q; p.y += Math.sin(a) * q; });
  place.pts = pts;
  dotG.selectAll('.dot').data(pts, p => p.d.id).join('path')
    .attr('class', p => `dot ${kind(p.d)} ${band(p.d)}`)
    .attr('d', p => kind(p.d) === 'age' ? `M${-p.r * .89},${-p.r * .89}h${p.r * 1.78}v${p.r * 1.78}h${-p.r * 1.78}z` : `M${-p.r},0a${p.r},${p.r} 0 1,0 ${p.r * 2},0a${p.r},${p.r} 0 1,0 ${-p.r * 2},0`)
    .attr('transform', p => `translate(${p.x},${p.y})`).order();
  dotG.selectAll('.pip').data(pts.filter(p => people(p.d) === '' && kind(p.d) !== 'open'), p => p.d.id).join('circle').attr('class', 'pip').attr('r', 1.7).attr('cx', p => p.x).attr('cy', p => p.y);
  dotG.selectAll('.sel').data(pts.filter(p => picked.length === 1 && picked[0].id === p.d.id)).join('circle').attr('class', 'sel').attr('r', p => p.r + 4).attr('cx', p => p.x).attr('cy', p => p.y);
  const named = INDIA ? pts : T.k > 5 ? pts : pts.filter(p => p.r > 1e9), used = [];
  const labs = [];
  for (const p of named) {
    const t = p.d.acronym || p.d.name, w = t.length * 6.9, right = p.x + p.r + 5 + w < W;
    const b = { t, x: right ? p.x + p.r + 5 : p.x - p.r - 5 - w, y: p.y + 4, w, id: p.d.id };
    if (t.length > 26 || p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue;
    if (used.some(u => b.x < u.x + u.w && u.x < b.x + b.w && Math.abs(b.y - u.y) < 14)) continue;
    if (pts.some(o => o !== p && o.x + o.r > b.x && o.x - o.r < b.x + w && Math.abs(o.y - p.y) < o.r + 6)) continue;
    used.push(b); labs.push(b);
  }
  dotG.selectAll('.lab').data(labs, b => b.id).join('text').attr('class', 'lab').attr('x', b => b.x).attr('y', b => b.y).text(b => b.t);
}
svg.on('click', e => {
  const [x, y] = d3.pointer(e, svg.node());
  const hit = (place.pts || []).map(p => ({ p, q: Math.hypot(p.x - x, p.y - y) - p.r })).filter(h => h.q < 9).sort((a, b) => a.q - b.q).map(h => h.p.d);
  if (hit.length) { const on = hit.filter(d => { const p = place.pts.find(q => q.d === d); return Math.hypot(p.x - x, p.y - y) <= p.r + 1; }); pick(on.length ? on : hit.slice(0, 1)); }
});

function go(d) {
  if (d.lat === '') return;
  const [x, y] = proj([+d.lon, +d.lat]), s = Math.max(T.k, INDIA ? 1 : 4);
  if (s === 1) return;
  svg.transition().duration(matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 500).call(zoom.transform, d3.zoomIdentity.translate(W / 2 - x * s, H / 2 - y * s).scale(s));
}
const VIEW = { 'World': null, 'North America': [[-128, 22], [-62, 56]], 'Latin America': [[-108, -38], [-36, 26]], 'Europe': [[-23, 36], [36, 67]], 'Africa': [[-16, -35], [48, 34]], 'Middle East': [[30, 13], [62, 42]], 'South Asia': [[62, 6], [96, 36]], 'East Asia': [[96, 20], [145, 46]], 'Southeast Asia': [[93, -10], [126, 21]], 'Oceania': [[112, -45], [179, -10]] };
function region(name) {
  let t = d3.zoomIdentity;
  if (VIEW[name]) {
    const [[a, b], [c, d]] = VIEW[name], p = [[a, b], [c, b], [a, d], [c, d]].map(proj), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = Math.min(W / (x1 - x0), H / (y1 - y0)) * .95;
    t = d3.zoomIdentity.translate(W / 2 - s * (x0 + x1) / 2, H / 2 - s * (y0 + y1) / 2).scale(s);
  }
  svg.transition().duration(matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 600).call(zoom.transform, t);
}

const row = (t, ...v) => v.some(x => x != null && x !== '') ? [el('dt', { textContent: t }), el('dd', {}, ...v)] : [];
function card(d) {
  const a = el('article', {}, el('h3', { textContent: d.name + (d.acronym && d.acronym !== d.name ? ` (${d.acronym})` : '') }), el('p', { className: 'small', textContent: [d.place, d.country].filter((x, i, l) => x && l.indexOf(x) === i).join(', ') }));
  const dl = el('dl');
  if (d.scope) {
    dl.append(...row('People', fmt(d.people) + (d.people_note ? `, ${d.people_note}` : '')), ...row('Ages', d.ages), ...row('Omics', 'None published that we found'), ...row('Source', link(d.source)), ...row('Checked', `${d.checked}, ${d.check}`));
  } else {
    if (kind(d) !== 'full') dl.append(...row('On this map as', kind(d) === 'ring' ? `Counted separately. ${d.reason}.` : `Listed, not counted. ${d.reason}.`));
    dl.append(...row('People enrolled', d.enrolled === '' ? (kind(d) === 'open' ? 'No total published' : el('span', { className: 'warn', textContent: 'Unverified: no enrolled total confirmed' })) : fmt(d.enrolled), d.enrolled !== '' && d.enrolled_as_of ? ` (as of ${d.enrolled_as_of})` : '', d.enrolled !== '' && d.enrolled_check !== 'read at the source' ? el('span', { className: 'sub', textContent: `Unverified: ${d.enrolled_check}` }) : ''));
    if (d.target !== '') dl.append(...row('Planned enrollment', fmt(d.target), d.target_note ? el('span', { className: 'sub', textContent: d.target_note }) : ''));
    const pub = LAYERS.filter(([l]) => d[l + '_people'] !== '');
    dl.append(...row('Published omics', pub.length ? pub.map(([l, , n]) => `${n} ${typeof d[l + '_people'] === 'number' ? fmt(d[l + '_people']) : '(people not stated)'}`).join(', ') : 'None yet'));
    if (d.who_unclear) dl.append(...row('Counted, but unclear', `${d.who_unclear[0].toUpperCase() + d.who_unclear.slice(1)}.`));
    if (d.before_diagnosis) dl.append(...row('Sampled before diagnosis', `${d.before_diagnosis[0].toUpperCase() + d.before_diagnosis.slice(1)}. Some later had the illness or outcome that the study looked at.`));
    if (d.patient_samples.length) dl.append(...row('Patient samples, not counted', ...d.patient_samples.map(o => el('span', { className: 'set' }, `${LAYERS.find(l => l[0] === o.layer)[2]}, ${o.people ? fmt(o.people) + ' people' : 'number not stated'}: `, link(o.url), ...o.open.flatMap(x => [', free to download at ', el('a', { href: x.url, target: '_blank', rel: 'noopener', textContent: x.name })]), el('span', { className: 'sub', textContent: o.contents[0].toUpperCase() + o.contents.slice(1) })))));
    if (d.layers_planned) dl.append(...row('Planned, not published', d.layers_planned));
    dl.append(...row('Aging study', d.aging_study === 'yes' ? 'Yes' : ''), ...row('Ages', d.age_min === '' ? '' : d.age_max === '' ? `${d.age_min} and over` : `${d.age_min} to ${d.age_max}`), ...(d.omics_ages || d.adult_range === 'yes' || d.adult_range === 'planned' ? row('Ages with omics', (d.omics_ages ? `${d.omics_ages}, ${d.omics_ages_layer}${d.omics_ages_people === '' ? '' : ` (${fmt(d.omics_ages_people)} people)`}` : 'None yet'), d.omics_ages_note ? el('span', { className: 'sub', textContent: d.omics_ages_note }) : '', d.omics_ages_source ? el('span', { className: 'sub' }, link(d.omics_ages_source)) : '') : []), ...row('Visits', d.visits === 'repeated' ? 'Repeated' : d.visits === 'single' ? 'One' : ''));
    dl.append(...row('Omics data access', el('span', { className: 'warn', textContent: ACCESS[d.access] }), d.access_details ? el('span', { className: 'sub', textContent: d.access_details }) : ''));
    if (d.open_data.length) dl.append(...row('Free to download', ...d.open_data.map(o => el('span', { className: 'set' }, `${LAYERS.find(l => l[0] === o.layer)[2]}${o.people ? `, ${fmt(o.people)} people` : ''}: `, el('a', { href: o.url, target: '_blank', rel: 'noopener', textContent: `${o.repository} ${o.accession}`.slice(0, 70) }), el('span', { className: 'sub', textContent: o.contents + (o.terms === 'free download' || !o.terms ? '' : `. Needs a ${o.terms}`) })))));
    if (d.access_route) dl.append(...row(d.access === 'open' ? 'Ask for the rest' : 'How to ask', d.access_url ? el('a', { href: d.access_url, target: '_blank', rel: 'noopener', textContent: d.access_route }) : d.access_route, ...[['Who can apply', d.access_who], ['Cost', d.access_cost], ['Use', d.access_where]].filter(x => x[1]).map(([k, v]) => el('span', { className: 'sub', textContent: `${k}: ${v}` }))));
    dl.append(...row('Free summary data', d.access_free_summary), ...row('Access read at', d.access_source ? link(d.access_source) : ''));
    const s = d.sources.split(' ').filter(web); const box = el('span'); s.forEach((u, i) => box.append(i ? ', ' : '', link(u)));
    dl.append(...row('Sources', box), ...row('Checked', d.checked));
  }
  a.append(dl, el('p', { className: 'small' }, el('a', { href: REPORT + encodeURIComponent('Correction: ' + (d.acronym || d.name)), textContent: 'Report a correction', target: '_blank', rel: 'noopener' })));
  return a;
}
function link(u) { return web(u) ? el('a', { href: u, target: '_blank', rel: 'noopener', textContent: u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 60) }) : u; }
function pick(list, move) {
  picked = list; const p = $('panel'); p.replaceChildren();
  if (list.length === 1) { p.append(card(list[0])); if (move) go(list[0]); }
  else { p.append(el('h3', { textContent: `${list.length} cohorts here` }), el('div', { className: 'pick' }, ...list.map(d => el('button', { type: 'button', textContent: d.acronym || d.name, onclick: () => pick([d]) })))); }
  place();
}

function six(d) { const s = el('span', { className: 'six' }); for (const [l, c, n] of LAYERS) { const y = d[l + '_people'] !== '', p = d.layers_planned.includes(l); s.append(el('i', { textContent: c, className: y ? 'y' : p ? 'p' : '', title: n + (y ? ': published' : p ? ': planned' : d.patient_samples.some(o => o.layer === l) ? ': patient samples only' : ': none found') })); } return s; }
function table() {
  const size = d => d.enrolled === '' ? null : d.enrolled, by = { name: d => (d.acronym || d.name).toLowerCase(), people: size, layers: d => d.layers_published }[sort.key];
  const rows = [...shown].filter(d => !d.scope).sort((a, b) => {
    const x = by(a), y = by(b);
    if (x === null || y === null) return (x === null) - (y === null); // cohorts with no confirmed size stay last
    return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || (size(b) ?? -1) - (size(a) ?? -1);
  });
  document.querySelectorAll('th[data-sort]').forEach(h => { const on = h.dataset.sort === sort.key; on ? h.setAttribute('aria-sort', sort.dir < 0 ? 'descending' : 'ascending') : h.removeAttribute('aria-sort'); });
  const cut = more || INDIA || rows.length <= 60 ? rows : rows.slice(0, 25);
  $('rows').replaceChildren(...cut.flatMap(d => {
    const on = opened === d.id, tr = el('tr', {},
      el('td', {}, el('button', { type: 'button', textContent: d.acronym || d.name, ariaExpanded: String(on), onclick: () => { opened = on ? null : d.id; table(); const again = [...$('rows').querySelectorAll('button[aria-expanded]')].find(x => x.dataset.id === d.id); if (again) again.focus({ preventScroll: true }); } }), el('span', { className: 'sub', textContent: (d.acronym ? d.name + ', ' : '') + d.country + (kind(d) === 'ring' ? '. Counted separately' : kind(d) === 'open' ? '. Listed, not counted' : '') })),
      el('td', { className: 'n' }, d.enrolled === '' ? (kind(d) === 'open' ? 'Not published' : 'Unverified') : fmt(d.enrolled), d.enrolled !== '' && d.enrolled_check !== 'read at the source' ? el('span', { className: 'sub', textContent: 'Unverified' }) : ''),
      el('td', {}, six(d), el('span', { className: 'sub', textContent: ACCESS[d.access] })));
    const b = tr.querySelector('button'); b.dataset.id = d.id; b.setAttribute('aria-expanded', String(on));
    if (!on) return [tr];
    const cell = el('td', { colSpan: 3 }, card(d), d.lat === '' ? '' : el('button', { type: 'button', className: 'go', textContent: 'Show on the map', onclick: () => { pick([d], true); $('stage').scrollIntoView({ block: 'start' }); } }));
    return [tr, el('tr', { className: 'more-row' }, cell)];
  }));
  $('more').hidden = INDIA || more || rows.length <= 60; $('more').textContent = `Show all ${rows.length}`;
  $('empty').hidden = rows.length > 0;
  if ($('count')) {
    const place = $('r').value; $('tablehead').textContent = place === 'World' ? 'Cohorts worldwide' : `Cohorts in ${place === 'Middle East' ? 'the ' : ''}${place}`;
    const c = rows.filter(d => kind(d) === 'full'), m = c.filter(multi), p = rows.filter(multiPlanned);
    const plan = rows.filter(d => d.adult_range === 'planned').map(d => d.acronym || d.name);
    $('count').textContent = $('a').value === 'not_published'
      ? `${rows.length} ${rows.length === 1 ? 'cohort is' : 'cohorts are'} listed here but not counted, because no omics data are out yet.`
      : $('f').value === 'span'
      ? `${c.length} counted ${c.length === 1 ? 'cohort has' : 'cohorts have'} omics from people aged 30 or younger to 80 or older.` + (plan.length ? ` ${plan.join(', ')} is shown because it is built to cover that range, but has no omics published yet.` : '')
      : $('f').value.endsWith('multi')
      ? `${m.length} counted ${m.length === 1 ? 'cohort matches' : 'cohorts match'} on published layers.` + (p.length ? ` ${p.length} more ${p.length === 1 ? 'is' : 'are'} shown because of planned layers: ${p.slice(0, 3).map(d => d.acronym || d.name).join(', ')}${p.length > 3 ? ' and others' : ''}.` : '')
      : `${c.length} counted ${c.length === 1 ? 'cohort matches' : 'cohorts match'}, ${m.length} of them multi-omics.`;
  }
}
const inRegion = (d, r) => r === 'World' || d.region === r;
const inAccess = (d, a) => a === 'any' || d.access === a;
const inType = (d, f) => f === 'all' || (f === 'span' ? span(d) : (!f.startsWith('aging') || d.aging_study === 'yes') && (!f.endsWith('multi') || multi(d) || multiPlanned(d)));
// Counted cohorts only, and for the two-layer views only those with two layers published.
const tally = (list, f) => fmt(list.filter(d => kind(d) === 'full' && (!f.endsWith('multi') || multi(d))).length);
function label(ids, count) {
  const n = {};
  for (const id of ids) for (const o of $(id).options) { o.dataset.name ??= o.textContent; o.textContent = `${o.dataset.name} (${n[o.value] ??= count(o.value)})`; }
}
function chartLabels() {
  label(['cs'], v => tally(all.filter(d => inType(d, v)), v));
  label(['cr'], v => tally(all.filter(d => inRegion(d, v) && inType(d, $('cs').value)), $('cs').value));
}
function filter() {
  const q = INDIA ? '' : $('q').value.trim().toLowerCase(), f = INDIA ? 'all' : $('f').value, r = INDIA ? 'World' : $('r').value, a = INDIA ? 'any' : $('a').value;
  const country = all.some(d => d.country.toLowerCase() === q); // a country's own name lists only its cohorts
  const found = all.filter(d => (!q || (country ? [d.country] : [d.name, d.acronym, d.country, d.place]).join(' ').toLowerCase().includes(q)) && [...need].every(l => d[l + '_people'] !== ''));
  shown = found.filter(d => inRegion(d, r) && inType(d, f) && inAccess(d, a));
  if (!INDIA) {
    [['q', 'q2'], ['f', 'f2'], ['r', 'r2'], ['a', 'a2']].forEach(([a, b]) => { if ($(b).value !== $(a).value) $(b).value = $(a).value; });
    document.querySelectorAll('[data-layer]').forEach(b => b.setAttribute('aria-pressed', String(need.has(b.dataset.layer))));
    // Each list says what its own options would give with the other filters as they are.
    label(['r', 'r2'], v => tally(found.filter(d => inRegion(d, v) && inType(d, f) && inAccess(d, a)), f));
    label(['f', 'f2'], v => { const l = found.filter(d => inRegion(d, r) && inType(d, v) && inAccess(d, a)), p = l.filter(d => v === 'span' ? d.adult_range === 'planned' : v.endsWith('multi') && multiPlanned(d)).length; return tally(l, v) + (p ? ` + ${p} planned` : ''); });
    label(['a', 'a2'], v => { const l = found.filter(d => inRegion(d, r) && inType(d, f) && inAccess(d, v)); return v === 'not_published' ? `${l.length}, not counted` : tally(l, f); });
    $('clear').hidden = !q && f === 'all' && r === 'World' && a === 'any' && !need.size;
  }
  if (INDIA && $('w').checked) shown = shown.concat(wider);
  place(); table(); document.dispatchEvent(new Event('cohortfilter'));
}
const get = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
Promise.all([get('data/cohorts.json'), INDIA ? get('boundaries/india_states.geojson') : get('boundaries/world.topojson'), INDIA ? get('data/india_aging_studies_without_omics.json') : []]).then(([c, m, w]) => {
  all = INDIA ? c.filter(d => d.country.includes('India')) : c; wider = w;
  land = INDIA ? m.features.map(f => wind(f)) : topojson.feature(m, m.objects.countries).features.map(wind);
  $('wait').remove(); size(); shown = all; filter();
  if (INDIA) {
    $('strip').replaceChildren(...wider.map(d => el('tr', {}, el('td', {}, el('button', { type: 'button', textContent: d.acronym || d.name, onclick: () => { pick([d]); $('stage').scrollIntoView({ block: 'start' }); } }), el('span', { className: 'sub', textContent: (d.acronym ? d.name + '. ' : '') + d.place })), el('td', { className: 'n', textContent: fmt(d.people) }), el('td', { className: 'hide', textContent: d.ages }))));
    $('w').onchange = filter;
  } else {
    $('q').oninput = filter; $('f').onchange = filter; $('a').onchange = filter; $('r').onchange = () => { filter(); region($('r').value); };
    $('more').onclick = () => { more = true; table(); };
    chartLabels(); $('cs').addEventListener('change', chartLabels);
    // The filters over the table and over the map are one set: changing either changes both.
    $('q2').oninput = () => { $('q').value = $('q2').value; filter(); };
    $('f2').onchange = () => { $('f').value = $('f2').value; filter(); };
    $('a2').onchange = () => { $('a').value = $('a2').value; filter(); };
    $('r2').onchange = () => { $('r').value = $('r2').value; $('r').onchange(); };
    document.querySelectorAll('[data-layer]').forEach(b => { b.onclick = () => { const l = b.dataset.layer; need.has(l) ? need.delete(l) : need.add(l); filter(); }; });
    $('clear').onclick = () => { $('q').value = ''; $('f').value = 'all'; $('r').value = 'World'; $('a').value = 'any'; need.clear(); $('r').onchange(); $('q2').focus(); };
  }
  document.querySelectorAll('th[data-sort] button').forEach(b => { b.onclick = () => { const k = b.parentNode.dataset.sort; sort = { key: k, dir: sort.key === k ? -sort.dir : k === 'name' ? 1 : -1 }; table(); }; });
  $('in').onclick = () => svg.call(zoom.scaleBy, 1.7); $('out').onclick = () => svg.call(zoom.scaleBy, 1 / 1.7); $('reset').onclick = () => svg.call(zoom.transform, d3.zoomIdentity);
  const ro = new ResizeObserver(size); ro.observe($('stage'));
}).catch(() => { $('wait').textContent = 'The map data did not load. Reload the page, or open the CSV files listed below.'; });
// d3 wants clockwise outer rings; the boundary files follow the GeoJSON standard, so turn them round.
function wind(f) {
  const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  polys.forEach(c => { if (d3.geoArea({ type: 'Polygon', coordinates: c }) > 2 * Math.PI) c.forEach(r => r.reverse()); });
  return f;
}
}
