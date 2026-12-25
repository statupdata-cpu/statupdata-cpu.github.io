// Shows the notifications on the home page, the Notifications page and inside each course.
// They come from notifications.js and, when SHEET_URL is filled, also from the Notifications tab of your Google Sheet.
const NOTICES = (function () {
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const url = typeof SHEET_URL === 'string' && /^https?:\/\//.test(SHEET_URL.trim()) ? SHEET_URL.trim() : '';
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const nice = d => /^\d{4}-\d\d-\d\d$/.test(d) ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  const who = n => String(n.for || 'all').toLowerCase().split(/[,;]/).map(x => x.trim()).filter(Boolean);
  let sheet = null;
  const live = list => list.filter(n => n && n.title && (!n.until || n.until >= today()) && (!n.date || n.date <= today())).sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999'));
  function all() { const own = typeof NOTIFICATIONS === 'undefined' ? [] : NOTIFICATIONS; return live((sheet || []).concat(own)); }
  function load() {
    if (!url || sheet) return Promise.resolve();
    return fetch(url + (url.includes('?') ? '&' : '?') + 'get=notices').then(r => r.json()).then(r => { sheet = (r.notices || []).slice(0, 60); }).catch(() => { sheet = null; });
  }
  const href = l => l === 'REGISTER' ? 'register.html#form' : l === 'FACULTY' ? FACULTY_FORM : /^(https?:\/\/|mailto:|[\w-]+\.html)/.test(l || '') ? l : '';
  const card = n => { const h = href(n.link), f = n.date && (Date.parse(today()) - Date.parse(n.date)) / 864e5 < 7; return `<article class="nt-card"><div class="nt-meta"><b>${E(n.type || 'News')}</b><time datetime="${E(n.date)}">${nice(n.date)}</time>${f ? '<em>New</em>' : ''}</div><h3>${E(n.title)}</h3>${n.text ? `<p>${E(n.text).replace(/[\w.+-]+@[\w-]+\.[\w.]+\w/g, m => `<a href="mailto:${m}">${m}</a>`)}</p>` : ''}${n.until ? `<p class="nt-until">Until ${nice(n.until)}</p>` : ''}${h && n.button ? `<a class="btn primary small" href="${E(h)}" target="_blank" rel="noopener">${E(n.button)}</a>` : ''}</article>`; };
  const put = (el, list, none) => { el.innerHTML = list.length ? list.map(card).join('') : `<p class="nt-none">${none}</p>`; };
  // what a student has already seen, so the tab can show how many are new
  const key = c => 'statup_seen_' + c, mark = n => n.date + n.title;
  const seen = c => { try { return JSON.parse(localStorage.getItem(key(c))) || []; } catch (e) { return []; } };
  const forCourse = c => all().filter(n => who(n).includes(c)), general = () => all().filter(n => who(n).includes('all'));
  const bells = btn => [btn].concat([...document.querySelectorAll('.btn-bell')]);
  function badge(btn, c) { bells(btn).forEach(b => count(b, c)); }
  function count(btn, c) { const s = seen(c), n = forCourse(c).concat(general()).filter(x => !s.includes(mark(x))).length; let b = btn.querySelector('.nt-count'); if (!b) { b = document.createElement('span'); b.className = 'nt-count'; btn.appendChild(b); } b.textContent = n || ''; b.hidden = !n; if (n) b.setAttribute('aria-label', n + ' new'); }
  return {
    // home page and Notifications page
    page(el, max) { const f = () => put(el, general().slice(0, max || 99), 'No notifications now.'); f(); load().then(f); },
    // inside a course: el is the tab, btn is the tab button
    course(el, btn, c, name) {
      const f = () => { el.innerHTML = `<div class="ts-head"><h2>Notifications</h2></div><h3 class="pf-h">${E(name)}</h3><div class="nt-list"></div><h3 class="pf-h">For all courses</h3><div class="nt-list"></div>`; const l = el.querySelectorAll('.nt-list'); put(l[0], forCourse(c), 'No notifications for this course now.'); put(l[1], general(), 'No notifications now.'); badge(btn, c); };
      f(); load().then(f);
    },
    read(btn, c) { try { localStorage.setItem(key(c), JSON.stringify(forCourse(c).concat(general()).map(mark))); } catch (e) {} setTimeout(() => badge(btn, c), 1500); }
  };
})();
