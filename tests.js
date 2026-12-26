// STATUP Test Series: PYQ papers, unit-wise, topic-wise, mock and surprise tests, in exam mode or practice mode.
// The questions are in the qb_...js files. They load only when a test needs them.
const PAPER1_QB = [], MASTER_QB = [], STAT_PYQ = [], PAPER2_QB = [];
const TESTS = (function () {
  const $ = s => document.querySelector(s), D = TEST_DATA;
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const L = 'ABCD', opt = o => String(o).replace(/^[A-D]\)\s*/, '');
  let root, cfg, view = { paper: 'st', kind: 'pyq', unit: null, mode: 'exam' }, run = null, clock = null;

  // ───── question files ─────
  const got = {};
  const file = f => got[f] || (got[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => { delete got[f]; s.remove(); no(new Error(f)); }; document.body.appendChild(s); }));
  const P1U = D.p1.units.map(u => u.id), STU = D.st.units.map(u => u.id);
  const P1ALL = P1U.concat('p1_ga').map(u => 'qb_' + u + '.js'), PYQ = ['qb_pyq_stat1.js', 'qb_pyq_stat2.js'];
  const bank = {};                                                  // unit → questions, built once
  const S2 = {}; Object.entries(D.p2).forEach(([k, s]) => { S2[s.code] = s; });   // Paper 2 of the six subjects: 'ec' is Economics, 'co' is Commerce and so on
  const byUnit = (list, u) => list.filter(q => q.unit === u);
  const p1unit = u => bank[u] || (bank[u] = byUnit(PAPER1_QB, u).sort((a, b) => order(a.paper) - order(b.paper) || a.no - b.no));
  const stunit = u => bank[u] || (bank[u] = byUnit(MASTER_QB, u));
  const p2unit = u => bank[u] || (bank[u] = byUnit(PAPER2_QB, u));
  const pyqunit = u => bank['pyq' + u] || (bank['pyq' + u] = byUnit(STAT_PYQ, u));
  const place = {}; D.p1.papers.forEach((p, i) => { place[p[0]] = i; }); const order = k => place[k];

  // groups that belong together (a passage or a table with its questions) are never cut
  function sets(list, size, keep) {
    if (!keep) { const o = []; for (let i = 0; i < list.length; i += size) o.push(list.slice(i, i + size)); if (o.length > 1 && o[o.length - 1].length < 5) o[o.length - 2] = o[o.length - 2].concat(o.pop()); return o; }
    const o = []; let cur = [], last = null;
    for (const q of list) { if (q.paper !== last && cur.length >= size) { o.push(cur); cur = []; } cur.push(q); last = q.paper; }
    if (cur.length) { if (cur.length < 5 && o.length) o[o.length - 1] = o[o.length - 1].concat(cur); else o.push(cur); }
    return o;
  }
  const count = (n, size) => { const k = Math.ceil(n / size); return k > 1 && n % size && n % size < 5 ? k - 1 : k; };
  const KEEP = { p1_u3: 1, p1_u7: 1 }, P1SET = 15, STSET = 30, PQSET = 20, TSET = 20, P2SET = 20, P2MOCKS = 2;
  const topicOf = {}, unitOf = {}; [D.st, ...Object.values(D.p2), D.p1].forEach(p => p.units.forEach(u => { unitOf[u.id] = u; u.topics.forEach(t => { topicOf[t[0]] = { name: t[1], unit: u.id, n: t[2], pyq: t[3] }; }); }));
  const ORDER = Object.keys(unitOf);
  const p1sets = u => unitOf[u].keep ? unitOf[u].keep[0].length : count(unitOf[u].n, P1SET);

  // ───── every test has an id, so the result can be saved: paper:kind:what:number ─────
  function def(id) {
    const [p, k, x, n] = id.split(':'), i = +n, st = p === 'st';
    if (S2[p]) return def2(id, S2[p], k, x, i);
    if (k === 'paper') { const q = (st ? D.st : D.p1).papers.find(y => y[0] === x); return { id, kind: 'pyq', name: (st ? '' : 'Paper 1 · ') + q[1], min: st ? 120 : 60, files: st ? [PYQ[q[4] - 1]] : P1ALL, get: () => (st ? STAT_PYQ : PAPER1_QB).filter(y => y.paper === x).sort((a, b) => a.no - b.no) }; }
    if (k === 'unit') { const u = unitOf[x], nm = (st ? '' : 'Paper 1 · ') + 'Unit ' + u.num + ' · Set ' + i; return { id, kind: 'unit', name: nm, sub: u.title, files: ['qb_' + x + '.js'], per: st ? 60 : 72, get: () => sets(st ? stunit(x) : p1unit(x), st ? STSET : P1SET, KEEP[x])[i - 1] }; }
    if (k === 'upyq') { const u = unitOf[x]; return { id, kind: 'unit', name: 'Unit ' + u.num + ' · PYQ Set ' + i, sub: u.title, files: PYQ, per: 72, get: () => sets(pyqunit(x), PQSET)[i - 1] }; }
    if (k === 'topic') { const t = topicOf[x]; return { id, kind: 'topic', name: t.name + ' · Set ' + i, sub: 'Unit ' + unitOf[t.unit].num, files: ['qb_' + t.unit + '.js'].concat(st && t.pyq ? PYQ : []), per: st ? 60 : 72, get: () => sets((st ? pyqunit(t.unit) : []).concat(st ? stunit(t.unit) : p1unit(t.unit)).filter(q => q.t === x), TSET, KEEP[t.unit])[i - 1] }; }
    if (k === 'mock') return st
      ? { id, kind: 'mock', name: 'Full Mock ' + i, sub: 'All 10 units', min: 120, files: STU.map(u => 'qb_' + u + '.js'), get: () => [].concat(...STU.map(u => stunit(u).slice((i - 1) * 10, i * 10))) }
      : { id, kind: 'mock', name: 'Paper 1 · Full Mock ' + i, sub: 'All 10 units', min: 60, files: P1ALL, get: () => [].concat(...['p1_u7', 'p1_u1', 'p1_u2', 'p1_u4', 'p1_u5', 'p1_u6', 'p1_u8', 'p1_u9', 'p1_u10', 'p1_u3'].map(u => KEEP[u] ? p1unit(u).filter(q => q.paper === fives(u)[i - 1]) : p1unit(u).slice((i - 1) * 5, i * 5))) };
    if (k === 'surprise') return { id, kind: 'surprise', name: (st ? '' : 'Paper 1 · ') + 'Surprise Test · ' + x + ' questions', per: 72, files: st ? STU.map(u => 'qb_' + u + '.js') : P1ALL, get: () => shuffle((st ? MASTER_QB : PAPER1_QB).filter(q => !/data|passage|p1-quote|p1-blk/.test(q.q.slice(0, 400)))).slice(0, +x) };
  }
  // Paper 2 of a subject: 20 questions in each unit, 5 in each topic
  function def2(id, s, k, x, i) {
    const files = ['qb_' + s.code + '.js'];
    if (k === 'unit') { const u = unitOf[x]; return { id, kind: 'unit', name: 'Paper 2 · Unit ' + u.num + ' · Set ' + i, sub: u.title, files, per: 72, get: () => sets(p2unit(x), P2SET)[i - 1] }; }
    if (k === 'topic') { const t = topicOf[x]; return { id, kind: 'topic', name: t.name + ' · Set ' + i, sub: 'Unit ' + unitOf[t.unit].num, files, per: 72, get: () => sets(p2unit(t.unit).filter(q => q.t === x), TSET)[i - 1] }; }
    // the questions of every topic are shared between the full mocks, so no question comes twice
    if (k === 'mock') return { id, kind: 'mock', name: 'Paper 2 · Full Mock ' + i, sub: 'All 10 units', min: 120, files, get: () => [].concat(...s.units.map(u => p2unit(u.id).filter((_, j) => j % P2MOCKS === i - 1).slice(0, 10))) };
    if (k === 'surprise') return { id, kind: 'surprise', name: 'Paper 2 · Surprise Test · ' + x + ' questions', per: 72, files, get: () => shuffle([].concat(...s.units.map(u => p2unit(u.id)))).slice(0, +x) };
  }
  // papers that have all five questions of a passage or table unit
  const fives = u => bank['f' + u] || (bank['f' + u] = D.p1.papers.map(p => p[0]).filter(k => p1unit(u).filter(q => q.paper === k).length === 5));
  const P1MOCKS = D.p1.mocks, STMOCKS = 40;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ───── formulas ─────
  function math(el) {
    if (!window.renderMathInElement) { if (el && (el._try = (el._try || 0) + 1) < 40) setTimeout(() => math(el), 250); return; }
    try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }], throwOnError: false }); } catch (e) {}
  }

  // ───── list of tests ─────
  const past = id => window.PERF ? PERF.best(id) : null;
  function card(id, title, n, min, note) {
    const b = past(id);
    return `<button type="button" class="ts-card" data-test="${E(id)}"><b>${title}</b><span>${n ? n + ' questions' : ''}${min && view.mode === 'exam' ? ' · ' + min + ' minutes' : ''}${note ? (n ? ' · ' : '') + note : ''}</span>${b !== null ? `<em class="ts-done"><i class="ic ic-circle-check"></i> Best score ${b}%</em>` : ''}</button>`;
  }
  const mins = (n, per) => Math.max(5, Math.round(n * per / 60));
  const sizes = (n, size) => { const k = count(n, size); return Array.from({ length: k }, (_, i) => i < k - 1 ? size : n - size * (k - 1)); };
  const KINDS = [['pyq', 'PYQ papers', 'ic-calendar-days'], ['mock', 'Mock tests', 'ic-clipboard-list'], ['unit', 'Unit-wise', 'ic-book'], ['topic', 'Topic-wise', 'ic-target'], ['surprise', 'Surprise tests', 'ic-zap']];

  function list() {
    stop(); run = null; document.body.classList.remove('ts-exam');
    const st = view.paper === 'st', p2 = view.paper === 'p2', d = p2 ? D.p2[cfg.sub] : st ? D.st : D.p1, pre = p2 ? d.code : st ? 'st' : 'p1'; if (!view.unit || !d.units.some(u => u.id === view.unit)) view.unit = d.units[0].id;
    let h = `<div class="ts-head"><h2>Test Series</h2><p>Every answer has an explanation. Your score, strong topics and weak topics are kept in <button type="button" class="ts-link" data-go="perf">My Performance</button>.</p></div>`;
    h += `<div class="ts-switch" role="group" aria-label="Paper">${cfg.st ? `<button type="button" data-paper="st" class="${st ? 'on' : ''}">${cfg.kset ? 'Paper II: Statistics' : 'Paper 2: Statistics'}</button>` : cfg.sub ? `<button type="button" data-paper="p2" class="${p2 ? 'on' : ''}">Paper 2: ${E(D.p2[cfg.sub].name)}</button>` : ''}<button type="button" data-paper="p1" class="${view.paper === 'p1' ? 'on' : ''}">${cfg.kset ? 'Paper I practice (UGC NET Paper 1 questions)' : 'Paper 1'}</button></div>`;
    h += `<div class="ts-mode" role="radiogroup" aria-label="Test mode"><label><input type="radio" name="ts-mode" value="exam" ${view.mode === 'exam' ? 'checked' : ''}><span><b>Exam mode</b> With timer. Answers after you submit.</span></label><label><input type="radio" name="ts-mode" value="practice" ${view.mode === 'practice' ? 'checked' : ''}><span><b>Normal practice</b> No timer. The answer shows after each question.</span></label></div>`;
    h += `<div class="ts-kinds" role="group" aria-label="Test type">${KINDS.map(k => `<button type="button" data-kind="${k[0]}" class="${view.kind === k[0] ? 'on' : ''}"><i class="ic ${k[2]}"></i> ${k[1]}</button>`).join('')}</div><div class="ts-body">`;
    const pick = `<label class="ts-pick">Choose a unit <select data-unit>${d.units.map(u => `<option value="${u.id}" ${u.id === view.unit ? 'selected' : ''}>Unit ${u.num}: ${E(u.title)}</option>`).join('')}</select></label>`, U = unitOf[view.unit], per = st ? 60 : 72;
    if (p2) h += `<p class="ts-note">${d.units.reduce((a, u) => a + u.n, 0)} practice questions at UGC NET level, written for STATUP. They are not previous year questions.</p>`;
    if (p2 && view.kind === 'pyq') {
      h += `<div class="ts-soon"><i class="ic ic-hourglass"></i><div><b>Paper 2 PYQ tests are coming soon</b><p>They will be made from the original UGC NET ${E(d.name)} papers. Unit-wise, topic-wise and mock tests are ready now.</p><button type="button" class="ts-btn" data-kind="unit">Open unit-wise tests</button></div></div>`;
    } else if (view.kind === 'pyq') {
      const g = []; d.papers.forEach(p => { let x = g.find(y => y[0] === p[2]); if (!x) g.push(x = [p[2], []]); x[1].push(p); });
      h += g.map(([t, a]) => `<h3>${st ? E(t) : E(t) + ' session'}</h3>${st && t !== 'UGC NET' ? '<p class="ts-note">These papers also have some questions outside the UGC NET syllabus, such as numerical analysis and computers.</p>' : ''}<div class="ts-grid">${a.map(p => card((st ? 'st' : 'p1') + ':paper:' + p[0], E(p[1]), p[3], st ? 120 : 60)).join('')}</div>`).join('');
    } else if (view.kind === 'mock') {
      const n = p2 ? P2MOCKS : st ? STMOCKS : P1MOCKS, big = st || p2;
      h += `<h3>Full syllabus mock tests</h3><p class="ts-note">${big ? '100 questions, 10 from each unit.' : '50 questions, 5 from each unit, made only from previous year questions.'}</p><div class="ts-grid small">${Array.from({ length: n }, (_, i) => card(pre + ':mock:all:' + (i + 1), 'Mock ' + (i + 1), big ? 100 : 50, big ? 120 : 60)).join('')}</div>`;
    } else if (view.kind === 'unit') {
      h += pick;
      if (st && U.pyq >= 5) h += `<h3>Previous year questions</h3><div class="ts-grid small">${sizes(U.pyq, PQSET).map((n, i) => card('st:upyq:' + U.id + ':' + (i + 1), 'PYQ Set ' + (i + 1), n, mins(n, 72))).join('')}</div>`;
      h += `<h3>${st || p2 ? 'Practice questions' : 'Previous year questions'}</h3><div class="ts-grid small">${(U.keep ? U.keep[0] : sizes(U.n, p2 ? P2SET : st ? STSET : P1SET)).map((n, i) => card(pre + ':unit:' + U.id + ':' + (i + 1), 'Set ' + (i + 1), n, mins(n, per))).join('')}</div>`;
    } else if (view.kind === 'topic') {
      h += pick + (U.topics.length ? U.topics.map(t => { const n = t[2] + t[3]; return `<section class="ts-topic"><h3>${E(t[1])}</h3><p class="ts-note">${n} questions${st && t[3] ? ', ' + t[3] + ' from previous year papers' : ''}</p><div class="ts-chips">${(U.keep ? U.keep[1] : sizes(n, TSET)).map((m, i) => { const id = pre + ':topic:' + t[0] + ':' + (i + 1), b = past(id); return `<button type="button" data-test="${id}">Set ${i + 1}${b !== null ? ` <em>${b}%</em>` : ''}</button>`; }).join('')}</div></section>`; }).join('') : '<p class="ts-note">No topic tests for this unit yet.</p>');
    } else {
      h += `<h3>Surprise tests</h3><p class="ts-note">New random questions every time.</p><div class="ts-grid small">${(st ? [5, 10, 20, 30, 50] : [10, 20, 50]).map(n => card(pre + ':surprise:' + n, n + ' questions', 0, mins(n, 72), 'all units')).join('')}</div>`;
    }
    root.innerHTML = h + '</div><p class="ts-wait" hidden></p>';
  }
  // ───── start ─────
  function start(id, mode) {
    const d = def(id), w = $('.ts-wait'); if (!d) return;
    if (w) { w.hidden = false; w.textContent = 'Loading questions…'; }
    Promise.all(d.files.map(file)).then(() => {
      const qs = (d.get() || []).filter(Boolean); if (!qs.length) throw new Error('empty');
      const min = d.min || mins(qs.length, d.per);
      run = { open: innerWidth >= 1000, d, id, mode: mode || view.mode, qs, ans: qs.map(() => null), seen: qs.map(() => false), mark: qs.map(() => false), used: qs.map(() => 0), i: 0, t0: Date.now(), left: min * 60, min, at: Date.now() };
      document.body.classList.add('ts-exam'); draw();
      if (run.mode === 'exam') tick();
      root.scrollIntoView({ block: 'start', behavior: 'instant' });
    }).catch(() => { if (w) w.textContent = 'The questions did not load. Check your internet and press the test again.'; });
  }
  const good = (q, a) => a !== null && (a === q.ans || !!(q.alt && q.alt.includes(a)));
  function stop() { clearInterval(clock); clock = null; }
  const mmss = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.floor(s % 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  function tick() {
    stop(); const end = Date.now() + run.left * 1000;
    const f = () => { if (!run) return stop(); run.left = Math.max(0, Math.round((end - Date.now()) / 1000)); const t = $('.tx-time b'); if (t) { t.textContent = mmss(run.left); t.parentElement.classList.toggle('low', run.left < 300); } if (!run.left) finish(); };
    f(); clock = setInterval(f, 500);
  }
  const spend = () => { const n = Date.now(); run.used[run.i] += Math.min(600, (n - run.at) / 1000); run.at = n; };

  // ───── question screen ─────
  function draw() {
    const r = run, q = r.qs[r.i], pr = r.mode === 'practice', a = r.ans[r.i], shown = pr && a !== null; r.seen[r.i] = true;
    const state = i => r.ans[i] !== null ? (pr ? (good(r.qs[i], r.ans[i]) ? 'right' : 'wrong') : r.mark[i] ? 'both' : 'done') : r.mark[i] ? 'mark' : r.seen[i] ? 'seen' : '';
    root.innerHTML = `<div class="tx-top"><div><b>${E(r.d.name)}</b><span>${pr ? 'Normal practice' : 'Exam mode'} · ${r.qs.length} questions<i> · 2 marks each, no negative marks</i></span></div>${pr ? '' : `<div class="tx-time" role="timer"><i class="ic ic-timer"></i> <b>${mmss(r.left)}</b></div>`}<button type="button" class="ts-btn light" data-x="exit">Exit</button></div>
<div class="tx-wrap"><div class="tx-main"><div class="tx-no">Question ${r.i + 1} of ${r.qs.length}${q.paper && r.d.kind !== 'pyq' ? ' <span>' + E(src(q)) + '</span>' : ''}</div><div class="tx-q">${q.q}</div>
<div class="tx-opts" role="group" aria-label="Options">${q.opts.map((o, k) => `<button type="button" data-a="${k}" class="${shown ? (good(q, k) ? 'right' : k === a ? 'wrong' : '') : a === k ? 'on' : ''}" aria-pressed="${a === k}" ${shown ? 'disabled' : ''}><b>${L[k]}</b><span>${opt(o)}</span></button>`).join('')}</div>
${shown ? `<div class="tx-exp ${good(q, a) ? 'ok' : 'no'}"><b>${good(q, a) ? 'Correct' : 'Not correct. The answer is ' + L[q.ans]}</b><div>${q.exp}</div></div>` : ''}
<div class="tx-nav"><button type="button" class="ts-btn light" data-x="prev" ${r.i ? '' : 'disabled'}>Previous</button>${pr ? '' : `<button type="button" class="ts-btn light" data-x="clear" ${a === null ? 'disabled' : ''}>Clear answer</button><button type="button" class="ts-btn light" data-x="mark">${r.mark[r.i] ? 'Remove mark' : 'Mark for review'}</button>`}${r.i < r.qs.length - 1 ? '<button type="button" class="ts-btn" data-x="next">' + (pr ? 'Next' : 'Save and next') + '</button>' : `<button type="button" class="ts-btn" data-x="submit">${pr ? 'Finish' : 'Submit test'}</button>`}</div></div>
<aside class="tx-side"><details ${r.open ? 'open' : ''}><summary>All questions <span>${r.ans.filter(x => x !== null).length} answered</span></summary><div class="tx-pal">${r.qs.map((_, i) => `<button type="button" data-i="${i}" class="${state(i)}${i === r.i ? ' here' : ''}" aria-label="Question ${i + 1}">${i + 1}</button>`).join('')}</div>${pr ? '<ul class="tx-key"><li><i class="right"></i>Correct</li><li><i class="wrong"></i>Wrong</li><li><i class="seen"></i>Not answered</li></ul>' : '<ul class="tx-key"><li><i class="done"></i>Answered</li><li><i class="seen"></i>Not answered</li><li><i class="mark"></i>Marked</li><li><i></i>Not visited</li></ul>'}</details><button type="button" class="ts-btn wide" data-x="submit">${pr ? 'Finish practice' : 'Submit test'}</button></aside></div>
<dialog class="tx-ask"></dialog>`;
    const det = root.querySelector('.tx-side details'); det.ontoggle = () => { r.open = det.open; };
    math(root.querySelector('.tx-main'));
  }
  const NAMES = {}; D.p1.papers.concat(D.st.papers).forEach(p => { NAMES[p[0]] = p[1]; });
  const src = q => 'Asked in: ' + (NAMES[q.paper] || '') + ', Q' + q.no;
  function go(i) { spend(); run.i = Math.max(0, Math.min(run.qs.length - 1, i)); draw(); const t = root.querySelector('.tx-main'); if (t.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  function ask(html, yes, no, act) {
    const d = root.querySelector('.tx-ask'); d.innerHTML = `<div>${html}</div><div class="tx-nav"><button type="button" class="ts-btn light" data-d="0">${no}</button><button type="button" class="ts-btn" data-d="1">${yes}</button></div>`;
    d.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; d.close(); if (b.dataset.d === '1') act(); }; d.showModal();
  }

  // ───── result ─────
  function finish() {
    if (!run) return; spend(); stop(); const r = run; r.done = true;
    const pr = r.mode === 'practice', res = { c: 0, w: 0, s: 0, u: {}, t: {} };
    r.qs.forEach((q, i) => {
      const k = q.bonus || good(q, r.ans[i]) ? 0 : r.ans[i] === null ? 2 : 1; res[['c', 'w', 's'][k]]++;
      if (unitOf[q.unit]) { (res.u[q.unit] = res.u[q.unit] || [0, 0, 0])[k]++; if (q.t && topicOf[q.t]) (res.t[q.t] = res.t[q.t] || [0, 0, 0])[k]++; }
    });
    const n = r.qs.length, sec = Math.round(pr ? r.used.reduce((a, b) => a + b, 0) : r.min * 60 - r.left);
    if (window.PERF && res.c + res.w) PERF.test({ id: r.id, name: r.d.name, kind: r.d.kind, mode: r.mode, n: pr ? res.c + res.w : n, c: res.c, w: res.w, s: res.s, sec, u: res.u, t: res.t });
    r.res = res; r.sec = sec; r.show = 'all'; document.body.classList.remove('ts-exam'); result();
    root.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  const pct = a => Math.round(a[0] / (a[0] + a[1] + a[2]) * 100);
  function result() {
    const r = run, x = r.res, n = r.qs.length, U = Object.entries(x.u).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])), T = Object.entries(x.t).sort((a, b) => pct(a[1]) - pct(b[1]));
    const bar = (name, a) => `<div class="tr-row"><span>${E(name)}</span><i><b style="width:${pct(a)}%"></b></i><em>${a[0]} of ${a[0] + a[1] + a[2]}</em></div>`;
    root.innerHTML = `<div class="ts-head"><h2>Your result</h2><p>${E(r.d.name)}${r.mode === 'practice' ? ' · Normal practice' : ''}</p></div>
<div class="tr-top"><div class="tr-score"><b>${x.c * 2}<small> / ${n * 2}</small></b><span>${Math.round(x.c / n * 100)}% marks</span></div><dl><div><dt>Correct</dt><dd>${x.c}</dd></div><div><dt>Wrong</dt><dd>${x.w}</dd></div><div><dt>Not answered</dt><dd>${x.s}</dd></div><div><dt>Time used</dt><dd>${mmss(r.sec)}</dd></div></dl></div>
<div class="tx-nav"><button type="button" class="ts-btn" data-x="again">Take it again</button><button type="button" class="ts-btn light" data-x="list">Back to tests</button><button type="button" class="ts-btn light" data-go="perf">My Performance</button></div>
${U.length > 1 ? `<section class="tr-box"><h3>Unit-wise result</h3>${U.map(([u, a]) => bar('Unit ' + unitOf[u].num + ': ' + unitOf[u].title, a)).join('')}</section>` : ''}
${T.length > 1 ? `<section class="tr-box"><h3>Topic-wise result, weakest first</h3>${T.slice(0, 14).map(([t, a]) => bar(topicOf[t].name, a)).join('')}</section>` : ''}
<section><h3>Answers and explanations</h3><div class="ts-chips tr-filter">${[['all', 'All', n], ['w', 'Wrong', x.w], ['s', 'Not answered', x.s], ['c', 'Correct', x.c]].map(f => `<button type="button" data-f="${f[0]}" class="${r.show === f[0] ? 'on' : ''}">${f[1]} (${f[2]})</button>`).join('')}</div><div class="tr-list"></div></section>`;
    answers();
  }
  function answers() {
    const r = run, box = root.querySelector('.tr-list'), ok = i => r.qs[i].bonus || good(r.qs[i], r.ans[i]) ? 'c' : r.ans[i] === null ? 's' : 'w';
    const idx = r.qs.map((_, i) => i).filter(i => r.show === 'all' || ok(i) === r.show); let at = 0;
    box.innerHTML = idx.length ? '' : '<p class="ts-note">Nothing here.</p>';
    const more = () => {
      const part = document.createElement('div');
      part.innerHTML = idx.slice(at, at += 15).map(i => { const q = r.qs[i], a = r.ans[i], k = ok(i); return `<article class="tr-q"><header><b>${i + 1}</b><span class="${k}">${q.bonus ? 'Dropped by NTA, marks given' : k === 'c' ? 'Correct' : k === 'w' ? 'Wrong' : 'Not answered'}</span></header><div class="tx-q">${q.q}</div><ul>${q.opts.map((o, j) => `<li class="${good(q, j) ? 'right' : j === a ? 'wrong' : ''}"><b>${L[j]}</b><span>${opt(o)}</span>${good(q, j) ? '<em>Answer</em>' : j === a ? '<em>Your answer</em>' : ''}</li>`).join('')}</ul><div class="tx-exp"><b>Explanation</b><div>${q.exp}</div></div>${window.AI && AI.ready() ? `<button type="button" class="ts-btn light tr-ask" data-ask="${i}"><i class="ic ic-lightbulb"></i> Ask the AI Tutor</button>` : ''}</article>`; }).join('');
      box.appendChild(part); math(part);
      const old = box.querySelector('.tr-more'); if (old) old.remove();
      if (at < idx.length) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ts-btn light tr-more'; b.textContent = `Show more (${idx.length - at} left)`; b.onclick = more; box.appendChild(b); }
    };
    if (idx.length) more();
  }

  // ───── clicks ─────
  function click(e) {
    const b = e.target.closest('button'); if (!b || !root.contains(b) || b.closest('dialog')) return; const d = b.dataset;
    if (d.ask !== undefined) { AI.about(run.qs[+d.ask], run.ans[+d.ask], j => good(run.qs[+d.ask], j)); return; }
    if (d.go === 'perf') { if (run && !run.done) return; cfg.go('perf'); return; }
    if (d.paper) { view.paper = d.paper; view.unit = null; return list(); }
    if (d.kind) { view.kind = d.kind; return list(); }
    if (d.test) return start(d.test);
    if (d.f) { run.show = d.f; root.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); return answers(); }
    if (d.i !== undefined) return go(+d.i);
    if (d.a !== undefined) { run.ans[run.i] = +d.a; if (run.mode === 'practice') spend(); return draw(); }
    const r = run, left = r && r.ans.filter(x => x === null).length;
    if (d.x === 'prev') go(r.i - 1); else if (d.x === 'next') go(r.i + 1);
    else if (d.x === 'clear') { r.ans[r.i] = null; draw(); } else if (d.x === 'mark') { r.mark[r.i] = !r.mark[r.i]; draw(); }
    else if (d.x === 'submit') { if (r.mode === 'practice' && !left) return finish(); ask(`<b>${r.mode === 'practice' ? 'Finish this practice?' : 'Submit the test?'}</b><p>${r.qs.length - left} answered, ${left} not answered.</p>`, r.mode === 'practice' ? 'Finish' : 'Submit', 'Go back', finish); }
    else if (d.x === 'exit') ask('<b>Leave this test?</b><p>Your answers in this test will not be saved.</p>', 'Leave', 'Stay', () => { list(); root.scrollIntoView({ block: 'start', behavior: 'instant' }); });
    else if (d.x === 'again') start(r.id, r.mode); else if (d.x === 'list') { list(); root.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  }
  addEventListener('beforeunload', e => { if (run && !run.done) { e.preventDefault(); e.returnValue = ''; } });

  return {
    // el: where the tests show. o.st: Statistics tests. o.sub: course with Paper 2 tests of its own, for example 'economics'. o.go(name): opens another tab
    init(el, o) { root = el; cfg = o; view.paper = o.st ? 'st' : o.sub ? 'p2' : 'p1'; view.kind = o.sub ? 'unit' : 'pyq'; view.unit = null; run = null; if (!el._on) { el._on = true; el.addEventListener('click', click); el.addEventListener('change', e => { if (e.target.name === 'ts-mode') { view.mode = e.target.value; list(); } else if (e.target.matches('[data-unit]')) { view.unit = e.target.value; list(); } }); } list(); },
    open(kind, unit) { if (run && !run.done) return; view.kind = kind; if (unit) { view.paper = /^p1/.test(unit) ? 'p1' : /^u\d/.test(unit) ? 'st' : 'p2'; view.unit = unit; } list(); },
    close() { stop(); run = null; document.body.classList.remove('ts-exam'); if (root) root.innerHTML = ''; },
    refresh(keep) { if (!run || run.done && !keep) list(); },   // keep: leave an open result on the screen
    quit() { if (run) list(); },
    running: () => !!run && !run.done,
    topic: t => topicOf[t], unit: u => unitOf[u], units: p => (D.p2[p] || D[p]).units, paper: p => p === 'st' ? 'Statistics' : D.p2[p] ? 'Paper 2: ' + D.p2[p].name : 'Paper 1',
    counts2: k => { const u = D.p2[k].units; return { q: u.reduce((a, y) => a + y.n, 0), tests: P2MOCKS + u.reduce((a, y) => a + count(y.n, P2SET), 0) }; },
    counts: () => ({ p1q: D.p1.units.reduce((a, u) => a + u.n, D.p1.ga), p1papers: D.p1.papers.length, p1tests: D.p1.papers.length + P1MOCKS + D.p1.units.reduce((a, u) => a + p1sets(u.id), 0) }),
    def, file, start
  };
})();
