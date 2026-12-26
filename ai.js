// AI Tutor (inside every course, after login) and Ask STATUP (the round button on the other pages).
// The questions go to your Google Sheet script, and the script asks Gemini. The Gemini key is only in the script, never here.
// Daily limits and the tab "AI Questions" are in the script. What the AI knows about STATUP is in ai-facts.txt.
const AI = window.AI = (function () {
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URLX = typeof SHEET_URL === 'string' && /^https?:\/\//.test(SHEET_URL.trim()) ? SHEET_URL.trim() : '';
  const PHONE = '919385362051', SITE = 'https://statupdata-cpu.github.io/';
  // Google allows a free Gemini key only for users outside Europe. With a paid key you can delete the test after &&
  const ON = (typeof AI_HELPER === 'undefined' || AI_HELPER) && !/^Europe\/(?!Moscow|Istanbul)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
  const wa = t => 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(t.slice(0, 900));
  const store = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, put: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} } };

  // ───── ready answers of Ask STATUP: they need no AI ─────
  const page = (f, t) => `<a href="${f}">${t}</a>`, form = 'register.html#form';
  const READY = {
    'Courses and fees': () => `<p>Fees of the 2027 courses. Every UGC NET subject course includes Paper 1.</p><table>${Object.keys(PROGRAMS).filter(k => PROGRAMS[k].fee).map(k => `<tr><td>${E(PROGRAMS[k].name.replace(' with Paper 1', ''))}</td><td class="n">${RUPEES(PROGRAMS[k].fee)}</td></tr>`).join('')}</table><p>${page(form, 'Open the registration form')}</p>`,
    'How to join': () => `<ol><li>Fill the short form on the ${page(form, 'Register page')}.</li><li>Pay and send the Google Form that opens next. Add your photo and payment screenshot there.</li><li>STATUP checks the payment and sends your student ID and password on WhatsApp.</li></ol>`,
    'Class dates': () => `<p>The 2027 batch classes run from 1 February to 1 June 2027, Monday to Friday. UGC NET courses stay open until the June 2027 exam.</p><p>For the class time, ${WA('Hello STATUP, what is the class time of the 2027 batch?', 'ask on WhatsApp')}.</p>`,
    'Login problem': () => `<p>Open your course page and write the roll number and password as STATUP sent them on WhatsApp.</p><p>Still not open? ${WA('Hello STATUP, I can not log in.\nMy full name:\nMy course:', 'Send your name and course on WhatsApp')}.</p>`,
    'Teach with STATUP': () => `<p>PG second year students and above can apply. ${FACULTY_FORM ? `<a href="${E(FACULTY_FORM)}" target="_blank" rel="noopener">Open the faculty form</a> or mail` : 'Mail'} your resume to <a href="mailto:${E(HR_MAIL)}">${E(HR_MAIL)}</a>. The last date is on the ${page('notifications.html', 'Notifications page')}.</p>`,
    'Workshops and projects': () => `<p>${page('workshops.html', 'Workshops')}: R, SPSS and Python.<br>${page('software.html', 'Software training')}: SPSS, R, Python, Excel, Jamovi and JASP.<br>${page('services.html', 'Project and dissertation support')}: from topic selection to report writing.</p>`,
  };
  function WA(t, words) { return `<a href="${E(wa(t))}" target="_blank" rel="noopener">${words}</a>`; }

  // ───── answer text → safe HTML with lists, tables and formulas ─────
  const HOST = /^https:\/\/(?:statupdata-cpu\.github\.io(?:\/|$)|wa\.me\/919385362051|chat\.whatsapp\.com\/GSRggKQTvtuJdV9gIQDZ7r|forms\.gle\/KV3rf8Y8UznTbmLS8|(?:[\w-]+\.)*nta\.(?:ac|nic)\.in(?:\/|$)|(?:www\.)?lbscentre\.(?:in|kerala\.gov\.in)(?:\/|$))/;
  const PAGES = /^(?:index|about|services|register|contact|workshops|software|videos|ugcmaterials|notifications|feedback|paper1|statnet|kset-statistics|ugcnet-(?:economics|commerce|english|masscomm|history|management))\.html$/;
  const link = (u, t) => PAGES.test(u) ? `<a href="${u}">${t}</a>` : HOST.test(u) ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t;
  function html(src, test) {   // test: a question of the Test Series, where every $ … $ is a formula
    const keep = [], hold = h => '\u0002' + (keep.push(h) - 1) + '\u0002';
    const tex = (m, d) => { m = m.trim(); try { if (window.katex) return hold(`<span class="${d ? 'ai-eq' : ''}">${katex.renderToString(m, { displayMode: d, throwOnError: false })}</span>`); } catch (e) {} return hold(`<code>${E(m)}</code>`); };
    let s = String(src).replace(/[\u0002\r]/g, '')
      .replace(/```[^\n]*\n([\s\S]*?)(?:```|$)/g, (x, c) => '\n' + hold(`<pre>${E(c.replace(/\n$/, ''))}</pre>`) + '\n')
      .replace(/`([^`\n]+)`/g, (x, c) => hold(`<code>${E(c)}</code>`))
      .replace(/\\\[([\s\S]+?)\\\]/g, (x, m) => tex(m, true)).replace(/\$\$([\s\S]+?)\$\$/g, (x, m) => tex(m, true)).replace(/\\\(([\s\S]+?)\\\)/g, (x, m) => tex(m, false))
      .replace(/\$(?=\S)([^$\n]{0,300}?\S)\$(?!\d)/g, (x, m) => test || /[\\^_=]|^[A-Za-z]$/.test(m) ? tex(m, false) : x);
    s = E(s);
    const line = t => t.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (x, w, u) => hold(link(u, w)))
      .replace(/https:\/\/[^\s<>"')]*[\w/]/g, u => hold(link(u, u.replace(/^https:\/\//, '')))).replace(/(^|[\s(])([\w-]+\.html)\b/g, (x, a, u) => PAGES.test(u) ? a + hold(link(u, u)) : x)
      .replace(/\b(?:statup\.data|hr\.statup)@gmail\.com\b/g, m => hold(`<a href="mailto:${m}">${m}</a>`))
      .replace(/\*\*(\S(?:[^*]*\S)?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*(\S(?:[^*\n]*\S)?)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');
    const out = [], L = s.split('\n'), cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => line(c.trim()));
    let p = [], list = null; const flush = () => { if (p.length) out.push('<p>' + p.join('<br>') + '</p>'); p = []; }, end = () => { if (list) out.push(`<${list.k}${list.k === 'ol' && list.from > 1 ? ` start="${list.from}"` : ''}>${list.li.map(x => '<li>' + x + '</li>').join('')}</${list.k}>`); list = null; };
    for (let i = 0; i < L.length; i++) {
      const t = L[i], m = /^(\s*)(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(t), h = /^#{1,6}\s+(.*)$/.exec(t);
      if (/^\s*\|.*\|/.test(t) && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(L[i + 1] || '')) {
        flush(); end(); const head = cells(t), rows = []; i++; while (/^\s*\|.*\|/.test(L[i + 1] || '')) rows.push(cells(L[++i]));
        out.push(`<div class="ai-table"><table><tr>${head.map(c => '<th>' + c + '</th>').join('')}</tr>${rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('')}</table></div>`);
      } else if (m) {
        flush(); const k = m[2] ? 'ol' : 'ul';
        if (list && m[1].length > 1 && list.li.length) list.li[list.li.length - 1] += '<br>' + (m[2] ? m[2] + '. ' : '– ') + line(m[3]);
        else { if (list && list.k !== k) end(); if (!list) list = { k, from: +(m[2] || 1), li: [] }; list.li.push(line(m[3])); }
      } else if (h) { flush(); end(); out.push('<h4>' + line(h[1].replace(/\*\*/g, '')) + '</h4>'); }
      else if (/^\s*(?:-{3,}|\*{3,})\s*$/.test(t)) { flush(); end(); }
      else if (!t.trim()) { flush(); if (list && !/^\s*(?:[-*•]|\d+[.)])\s+|^\s{2,}\S/.test(L[i + 1] || '')) end(); }
      else if (list && /^\s{2,}\S/.test(t)) list.li[list.li.length - 1] += '<br>' + line(t.trim());
      else { end(); p.push(line(t)); }
    }
    flush(); end();
    let r = out.join(''); for (let k = 0; k < 3 && /\u0002/.test(r); k++) r = r.replace(/\u0002(\d+)\u0002/g, (x, n) => keep[+n]);
    return r.replace(/<p>(<pre>[\s\S]*?<\/pre>)<\/p>/g, '$1');
  }
  // a question of the Test Series as plain text for the AI
  function plain(h) {
    const d = document.createElement('div'); d.innerHTML = String(h == null ? '' : h).replace(/<img[^>]*>/gi, ' [picture that the AI can not see] ').replace(/<br\s*\/?>|<\/(?:p|div|li|tr|h\d)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ');
    return d.textContent.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  }

  // ───── one chat ─────
  // o.mode 'tutor' or 'help'. The same chat box moves between the tab and the window over a test result
  function chat(o) {
    const el = document.createElement('div'); el.className = 'ai-chat'; const tutor = o.mode === 'tutor', id = 'ai-in-' + o.mode;
    let msgs = [], busy = false, item = null, left = null, stop = null;
    try { msgs = JSON.parse(store.get(o.key)) || []; } catch (e) {}
    el.innerHTML = `<div class="ai-log" role="log" aria-live="polite" tabindex="0" aria-label="Chat"></div>
