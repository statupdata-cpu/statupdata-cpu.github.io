// Draws the 2027 batch class plan from batch-2027-<course>.js
function renderBatch(el, plan) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = u => /^https?:\/\//.test(String(u || '').trim()) ? E(u.trim()) : '';
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); // date in India
  const nice = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : E(d); };
  const state = c => {
    const d = (c.date || '').trim(), dated = /^\d{4}-\d{2}-\d{2}$/.test(d);
    if (videoInfo(c.video) || link(c.video)) return ['rec', 'Recorded'];
    if (dated && d < today) return ['past', 'Completed'];
    if (dated && d === today) return ['live', 'Today'];
    if (d) return ['next', 'Upcoming'];
    if (link(c.live)) return ['live', 'Live class'];
    return ['tba', 'To be announced'];
  };
  const when = c => [c.date && nice(c.date.trim()), c.time && E(c.time)].filter(Boolean).join(', ');
  const card = (c, name, unit, kind) => {
    const [cls, label] = state(c), v = videoInfo(c.video), t = c.topics || [], w = when(c);
    let act = '';
    if (!v && link(c.video)) act = `<a class="btn primary small" href="${link(c.video)}" target="_blank" rel="noopener">Watch recording</a>`;
    else if (!v && link(c.live) && cls !== 'past') act = `<a class="btn live small" href="${link(c.live)}" target="_blank" rel="noopener"><i class="ic ic-radio"></i>Join live class</a>`;
    else if (cls === 'past') act = '<p class="bt-note">Recording not added yet.</p>';
    return `<article class="bt-card ${kind} is-${cls}">
      ${v ? `<div class="bt-video">${videoTile(v, unit + ' ' + name)}</div>` : ''}
      <div class="bt-top"><h4>${name}</h4><span class="bt-state">${label}</span></div>
      ${kind === 'content' ? (t.length ? `<ul>${t.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : '<p class="bt-note">Topics to be announced.</p>') : ''}
      ${w ? `<p class="bt-when"><i class="ic ic-calendar-days"></i>${w}</p>` : ''}
      ${c.teacher ? `<p class="bt-when"><i class="ic ic-user"></i>${E(c.teacher)}</p>` : ''}
      ${act}</article>`;
  };
  const range = u => { const d = [...u.content, ...u.mcq].map(c => c.date).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort(); return d.length ? batchDay(d[0]) + ' to ' + batchDay(d[d.length - 1]) : ''; };
  const all = { content: plan.units.flatMap(u => u.content), mcq: plan.units.flatMap(u => u.mcq) };
  const say = (n, w) => n + ' ' + w + (n === 1 ? '' : /s$/.test(w) ? 'es' : 's');
  el.innerHTML = `<div class="bt-head"><div><h2>2027 batch</h2><p>Unit-wise classes for ${E(plan.course)}. In every unit, the content classes come first and the MCQ discussion classes follow.</p>${range(all) ? `<p class="bt-facts"><b>${range(all)} 2027</b>, Monday to Friday. The time and join link appear on each card before the class.</p>` : ''}</div>
      <img src="3d-batch.webp" width="1600" height="1280" alt=""></div>
    <details class="bt-unit bt-table"><summary><span class="bt-title"><i class="ic ic-calendar-days"></i> Full timetable</span><span class="bt-count">All units on one page</span></summary><div class="bt-body">${batchTimetable(plan)}</div></details>` +
    plan.units.map((u, i) => `<details class="bt-unit"${i === 0 ? ' open' : ''}><summary><span class="unit-badge">Unit ${E(u.unit)}</span><span class="bt-title">${E(u.title)}</span><span class="bt-count">${range(u) || say(u.content.length, 'content class') + ', ' + say(u.mcq.length, 'MCQ discussion')}</span></summary>
      <div class="bt-body"><div class="bt-row">${u.content.map((c, k) => card(c, 'Class ' + (k + 1), 'Unit ' + E(u.unit), 'content')).join('')}</div>
      <h3 class="bt-sub">MCQ discussion classes</h3><div class="bt-row mcqs">${u.mcq.map((c, k) => card(c, 'MCQ ' + (k + 1), 'Unit ' + E(u.unit), 'mcq')).join('')}</div></div></details>`).join('');
}

// '2027-02-01' → '1 Feb'
function batchDay(d) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? +m[3] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m[2] - 1] : ''; }
// one row per unit, one column per class
function batchTimetable(plan) {
  const C = Math.max(...plan.units.map(u => u.content.length)), Q = Math.max(...plan.units.map(u => u.mcq.length));
  const th = (n, w) => Array.from({ length: n }, (_, i) => `<th>${w} ${i + 1}</th>`).join(''), td = (l, n, c) => Array.from({ length: n }, (_, i) => `<td class="${c}">${l[i] ? batchDay(l[i].date) || 'To be announced' : ''}</td>`).join('');
  return `<div class="tt-wrap"><table class="tt"><thead><tr><th>Unit</th>${th(C, 'Class')}${th(Q, 'MCQ')}</tr></thead><tbody>${plan.units.map(u => `<tr><th><b>${u.unit}</b> ${u.title.replace(/&/g, '&amp;')}</th>${td(u.content, C, 'c')}${td(u.mcq, Q, 'm')}</tr>`).join('')}</tbody></table></div>`;
}
