// Runs a page in a phone-size frame that reports a touch screen, and sends it finger events: tap, drag, pinch, buttons.
// It checks how the page answers those events. It can't check the browser's own scrolling, which needs a real phone.
// Choose the page and size after a #: touch.html#page=india.html&w=360&h=740. #strip shows a few states side by side instead.
const q = new URLSearchParams(location.hash.slice(1)), O = { page: q.get('page') || 'index.html', w: +(q.get('w') || 390), h: +(q.get('h') || 780) };
const still = { matches: false }, first = document.getElementById('f'), out = document.getElementById('out'), log = []; let bad = 0, n = 0;
const say = t => { log.push(t); out.textContent = log.join('\n'); }, ok = (t, v, more = '') => { n++; if (!v) bad++; say(`${v ? 'ok  ' : 'FAIL'} ${t} ${more}`); };
const root = new URL('../', document.baseURI).href, text = u => fetch(new URL(u, root)).then(r => r.text()), wait = ms => new Promise(r => setTimeout(r, ms));
async function open(f, page, size = [O.w, O.h]) {
  [f.width, f.height] = size; let h = await text(page); const css = h.match(/<link rel="stylesheet" href="([^"]+)">/), js = [...h.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)];
  h = h.replace(css[0], '<style>' + await text(css[1]) + '::-webkit-scrollbar{display:none}</style>'); const code = await Promise.all(js.map(m => text(m[1]))); js.forEach(m => h = h.replace(m[0], ''));
  const d = f.contentDocument; d.open(); d.write(h.replace('<head>', `<head><base href="${root}">`)); d.close();
  const w = f.contentWindow; Object.defineProperty(w.navigator, 'maxTouchPoints', { value: 5 }); const mm = w.matchMedia.bind(w); w.matchMedia = x => x.includes('pointer:coarse') ? { matches: true } : x.includes('reduced-motion') ? still : mm(x);
  code.forEach(c => { const s = d.createElement('script'); s.textContent = c; d.body.append(s); }); for (let i = 0; i < 100 && !w.studyMap; i++) await wait(100); await wait(600); return [w, d];
}
async function strip() {
  still.matches = true; out.remove(); const pick = (d, id, v) => { const e = d.getElementById(id); e.value = v; e.onchange({ target: e }); }, show = (d, m) => d.querySelector(`[data-show=${m}]`).click();
  const views = [['index.html', () => {}], ['index.html', d => { show(d, 'rate'); pick(d, 'design', 'cross_sectional'); }], ['index.html', d => { pick(d, 'num', 'ge2'); d.querySelectorAll('[data-layer]')[3].click(); d.querySelectorAll('[data-layer]')[4].click(); d.getElementById('filt').click(); }], ['index.html', d => { pick(d, 'place', 'c:India'); d.querySelector('tr[data-id="p90"]').click(); }], ['index.html', d => { show(d, 'studies'); d.querySelector('[data-tab=charts]').click(); }], ['india.html', d => show(d, 'studies')], ['index.html', d => pick(d, 'num', 'eq5')], ['index.html', d => { pick(d, 'num', 'eq5'); d.getElementById('filt').click(); }], ['index.html', d => { pick(d, 'num', 'eq5'); d.querySelector('[data-tab=charts]').click(); d.defaultView.scrollTo(0, 780); }], ['index.html', d => { pick(d, 'num', 'eq5'); d.querySelectorAll('#count button')[0].click(); }], ['index.html', d => { pick(d, 'num', 'eq5'); d.querySelector('tr[data-id="p90"]').click(); }], ['india.html', d => pick(d, 'num', 'ge2')]].slice(...(q.get('strip') || '0,4').split(',').map(Number));
  for (const [i, [page, go]] of views.entries()) { const f = i ? document.body.appendChild(document.createElement('iframe')) : first, [, d] = await open(f, page); go(d); }
}
// The same screen in several typefaces from Google Fonts, for choosing one.
async function fonts() {
  still.matches = true; out.remove(); first.remove(); document.body.style.gap = '14px';
  for (const [i, [name, note]] of q.get('fonts').split(',').map(t => t.split('|')).entries()) {
    const col = document.body.appendChild(document.createElement('div')), h = col.appendChild(document.createElement('div')), f = col.appendChild(document.createElement('iframe')); h.style.cssText = 'font:600 20px system-ui;margin:0 0 8px'; h.textContent = `${String.fromCharCode(65 + i)}. ${name}`; h.append(Object.assign(document.createElement('small'), { textContent: note ? ` ${note}` : '', style: 'font-weight:400;font-size:15px' }));
    const [w, d] = await open(f, 'index.html'), l = d.head.appendChild(d.createElement('link')); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}:wght@400;${q.get('bold') || 600}&display=block`; await new Promise(r => l.onload = l.onerror = r);
    d.documentElement.style.setProperty('--font', `"${name}"`); if (q.has('adjust')) d.body.style.fontSizeAdjust = '.5'; d.querySelectorAll('style')[0].remove(); await Promise.all([400, 600].map(b => d.fonts.load(`${b} 16px "${name}"`, 'Aa0\u2265'))); await wait(300);
    const size = t => { const s = d.body.appendChild(d.createElement('span')); s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; s.textContent = t; const v = s.getBoundingClientRect().width; s.remove(); return v; }, set = [...'0123456789'].map(c => size(c.repeat(20)));
    h.append(Object.assign(document.createElement('small'), { textContent: Math.max(...set) - Math.min(...set) < .5 ? '' : ', digits uneven', style: 'font-weight:400;font-size:15px' })); d.querySelector('[data-show=people]').click(); d.querySelector('[data-show=dots]').click();
  }
}
(async () => {
  await wait(3000); if (q.has('strip')) return strip(); if (q.has('fonts')) return fonts(); const [w, d] = await open(first, O.page); say(`${O.page}, ${O.w} by ${O.h}`); await run(w, d); say(`${n} checks, ${bad} failed`);
})().catch(e => say('ERROR ' + e.stack));

async function run(w, d) {
  const M = w.studyMap, cv = d.getElementById('map'), $ = id => d.getElementById(id), box = () => cv.getBoundingClientRect(), rest = async () => { await wait(still.matches ? 0 : 60); for (let i = 0; i < 60 && !M.still(); i++) await wait(50); };
  const touch = (type, pts, all = pts) => { const b = box(), t = pts.map(([x, y], i) => new w.Touch({ identifier: i, target: cv, clientX: b.left + x, clientY: b.top + y })); cv.dispatchEvent(new w.TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : t, targetTouches: type === 'touchend' ? [] : t, changedTouches: t })); };
  const move = async (from, to, steps = 12) => { touch('touchstart', from); for (let i = 1; i <= steps; i++) { touch('touchmove', from.map((p, k) => p.map((v, j) => v + (to[k][j] - v) * i / steps))); await wait(8); } touch('touchend', to); await rest(); };
  const tap = async (x, y) => { touch('touchstart', [[x, y]]); touch('touchend', [[x, y]]); const b = box(); cv.dispatchEvent(new w.PointerEvent('click', { bubbles: true, cancelable: true, clientX: b.left + x, clientY: b.top + y, pointerType: 'touch' })); await rest(); };
  const world = async () => { d.getElementById('clear2').click(); $('card').querySelector('.x')?.click(); if (!$('reset').hidden) $('reset').click(); await rest(); }, W = box().width, H = box().height, india = O.page.includes('india');
  ok('nothing wider than the screen', d.documentElement.scrollWidth <= O.w, `${d.documentElement.scrollWidth}`);
  const small = [...d.querySelectorAll('#bar button,#bar input,#zoom button,#modes button,.tabs button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 36); ok('controls at least 36 px tall', !small.length, small.map(b => b.textContent).join());
  const v0 = { ...M.view() }; ok('full view: one finger is left to the page', w.getComputedStyle(cv).touchAction === 'pan-y'); await move([[W / 2, H / 2]], [[W / 2 + 60, H / 2 - 60]]); ok('full view: a one-finger drag does not shift the map', Math.abs(M.view().l - v0.l) < 1e-6 && Math.abs(M.view().p - v0.p) < 1e-6);
  let g = M.at(W * .4, H * .45); await move([[W * .4 - 25, H * .45], [W * .4 + 25, H * .45]], [[W * .4 - 75, H * .45], [W * .4 + 75, H * .45]]); let e = M.xy(g.l, g.p); ok('pinch out by 3 zooms by 3', Math.abs(M.view().k / v0.k - 3) < .25, (M.view().k / v0.k).toFixed(2)); ok('the place between the fingers stays there', Math.hypot(e[0] - W * .4, e[1] - H * .45) < 4, `${Math.hypot(e[0] - W * .4, e[1] - H * .45).toFixed(1)} px off`);
  ok('zoomed in: one finger moves the map', w.getComputedStyle(cv).touchAction === 'none'); g = M.at(W / 2, H / 2); await move([[W / 2, H / 2]], [[W / 2 + 80, H / 2 + 40]]); e = M.xy(g.l, g.p); ok('the map follows the finger', Math.hypot(e[0] - W / 2 - 80, e[1] - H / 2 - 40) < 4, `${Math.hypot(e[0] - W / 2 - 80, e[1] - H / 2 - 40).toFixed(1)} px off`);
  { const p = M.at(W * .2, H / 2), r = M.at(W * .8, H / 2); ok('north is up: a level line on screen is one latitude', Math.abs(p.p - r.p) < .002); const a = M.xy(M.view().l, M.view().p), b = M.xy(M.view().l, M.view().p + .02); ok('north is up: a meridian is vertical', Math.abs(a[0] - b[0]) < .5); }
  ok('a button back to the full view shows', !$('reset').hidden); $('reset').click(); await rest(); ok('one tap returns to the full view', Math.abs(M.view().k - M.top()) < 1e-6);
  await move([[W / 2 - 80, H / 2], [W / 2 + 80, H / 2]], [[W / 2 - 30, H / 2], [W / 2 + 30, H / 2]]); ok('pinching in at the full view springs back', Math.abs(M.view().k - M.top()) < 1e-6);
  $('in').click(); await rest(); ok('+ doubles', Math.abs(M.view().k / M.top() - 2) < .02); $('out').click(); await rest(); ok('\u2212 goes back', Math.abs(M.view().k - M.top()) < 1e-6);
  // Every study: how many taps from the full view to its record?
  still.matches = true; // no animation from here on, for speed
  const all = M.dots(), taps = [], wrong = []; for (const c of all) {
    await world(); let k = 0, open = false; while (k < 6 && !open) { const p = M.dots().find(x => x.id === c.id); if (!p || p.x < 0 || p.x > W || p.y < 0 || p.y > H) break; await tap(p.x, p.y); k++; open = !$('card').hidden; }
    const got = $('card').dataset.id; if (open && got === c.id) taps.push(k); else wrong.push(`${c.id} (${open ? 'opened ' + got : 'not reached'}, ${k} taps)`); if (all.indexOf(c) % 10 === 0) out.textContent = log.join('\n') + `\n${taps.length + wrong.length} of ${all.length}`;
  }
  const count = {}; taps.forEach(k => count[k] = (count[k] || 0) + 1); ok('every dot on the map can be opened by tapping it', !wrong.length, `taps needed: ${Object.entries(count).map(([k, c]) => `${k}: ${c}`).join(', ')}${wrong.length ? '. Missed ' + wrong.join('; ') : ''}`);
  await world(); if (!india) { const s = M.xy((78 - 11) * Math.PI / 180, 21 * Math.PI / 180); await tap(...s); ok('a tap on India filters to India', M.state().place === 'c:India', M.state().place); const s2 = M.dots().filter(x => x.x > 0 && x.x < W && x.y > 0 && x.y < H).length; ok('and its dots are in view', s2 >= 10, s2); await world(); }
}