<form class="ai-ask" novalidate><div class="ai-item" hidden><div class="ai-q" tabindex="0" aria-label="Question from your test"></div><button type="button" data-ai="drop" aria-label="Remove this question"><i class="ic ic-x"></i></button></div>
<label class="ai-sr" for="${id}">${tutor ? 'Your doubt' : 'Your question'}</label><div class="ai-row"><textarea id="${id}" rows="1" maxlength="1500" placeholder="${tutor ? 'Write your doubt here' : 'Write your question here'}"></textarea><button class="ai-send" aria-label="Send"><i class="ic ic-send"></i></button></div></form>
<div class="ai-foot"><span class="ai-left"></span><a class="ai-wa" target="_blank" rel="noopener"><i class="ic ic-message-circle"></i> ${tutor ? 'Ask a teacher' : 'Ask on WhatsApp'}</a><button type="button" data-ai="clear">Clear chat</button></div>
<p class="ai-note">AI (Google Gemini) can be wrong${tutor ? ', so check with your teacher' : ''}. STATUP and Google may read this chat: write no phone numbers, passwords or private details. For age 18 and above.</p>`;
    const $ = s => el.querySelector(s), log = $('.ai-log'), box = $('textarea');
    const grow = () => { box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight + 3, 170) + 'px'; };
    const lastAsk = () => { const m = msgs.filter(x => x.me).pop(); return m ? (m.item ? m.item.slice(0, 500) + '\n' : '') + m.text : ''; };
    const say = m => m.me ? `<div class="ai-me">${m.item ? `<div class="ai-q">${html(m.item, true)}</div>` : ''}<p>${E(m.text)}</p></div>` : `<div class="ai-bot">${m.ready && READY[m.ready] ? READY[m.ready]() : html(m.text)}</div>`;
    function draw(down) {
      const first = tutor ? `<div class="ai-hi"><b>Ask your doubt in ${E(o.name)}</b><p>Write in English, Malayalam or your own language.</p><div class="ai-chips">${o.chips().map(c => `<button type="button" data-fill="${E(c)}">${E(c)}</button>`).join('')}</div></div>`
        : `<div class="ai-hi"><b>What do you want to know?</b><div class="ai-chips">${Object.keys(READY).map(k => `<button type="button" data-ready="${k}">${k}</button>`).join('')}</div></div>`;
      log.innerHTML = first + msgs.map(say).join('') + (busy ? '<div class="ai-bot ai-wait"><span></span><span></span><span></span><em>Writing the answer…</em></div>' : stop ? `<div class="ai-bot ai-stop"><p>${stop.t}</p>${stop.again ? '<button type="button" data-ai="again">Try again</button>' : ''}</div>` : '');
      $('.ai-left').textContent = left === null ? '' : left + ' left today';
      const q = lastAsk(); $('.ai-wa').href = wa((tutor ? 'STATUP ' + o.name + '\nMy doubt: ' : 'Hello STATUP, ') + q); $('[data-ai=clear]').hidden = !msgs.length;
      $('.ai-item').hidden = !item; if (item) $('.ai-item .ai-q').innerHTML = html(item, true); $('.ai-send').disabled = busy;
      if (down && msgs.length) { const l = log.querySelectorAll('.ai-me'); const m = l[l.length - 1]; log.scrollTop = m ? m.offsetTop - log.offsetTop - 12 : log.scrollHeight; }
    }
    const save = () => store.put(o.key, msgs.length ? JSON.stringify(msgs.slice(-20)) : null);
    const WHY = {
      off: tutor ? 'The AI Tutor is not open now. Press "Ask a teacher" below and your doubt goes to STATUP on WhatsApp.' : 'I have no ready answer for this now. Press "Ask on WhatsApp" below and your question goes to STATUP.',
      login: 'Your login is not active now. Log out, log in again and ask once more.',
      limit: 'You used all your questions for today. New ones open tomorrow. For now press "Ask a teacher" below.',
      total: tutor ? 'The AI Tutor reached its limit for today. It opens again tomorrow. For now press "Ask a teacher" below.' : 'Many people asked today, so the AI rests until tomorrow. Press "Ask on WhatsApp" below and your question goes to STATUP.',
      busy: 'Many students are asking now. Wait one minute and try again.',
      refused: 'The AI gave no answer to this. Write it in another way, or ask on WhatsApp.',
      net: 'The answer did not come. Check your internet and try again.',
    };
    async function ask() {
      const m = msgs[msgs.length - 1]; if (busy || !m || !m.me) return; busy = true; stop = null; draw(true);
      const past = msgs.slice(0, -1).filter(x => !x.ready).slice(-6).map(x => ({ me: !!x.me, text: ((x.item ? x.item + '\n' : '') + x.text).slice(0, 1800) })); let why = 'net', r = null;
      const wait = new AbortController(), t = setTimeout(() => wait.abort(), 90000);
      try {
        if (!URLX || !ON) why = 'off';
        else {
          const who = tutor ? await o.pass() : {};
          if (!who) why = 'login'; else { r = await (await fetch(URLX, { method: 'POST', signal: wait.signal, body: JSON.stringify(Object.assign({ do: 'ask', mode: o.mode, q: m.text, item: m.item || '', past }, tutor ? { key: o.course, code: who.code, proof: who.proof, roll: who.roll, weak: o.weak().join('; ') } : {})) })).json(); why = r.ok ? '' : WHY[r.why] ? r.why : r.why === 'error' ? 'net' : 'off'; }
        }
      } catch (e) { why = 'net'; }
      clearTimeout(t); busy = false; if (!msgs.includes(m)) return;
      if (!why) { msgs.push({ text: r.text }); if (typeof r.left === 'number') left = r.left; } else { if (why === 'limit') left = 0; stop = { t: WHY[why], again: why === 'busy' || why === 'net' }; }
      save(); draw(true);
    }
    function send(t) { t = t.trim(); if (busy || !t) return; const l = msgs[msgs.length - 1]; if (l && l.me) msgs.pop(); msgs.push(item ? { me: 1, text: t, item } : { me: 1, text: t }); item = null; box.value = ''; grow(); save(); ask(); }
    el.addEventListener('submit', e => { e.preventDefault(); send(box.value); box.focus({ preventScroll: true }); });
    box.addEventListener('input', grow);
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); send(box.value); } });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.fill) { box.value = d.fill; grow(); box.focus(); } else if (d.ready) { if (busy) return; stop = null; const l = msgs[msgs.length - 1]; if (l && l.me) msgs.pop(); msgs.push({ me: 1, text: d.ready, ready: 1 }, { ready: d.ready, text: '' }); save(); draw(true); }
      else if (d.ai === 'clear') { msgs = []; stop = null; item = null; save(); draw(); box.focus(); } else if (d.ai === 'drop') { item = null; draw(); } else if (d.ai === 'again') ask();
    });
    draw(true);
    return { el, draw, focus: () => box.focus(), about(t, q) { item = t; stop = null; box.value = q; draw(true); log.scrollTop = log.scrollHeight; setTimeout(grow); }, clear() { msgs = []; save(); } };
  }

  // ───── window: from the right side on a computer, full screen on a phone ─────
  let win = null;
  function open_(title, c, home) {
    if (!win) {
      win = document.createElement('dialog'); win.className = 'ai-win'; win.innerHTML = '<div class="ai-top"><h2></h2><button type="button" aria-label="Close"><i class="ic ic-x"></i></button></div><div class="ai-body"></div>';
      document.body.appendChild(win); win.querySelector('button').onclick = () => win.close(); win.addEventListener('click', e => { if (e.target === win) win.close(); });
    }
    win.onclose = () => { if (home) home.appendChild(c.el); };
    win.setAttribute('aria-label', title); win.querySelector('h2').textContent = title; win.querySelector('.ai-body').replaceChildren(c.el); if (!win.open) win.showModal(); c.draw(true);
  }

  // ───── AI Tutor in a course ─────
  let tutor = null, place = null, state = '';
  const soon = (i, t, p, b) => `<div class="ts-soon"><i class="ic ${i}"></i><div><b>${t}</b><p>${p}</p>${b || ''}</div></div>`;
  function open(el, course, name, who) {
    if (win && win.open) win.close();
    el.innerHTML = '<div class="ts-head"><h2>AI Tutor</h2><p>Ask about any topic, a formula or a question. It explains step by step and gives practice questions.</p></div><div class="ai-place"></div>'; place = el.querySelector('.ai-place'); tutor = null; state = ''; button();
    if (who.guest) { place.innerHTML = soon('ic-lightbulb', 'The AI Tutor opens with your own student ID', 'The free login can not use it, because many people share that login. Join the course and ask your doubts here every day.', '<a class="btn primary small" href="register.html#form">Register</a>'); return; }
    let me = null; const weak = () => { try { return PERF.weak(); } catch (e) { return []; } };
    tutor = chat({ mode: 'tutor', course, name, key: 'statup_ai_' + course, weak, pass: async () => me || (me = await STATUP_AUTH.pass(course)), chips: () => weak().slice(0, 2).map(t => 'Explain ' + t + ' in simple words').concat(['Give me 5 practice questions with answers', 'Make a study plan for my exam']) });
    place.appendChild(tutor.el); state = 'on'; button();
  }
  function close() { if (win && win.open) win.close(); if (tutor) tutor.clear(); tutor = null; state = ''; if (place) place.innerHTML = ''; button(); }
  // from the answers of a test: q is the question, a is the answer of the student, right(j) tells if option j is correct
  function about(q, a, right) {
    if (!tutor) return; const opt = (o, j) => 'ABCD'[j] + ') ' + plain(o).replace(/^[A-D]\)\s*/, '');
    const ok = q.opts.map((o, j) => right(j) ? 'ABCD'[j] : '').filter(Boolean).join(' or ');
    tutor.about(plain(q.q) + '\n' + q.opts.map(opt).join('\n') + '\nOfficial answer: ' + (q.bonus ? 'dropped by NTA' : ok) + '\nMy answer: ' + (a === null || a === undefined ? 'not answered' : 'ABCD'[a]), 'Explain this question step by step.'); open_('AI Tutor', tutor, place); tutor.focus();
  }

  // ───── the round button: Ask STATUP, and AI Tutor after the login of a student ─────
  let fab = null, help = null;
  function button() { if (fab) fab.innerHTML = state === 'on' ? '<i class="ic ic-lightbulb"></i><span>AI Tutor</span>' : '<i class="ic ic-message-circle"></i><span>Ask STATUP</span>'; }
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof AI_HELPER !== 'undefined' && !AI_HELPER) return;
    fab = document.createElement('button'); fab.type = 'button'; fab.className = 'ai-fab'; button();
    fab.onclick = () => { if (state === 'on') { open_('AI Tutor', tutor, place); return; } help = help || chat({ mode: 'help', key: 'statup_ai_help' }); open_('Ask STATUP', help); };
    document.body.appendChild(fab);
    addEventListener('scroll', () => fab.classList.toggle('mini', scrollY > 160), { passive: true });   // small while you read, so it covers less
  });

  return { open, close, about, ready: () => state === 'on', html };
})();
