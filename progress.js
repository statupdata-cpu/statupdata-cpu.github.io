// STATUP My Performance: counts logins, time, materials and test results of the student who is logged in.
// It is kept on the student's phone or computer. When SHEET_URL in settings.js is filled, it is also kept in your Google Sheet,
// so the student sees the same numbers on every device and you see every student in the sheet.
const PERF = window.PERF = (function () {
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URLX = typeof SHEET_URL === 'string' && /^https?:\/\//.test(SHEET_URL.trim()) ? SHEET_URL.trim() : '';
  const PANE = { 'tab-materials': 'set', 'tab-important': 'set', 'tab-p2sets': 'set', 'tab-notes': 'note', 'tab-p2notes': 'note', 'tab-paper1': 'note', 'tab-videos': 'video', 'tab-books': 'book', 'tab-pyq': 'pyq', 'tab-p2pyq': 'pyq', 'tab-paper1pyq': 'pyq', 'tab-mocktest': 'test', 'tab-mock': 'test' };
  const NAME = { video: 'Videos', note: 'Notes', set: 'Question sets', pyq: 'PYQ papers', book: 'Books', test: 'Tests', other: 'Other pages' };
  let key = null, st = null, me = null, who = null, course = '', timer = null, last = 0, seen = 0, box = null, totals = {}, note = '', busy = false, again = false, opts = {}, filter = 'all', page = 'report', cmp = null;
  const local = () => who.guest || who.demo;                        // the demo login and the dummy students are never sent to the sheet
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join('');
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  const mine = () => st.devs[st.dev] || (st.devs[st.dev] = { logins: 0, days: {}, tabs: {}, mats: {}, last: 0 });
  const save = () => { if (key) put(key, JSON.stringify(st)); };
  const pane = () => { const p = document.querySelector('.tab-pane.active,.pc-pane.active'); return p ? PANE[p.id] || 'other' : 'other'; };

  // ───── start and end ─────
  // a login is counted once in every browser tab
  function open(c, user, el, o) {
    close(); course = c; who = user; box = el; opts = o || {}; note = ''; page = 'report'; cmp = null; filter = 'all';
    if (user.admin) { render(); return; }
    if (user.demo) { count(); st = sample(+user.roll.slice(-2) || 1); last = seen = Date.now(); timer = setInterval(beat, 5000); render(); return; }   // dummy student: sample marks, nothing is saved
    key = 'statup_perf_' + c + '_' + hash(user.roll);
    try { st = JSON.parse(get(key)); } catch (e) { st = null; }
    if (!st || !st.dev) st = { dev: rid(8), devs: {}, tests: [], sent: {} };
    const flag = 'statup_in_' + c + '_' + hash(user.roll), d = mine(); let was = false;
    try { was = sessionStorage.getItem(flag); sessionStorage.setItem(flag, '1'); } catch (e) {}
    if (!was) { d.logins++; day()[1]++; }
    d.last = Date.now(); save(); last = seen = Date.now(); timer = setInterval(beat, 5000); count(); render(); sync();
  }
  function close() { if (st) { beat(); save(); send(true); } clearInterval(timer); timer = null; st = null; key = null; me = null; who = null; }
  const day = () => { const d = mine().days, t = today(); return d[t] || (d[t] = [0, 0]); };

  // time counts only while the page is open in front and the student is active, or a video is playing in the page
  function beat() {
    if (!st) return; const n = Date.now(), gap = Math.min(15, (n - last) / 1000); last = n;
    const video = document.activeElement && document.activeElement.tagName === 'IFRAME';
    if (document.visibilityState !== 'visible' || (!video && n - seen > 180000)) return;
    const d = mine(), p = pane(); day()[0] += gap; d.tabs[p] = (d.tabs[p] || 0) + gap; d.last = n; save();
    if (n - (st.at || 0) > 300000) { st.at = n; send(); }
  }
  ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'].forEach(t => addEventListener(t, () => { seen = Date.now(); }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!st) return; if (document.visibilityState === 'hidden') { beat(); send(true); } else last = seen = Date.now(); });
  addEventListener('pagehide', () => { if (st) { beat(); send(true); } });

  // materials: a note, set, paper, book or video that the student opened
  const thing = el => { const v = el.closest('[data-vt][data-id]'); if (v) return v.dataset.id; const a = el.closest('a[href]'); return a && /drive\.google|docs\.google|youtu/.test(a.href) ? a.href.replace(/[?#].*$/, '') : null; };
  document.addEventListener('click', e => {
    if (!st) return; const p = e.target.closest('.tab-pane,.pc-pane'), k = p && PANE[p.id]; if (!k || k === 'test') return;
    const t = thing(e.target); if (!t) return; const m = mine().mats, l = m[k] || (m[k] = []), h = hash(t); if (!l.includes(h)) { l.push(h); save(); render(); }
  }, true);
  function count() {
    totals = {};
    document.querySelectorAll('.tab-pane,.pc-pane').forEach(p => { const k = PANE[p.id]; if (!k || k === 'test') return; const s = totals[k] || (totals[k] = new Set()); p.querySelectorAll('[data-vt][data-id],a[href]').forEach(a => { const t = thing(a); if (t) s.add(hash(t)); }); });
  }

  // ───── test results ─────
  function test(r) { if (!st) return; cmp = null; r.x = rid(12); r.at = Date.now(); st.tests.push(r); save(); render(); send(); }
  const best = id => { if (!st) return null; let b = null; st.tests.forEach(t => { if (t.id === id) b = Math.max(b === null ? 0 : b, Math.round(t.c / t.n * 100)); }); return b; };

  // ───── Google Sheet ─────
  async function login() { if (me) return me; me = await STATUP_AUTH.student([course]); return me; }
  async function sync() {
    if (!URLX || !st || local()) return; const mystate = st;
    try {
      if (!await login()) return;
      const r = await (await fetch(URLX, { method: 'POST', body: JSON.stringify(body(true)) })).json();
      if (st !== mystate) return;
      if (r.ok) {
        if (r.name && r.name !== who.name) { STATUP_AUTH.nick(me.code, r.name); who.name = me.name = r.name; const h = document.querySelector('#sn-user-name, #welcome-name'); if (h) h.textContent = 'Welcome, ' + r.name + '!'; }
        Object.entries(r.devs || {}).forEach(([k, v]) => { if (k !== st.dev) st.devs[k] = v; });
        const have = new Set(st.tests.map(t => t.x)); (r.tests || []).forEach(t => { st.sent[t.x] = 1; if (!have.has(t.x)) st.tests.push(t); });
        st.tests.sort((a, b) => a.at - b.at); st.at = Date.now(); note = 'saved'; save(); render(); if (opts.changed) opts.changed(); send();
      } else note = 'fail';
    } catch (e) { note = 'fail'; }
    render();
  }
  function body(pull) {
    const s = sum(), T = areas(), left = st.tests.filter(t => !st.sent[t.x]).slice(0, 20), nm = a => a.slice(0, 6).map(x => x.name).join('; ');
    return { do: 'progress', key: course, code: me.code, proof: me.proof, roll: me.roll, name: me.name, dev: st.dev, data: mine(), tests: left, pull: !!pull,
      sum: { asked: s.asked, right: s.right, logins: s.logins, min: Math.round(s.sec / 60), days: s.days, tests: s.tests, avg: s.avg, pyq: s.mats.pyq, note: s.mats.note, set: s.mats.set, video: s.mats.video, book: s.mats.book, critical: nm(T.critical), focus: nm(T.focus), easy: nm(T.easy) } };
  }
  async function send(leaving) {
    if (!URLX || !st || local() || !me) return; const b = body(), mystate = st;
    if (leaving) { try { navigator.sendBeacon(URLX, JSON.stringify(b)); } catch (e) {} return; }
    if (busy) { again = true; return; } busy = true;
    try { const r = await (await fetch(URLX, { method: 'POST', body: JSON.stringify(b) })).json(); if (r.ok && st === mystate) { b.tests.forEach(t => { st.sent[t.x] = 1; }); note = 'saved'; save(); if (st.tests.some(t => !st.sent[t.x])) again = true; } else if (!r.ok) note = 'fail'; } catch (e) { note = 'fail'; }
    busy = false; if (again) { again = false; setTimeout(send, 1500); }
  }

  // ───── numbers ─────
  function sum(z = st) {
    const o = { logins: 0, sec: 0, tabs: {}, day: {}, mats: {}, tests: z.tests.length, asked: 0, right: 0, answered: 0, avg: 0 }, M = {};
    Object.values(z.devs).forEach(d => {
      o.logins += d.logins || 0; Object.entries(d.days || {}).forEach(([k, v]) => { const x = o.day[k] || (o.day[k] = [0, 0]); x[0] += v[0]; x[1] += v[1]; o.sec += v[0]; });
      Object.entries(d.tabs || {}).forEach(([k, v]) => { o.tabs[k] = (o.tabs[k] || 0) + v; }); Object.entries(d.mats || {}).forEach(([k, v]) => { const s = M[k] || (M[k] = new Set()); v.forEach(x => s.add(x)); });
    });
    ['video', 'note', 'set', 'pyq', 'book'].forEach(k => { o.mats[k] = M[k] ? M[k].size : 0; }); o.days = Object.keys(o.day).length;
    z.tests.forEach(t => { o.asked += t.n; o.right += t.c; o.answered += t.c + t.w; }); o.avg = o.asked ? Math.round(o.right / o.asked * 100) : 0; return o;
  }
  const add = k => { const o = {}; st.tests.forEach(t => Object.entries(t[k] || {}).forEach(([a, v]) => { const x = o[a] || (o[a] = [0, 0, 0]); v.forEach((n, i) => { x[i] += n; }); })); return o; };
  // a topic counts after 5 answers. Until one topic of a unit has them, the full unit is shown, so the boxes fill after the first test
  function areas() {
    const o = { critical: [], focus: [], easy: [], few: 0 }, seen = {}, two = (opts.papers || []).length > 1;
    const put = (v, x) => { const p = Math.round(v[0] / (v[0] + v[1]) * 100); (p < 40 ? o.critical : p < 70 ? o.focus : o.easy).push(Object.assign(x, { p, n: v[0] + v[1], c: v[0] })); };
    const unit = u => (two && /^p1/.test(u) ? 'Paper 1 · ' : '') + 'Unit ' + TESTS.unit(u).num;
    Object.entries(add('t')).forEach(([k, v]) => { const t = TESTS.topic(k); if (!t) return; if (v[0] + v[1] < 5) { o.few++; return; } seen[t.unit] = 1; put(v, { id: k, name: t.name, unit: t.unit, where: unit(t.unit) }); });
    Object.entries(add('u')).forEach(([k, v]) => { const u = TESTS.unit(k); if (u && !seen[k] && v[0] + v[1] >= 5) put(v, { id: k, name: u.title, unit: k, where: unit(k) + ', full unit' }); });
    o.critical.sort((a, b) => a.p - b.p); o.focus.sort((a, b) => a.p - b.p); o.easy.sort((a, b) => b.p - a.p); return o;
  }

  // ───── position in the course ─────
  const NEED = 3, MEASURE = [['marks', 'Average score', v => v + '%'], ['tests', 'Tests done', v => v], ['min', 'Study time', v => hm(v * 60)], ['days', 'Days active', v => v], ['mats', 'Materials opened', v => v]];
  const measure = s => ({ marks: s.tests >= NEED && s.asked ? Math.round(s.right / s.asked * 1000) / 10 : null, tests: s.tests, min: Math.round(s.sec / 60), days: s.days, mats: ['video', 'note', 'set', 'pyq', 'book'].reduce((a, k) => a + s.mats[k], 0) });
  function compare(list, mine) {                                    // the sheet script does the same for real students
    const o = { ok: true, n: list.length, ranked: list.filter(x => x.marks !== null).length, me: mine, pos: {}, avg: {}, top: {} };
    MEASURE.forEach(([k]) => { const v = list.map(x => x[k]).filter(x => x !== null); o.pos[k] = mine[k] === null ? null : 1 + v.filter(x => x > mine[k]).length; if (v.length) { o.avg[k] = Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10; o.top[k] = Math.max(...v); } });
    return o;
  }
  async function rank() {
    if (who.demo) { const z = [...Array(20)].map((_, i) => measure(sum(sample(i + 1)))); z[(+who.roll.slice(-2) || 1) - 1] = measure(sum()); cmp = compare(z, measure(sum())); return render(); }
    if (!URLX || who.guest) return; const mystate = st; cmp = { wait: true }; render();
    try {
      if (!await login()) throw 0; await send();
      let r; for (let i = 0; i < 3; i++) { r = await (await fetch(URLX, { method: 'POST', body: JSON.stringify({ do: 'rank', key: course, code: me.code, proof: me.proof }) })).json(); if (!r.ok || r.me) break; await new Promise(ok => setTimeout(ok, 2500)); }
      if (st !== mystate) return; cmp = r.ok && r.me ? Object.assign(r, { at: Date.now() }) : { fail: true };
    } catch (e) { if (st !== mystate) return; cmp = { fail: true }; }
    if (page === 'compare') render();
  }
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  function compareHTML() {
    const soon = (i, t, p, b) => `<div class="ts-soon"><i class="ic ${i}"></i><div><b>${t}</b><p>${p}</p>${b || ''}</div></div>`;
    if (who.guest) return soon('ic-users', 'Log in with your own student ID', 'The demo login has no position. Join a course and you see your position among all students of that course here.');
    if (!URLX && !who.demo) return soon('ic-users', 'The comparison is not open yet', 'Your position will show here soon.');
    if (!cmp || cmp.wait) return soon('ic-hourglass', 'Checking your position…', 'This takes a few seconds.');
    if (cmp.fail) return soon('ic-refresh-cw', 'Your position did not load', 'Check your internet and try again. If you are new, take a test first.', '<button type="button" class="ts-btn" data-rank="1">Try again</button>');
    const c = cmp, p = c.pos.marks, left = NEED - c.me.tests, full = c.n >= 5;
    let h = p ? `<section class="pf-rank"><div class="pf-pos"><span>Your position</span><strong>${p}</strong><em>of ${c.n} ${c.n === 1 ? 'student' : 'students'}</em></div><div class="pf-where">${c.n > 1 ? `<div class="pf-track" role="img" aria-label="Position ${p} of ${c.n}"><i style="left:${(p - 1) / (c.n - 1) * 100}%"></i></div><div class="pf-ends"><span>1st</span><span>${nth(c.n)}</span></div>` : ''}<p>${c.n === 1 ? 'You are the first student with a position. Other students will come here after they take tests.' : p === 1 ? 'You are at the top of your course now.' : `${c.n - p} ${c.n - p === 1 ? 'student is' : 'students are'} behind you or ${c.n - p === 1 ? 'has' : 'have'} no position yet.`}</p></div></section>`
      : soon('ic-medal', `Take ${left > 0 ? left : 1} more ${left > 1 ? 'tests' : 'test'} to get your position`, `${c.n} ${c.n === 1 ? 'student is' : 'students are'} in this course. ${c.ranked} ${c.ranked === 1 ? 'has' : 'have'} a position now.`, '<button type="button" class="ts-btn" data-tests="1">Open Test Series</button>');
    h += `<h3 class="pf-h">You and your course</h3>${full ? '<p class="pf-key"><span class="me">You</span><span>Course average</span></p>' : ''}<div class="pf-cmp">${MEASURE.map(([k, name, f]) => { const v = c.me[k], top = Math.max(full ? c.top[k] || 0 : 0, v || 0, 1), bar = (x, me) => `<div class="${me ? 'me' : ''}"><i><b style="width:${(x || 0) / top * 100}%"></b></i><em>${x === null || x === undefined ? '–' : f(k === 'tests' || k === 'days' || k === 'mats' ? Math.round(x) : x)}</em></div>`; return `<section><h4>${name}</h4><p>${c.pos[k] && v ? '<b>' + nth(c.pos[k]) + '</b> of ' + c.n : k === 'marks' && v === null ? 'After ' + NEED + ' tests' : 'Not started yet'}${full && c.top[k] !== undefined ? '<span>Highest: ' + f(c.top[k]) + '</span>' : ''}</p><div class="pf-pair">${bar(v, 1)}${full ? bar(c.avg[k]) : ''}</div></section>`; }).join('')}</div>`;
    return h + `<p class="ts-note">Your position is by the average score of all your tests, after ${NEED} tests. ${full ? '' : 'The course average shows when 5 students are in the course. '}You never see the names of other students, and they never see yours.</p>${who.demo ? '' : '<button type="button" class="ts-btn light" data-rank="1">Check again</button>'}`;
  }

  // ───── dummy students ─────
  // every dummy student always gets the same sample marks
  function sample(no) {
    let x = parseInt(hash(course + ' student ' + no), 36) >>> 0; const r = () => { x = x + 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const skill = .34 + .46 * r(), papers = opts.papers || ['p1'], n = 3 + Math.floor(r() * 14), tests = [], feel = {}, d = { logins: 0, days: {}, tabs: {}, mats: {}, last: Date.now() }, z = { dev: 'sample00', devs: { sample00: d }, tests, sent: {} };
    const one = (o, k, id, q) => { const f = feel[id] === undefined ? (feel[id] = Math.min(.96, Math.max(.12, skill + (r() - .5) * .62))) : feel[id]; for (let i = 0; i < q; i++) { const g = r() < .05 ? 2 : r() < f ? 0 : 1; o.u[k] = o.u[k] || [0, 0, 0]; o.u[k][g]++; if (id) { o.t[id] = o.t[id] || [0, 0, 0]; o.t[id][g]++; } o['cws'[g]]++; } };
    for (let i = 0; i < n; i++) {
      const p = papers[i % papers.length], U = TESTS.units(p), pre = p === 'st' || p === 'p1' ? p : U[0].id.replace(/\d+$/, ''), full = i % 4 === 3, u = U[Math.floor(r() * U.length)], o = { x: 'sample' + i, u: {}, t: {}, c: 0, w: 0, s: 0 };
      const spread = (u, q) => { const T = u.topics; if (!T.length) return one(o, u.id, '', q); for (let j = 0; j < q; j++) one(o, u.id, T[Math.floor(r() * T.length)][0], 1); };
      const id = full ? pre + ':mock:all:' + (1 + i % 2) : pre + ':unit:' + u.id + ':1', t = TESTS.def(id); if (!t) continue;
      if (full) U.forEach(v => spread(v, p === 'p1' ? 5 : 10)); else spread(u, p === 'st' ? 30 : p === 'p1' ? 15 : 20);
      o.n = o.c + o.w + o.s; tests.push(Object.assign(o, { id, name: t.name, kind: t.kind, mode: r() < .3 ? 'practice' : 'exam', sec: Math.round(o.n * (32 + 38 * r())), at: Date.now() - Math.round((n - i - r() * .6) / n * 27 * 864e5) }));
    }
    const busy = .25 + .65 * r(); for (let i = 0; i < 30; i++) if (r() < busy) { const m = 600 + Math.round(r() * 6600); d.days[new Date(Date.now() - i * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })] = [m, 1]; d.logins++; ['test', 'video', 'note', 'set', 'pyq'].forEach(k => { d.tabs[k] = (d.tabs[k] || 0) + m * (.1 + .2 * r()); }); }
    Object.entries(totals).forEach(([k, v]) => { d.mats[k] = [...v].filter(() => r() < busy * .55); });
    return z;
  }

  // ───── the page ─────
  const hm = s => s < 60 ? Math.round(s) + ' s' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min';
  const nice = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const when = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const row = (name, val, w, tip) => `<div class="tr-row" title="${E(tip || name + ': ' + val)}"><span>${E(name)}</span><i><b style="width:${Math.max(0, Math.min(100, w))}%"></b></i><em>${E(val)}</em></div>`;
  function render() {
    if (!box || !who) return;
    if (who.admin) { box.innerHTML = `<div class="ts-head"><h2>My Performance</h2><p>Every student sees their own logins, time, materials, test scores and weak topics here. You are logged in as the owner, so nothing is counted. To see the page with sample marks, log in with a dummy student ID from your private list.</p></div><div class="ts-soon"><i class="ic ic-users"></i><div><b>${URLX ? 'See every student in your Google Sheet' : 'Turn on your Google Sheet to see every student'}</b><p>${URLX ? 'Open the sheet and look at the Students and Tests tabs. The Students tab also shows the position of every student.' : 'Follow the steps in the STATUP website script file. Until then each student sees only what is saved on their own phone.'}</p></div></div>`; return; }
    const s = sum(), A = areas(), U = add('u');
    const where = who.demo ? 'This is a dummy student. All marks here are samples, to show how the page works. Nothing is saved.' : who.guest ? 'You are using a demo login. These numbers are only for this phone or computer. With your own student ID they are kept for you.' : URLX ? (note === 'fail' ? 'Saved on this phone or computer. It will be sent to your account when the internet works.' : 'Saved in your student account. You see the same numbers on every phone and computer, and your STATUP teacher can see them too.') : 'Saved on this phone or computer.';
    const tile = (n, l, x) => `<div><dt>${l}</dt><dd>${n}</dd>${x ? `<span>${x}</span>` : ''}</div>`;
    let h = `<div class="ts-head"><h2>My Performance</h2><p>${E(who.name)}. ${where}</p></div><div class="ts-chips pf-tabs" role="group" aria-label="My Performance"><button type="button" data-page="report" class="${page === 'report' ? 'on' : ''}" aria-pressed="${page === 'report'}"><i class="ic ic-chart-column"></i> My report</button><button type="button" data-page="compare" class="${page === 'compare' ? 'on' : ''}" aria-pressed="${page === 'compare'}"><i class="ic ic-users"></i> Compare with other students</button></div>`;
    if (page === 'compare') { box.innerHTML = h + compareHTML(); return; }
    h += `<dl class="pf-tiles">${tile(s.logins, 'Logins', '')}${tile(hm(s.sec), 'Time on this course', s.days + (s.days === 1 ? ' day active' : ' days active'))}${tile(s.tests, 'Tests done', s.asked + ' questions')}${tile(s.tests ? s.avg + '%' : '–', 'Average score', s.tests ? s.right + ' correct of ' + s.asked : 'Take your first test')}</dl>`;
    // what to study next
    const li = (x, c) => `<li><div><b>${E(x.name)}</b><span>${x.where} · ${x.c} of ${x.n} answers correct (${x.p}%)</span></div><button type="button" data-topic="${E(x.unit)}">Practise</button></li>`;
    const col = (c, ic, t, d, a, none) => `<section class="pf-${c}"><h3><i class="ic ${ic}"></i> ${t}</h3><p>${d}</p>${a.length ? `<ul>${a.slice(0, 6).map(x => li(x, c)).join('')}</ul>${a.length > 6 ? `<details><summary>${a.length - 6} more</summary><ul>${a.slice(6).map(x => li(x, c)).join('')}</ul></details>` : ''}` : `<p class="ts-note">${none}</p>`}</section>`;
    h += `<h3 class="pf-h">Strong and weak topics</h3>${s.tests ? `<div class="pf-areas">${col('bad', 'ic-triangle-alert', 'Critical area', 'Below 40% correct. Study these notes again.', A.critical, 'Nothing below 40% now.')}${col('mid', 'ic-target', 'Needs more focus', '40% to 69% correct. Do more topic tests.', A.focus, 'Nothing between 40% and 69% now.')}${col('ok', 'ic-circle-check', 'Easy area', '70% or more correct. Revise once a week.', A.easy, 'Nothing at 70% or more yet.')}</div><p class="ts-note">A topic shows here after you answer 5 questions of it. Before that you see the full unit.${A.few ? ' ' + A.few + (A.few === 1 ? ' topic needs' : ' topics need') + ' more answers.' : ''}</p>${A.few ? '<button type="button" class="ts-btn light" data-tests="topic">Open topic-wise tests</button>' : ''}` : `<div class="ts-soon"><i class="ic ic-list-checks"></i><div><b>Take a test to see your strong and weak topics</b><p>Start with a unit-wise or PYQ test.</p><button type="button" class="ts-btn" data-tests="1">Open Test Series</button></div></div>`}`;
    // time
    const days = [...Array(14)].map((_, i) => new Date(Date.now() - (13 - i) * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })), v = days.map(d => (s.day[d] || [0])[0] / 60), top = Math.max(10, ...v);
    h += `<section class="tr-box"><h3>Study time, last 14 days</h3><div class="pf-bars" role="img" aria-label="Minutes each day: ${days.map((d, i) => nice(d) + ' ' + Math.round(v[i])).join(', ')}">${days.map((d, i) => `<div data-tip="${nice(d)}: ${hm(v[i] * 60)}" tabindex="0"><b style="height:${v[i] ? Math.max(3, v[i] / top * 100) : 0}%"></b><span>${i % 3 === 1 ? nice(d) : ''}</span></div>`).join('')}</div><p class="ts-note">Highest day: ${hm(Math.max(...v) * 60)}</p></section><div class="pf-two">`;
    const tabs = ['test', 'video', 'note', 'set', 'pyq', 'book', 'other'].filter(k => s.tabs[k] >= 1), mx = Math.max(1, ...tabs.map(k => s.tabs[k]));
    h += `<section class="tr-box"><h3>Where your time went</h3>${tabs.length ? tabs.sort((a, b) => s.tabs[b] - s.tabs[a]).map(k => row(NAME[k], hm(s.tabs[k]), s.tabs[k] / mx * 100)).join('') : '<p class="ts-note">Your time will show here.</p>'}<p class="ts-note">Time inside a PDF that opens in another tab is not counted.</p></section>`;
    // materials and units
    const mats = ['video', 'note', 'set', 'pyq', 'book'].filter(k => totals[k] && totals[k].size);
    h += `<section class="tr-box"><h3>Materials you opened</h3>${mats.length ? mats.map(k => { const n = Math.min(s.mats[k], totals[k].size); return row(NAME[k], n + ' of ' + totals[k].size, n / totals[k].size * 100); }).join('') : '<p class="ts-note">Materials will show here.</p>'}</section></div>`;
    const urow = u => { const a = U[u.id], n = a ? a[0] + a[1] : 0; return row('Unit ' + u.num + ': ' + u.title, n ? Math.round(a[0] / n * 100) + '%' : 'No test', n ? a[0] / n * 100 : 0, u.title + (n ? ': ' + a[0] + ' of ' + n + ' correct' : ': no test yet')); };
    h += `<h3 class="pf-h">Unit-wise correct answers</h3><div class="pf-two${(opts.papers || []).length > 1 ? '' : ' one'}">${(opts.papers || ['p1']).map(p => `<section class="tr-box"><h3>${E(TESTS.paper(p))}</h3>${TESTS.units(p).map(urow).join('')}</section>`).join('')}</div>`;
    // tests
    const KN = { all: 'All', pyq: 'PYQ', mock: 'Mock', unit: 'Unit-wise', topic: 'Topic-wise', surprise: 'Surprise' }, T = st.tests.filter(t => filter === 'all' || t.kind === filter);
    const by = Object.entries(KN).filter(([k]) => k !== 'all').map(([k, n]) => { const a = st.tests.filter(t => t.kind === k), q = a.reduce((x, t) => x + t.n, 0); return a.length ? [n + ' tests', a.length, q, a.reduce((x, t) => x + t.sec, 0), Math.round(a.reduce((x, t) => x + t.c, 0) / q * 100)] : null; }).filter(Boolean);
    if (s.tests) h += `<h3 class="pf-h">Mock, PYQ and practice tests</h3><section class="tr-box"><h3>Time and score in each type</h3><div class="pf-scroll"><table class="pf-table"><thead><tr><th>Type</th><th>Tests done</th><th>Questions</th><th>Time spent</th><th>Average score</th></tr></thead><tbody>${by.map(x => `<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${hm(x[3])}</td><td><b>${x[4]}%</b></td></tr>`).join('')}</tbody></table></div></section>
<section class="tr-box"><h3>Your tests</h3><div class="ts-chips">${Object.entries(KN).filter(([k]) => k === 'all' || st.tests.some(t => t.kind === k)).map(([k, n]) => `<button type="button" data-kindf="${k}" class="${filter === k ? 'on' : ''}">${n}</button>`).join('')}</div>${line(T.slice(-20))}<div class="pf-scroll"><table class="pf-table"><thead><tr><th>Date</th><th>Test</th><th>Mode</th><th>Score</th><th>Correct</th><th>Wrong</th><th>Not answered</th><th>Time</th></tr></thead><tbody>${T.slice().reverse().slice(0, 60).map(t => `<tr><td>${when(t.at)}</td><td>${E(t.name)}</td><td>${t.mode === 'practice' ? 'Practice' : 'Exam'}</td><td><b>${Math.round(t.c / t.n * 100)}%</b></td><td>${t.c}</td><td>${t.w}</td><td>${t.s}</td><td>${hm(t.sec)}</td></tr>`).join('')}</tbody></table></div></section>`;
    box.innerHTML = h;
  }
  function line(T) {
    if (T.length < 2) return ''; const W = innerWidth < 700 ? 340 : 720, H = 190, x = i => 40 + i * (W - 60) / (T.length - 1), y = p => 14 + (100 - p) * (H - 44) / 100, p = T.map(t => Math.round(t.c / t.n * 100));
    return `<figure class="pf-line"><figcaption>Score in your last ${T.length} tests (%)</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Scores: ${p.join(', ')} percent">${[0, 50, 100].map(g => `<line x1="40" x2="${W - 20}" y1="${y(g)}" y2="${y(g)}" class="g"/><text x="32" y="${y(g) + 4}" text-anchor="end">${g}</text>`).join('')}<polyline points="${p.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>${p.map((v, i) => `<g class="pt" tabindex="0"><title>${E(T[i].name)}: ${v}% on ${when(T[i].at)}</title><circle cx="${x(i)}" cy="${y(v)}" r="14" class="hit"/><circle cx="${x(i)}" cy="${y(v)}" r="4.5"/></g>`).join('')}<text x="${x(p.length - 1)}" y="${y(p[p.length - 1]) - 11}" text-anchor="end" class="end">${p[p.length - 1]}%</text></svg></figure>`;
  }
  document.addEventListener('click', e => {
    if (!box || !box.contains(e.target)) return; const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.page) { page = b.dataset.page; render(); if (page === 'compare' && (!cmp || cmp.fail || Date.now() - (cmp.at || 0) > 120000)) rank(); } else if (b.dataset.rank) rank(); else if (b.dataset.kindf) { filter = b.dataset.kindf; render(); } else if (b.dataset.topic && opts.go) { TESTS.open('topic', b.dataset.topic); opts.go('tests'); } else if (b.dataset.tests && opts.go) { if (b.dataset.tests === 'topic') TESTS.open('topic'); opts.go('tests'); }
  });
  // names of the weakest topics, for the AI Tutor
  const weak = () => { if (!st || !st.tests.length) return []; const a = areas(); return a.critical.concat(a.focus).slice(0, 4).map(x => x.name); };
  return { open, close, test, best, weak, render: () => { if (st) { count2(); } render(); } };
  // the counts of the first drawing stay when a filter hides some materials
  function count2() { const old = totals; count(); Object.keys(old).forEach(k => { if (!totals[k] || totals[k].size < old[k].size) totals[k] = old[k]; }); }
})();
