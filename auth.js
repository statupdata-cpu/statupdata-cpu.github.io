// STATUP course login. Checks a roll number and password against the scrambled lines in students.js.
const STATUP_AUTH = (function () {
  const SALT = 'statup-course-login-v1', ROUNDS = 600000, te = new TextEncoder(), td = new TextDecoder();
  const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  const b64 = b => btoa(String.fromCharCode(...b));
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const clean = r => String(r).trim().toUpperCase();

  async function keyFor(roll, pass) {
    if (!(window.crypto && crypto.subtle)) throw new Error('secure');
    const base = await crypto.subtle.importKey('raw', te.encode(clean(roll) + '\n' + String(pass).trim()), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(SALT), iterations: ROUNDS }, base, 384));
  }
  // proof that the login is right, for the feedback page (it cannot be turned back into the password)
  const sha = async b => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', b)));
  async function proofOf(raw) { const b = new Uint8Array(47); b.set(te.encode('statup-feedback')); b.set(raw.slice(16), 15); return sha(b); }
  async function unlock(course, roll, raw) {
    const id = hex(raw.slice(0, 8)), L = STATUP_LOGINS;
    let line = L.owner[id];
    if (!line) for (const batch of Object.values(L[course] || {})) if (batch[id]) { line = batch[id]; break; }
    if (!line) return null;
    const box = un64(line.split('.')[0]), key = await crypto.subtle.importKey('raw', raw.slice(16), 'AES-GCM', false, ['decrypt']);
    try {
      const d = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.slice(0, 12) }, key, box.slice(12))));
      return { roll: clean(roll), name: d.n, admin: !!d.a, demo: /^DEMO/.test(clean(roll)) };
    } catch (e) { return null; }
  }
  // Paper 1 and the UGC NET courses close after NET_ACCESS_UNTIL (students.js). Kerala SET has no end date.
  const ended = c => c !== 'kset' && Date.now() > Date.parse(NET_ACCESS_UNTIL + 'T23:59:59+05:30');
  const nice = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const lastDay = () => nice(NET_ACCESS_UNTIL);
  // the common login from students.js: null when it is removed or its last day is over
  const common = () => { const g = typeof COMMON_LOGIN === 'undefined' ? null : COMMON_LOGIN; return g && g.id && g.password && Date.now() <= Date.parse(g.until + 'T23:59:59+05:30') ? g : null; };
  const guest = (roll, pass) => { const g = common(); return g && clean(roll) === clean(g.id) && String(pass).trim() === String(g.password).trim() ? { roll: clean(g.id), name: 'Guest', admin: false, guest: true } : null; };
  const wasCommon = roll => typeof COMMON_LOGIN !== 'undefined' && COMMON_LOGIN && clean(roll) === clean(COMMON_LOGIN.id) && !common();
  const slot = c => 'statup_' + c;
  const put = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  const get = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const del = k => { try { sessionStorage.removeItem(k); } catch (e) {} };

  // shows the common login on a course login page
  function showCommon() {
    const g = common(), info = document.querySelector('.mock-login-info'); if (!g || !info) return;
    const E = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const box = document.createElement('div'); box.className = 'free-login';
    box.innerHTML = `<b>Free login until ${nice(g.until)}</b><p>See all course content with this ID and password.</p><dl><dt>Roll Number</dt><dd>${E(g.id)}</dd><dt>Password</dt><dd>${E(g.password)}</dd></dl><button type="button">Use this login</button>`;
    info.before(box);
    box.querySelector('button').onclick = () => {
      document.querySelector('#sn-login-roll, #login-roll').value = g.id; document.querySelector('#sn-login-pass, #login-pass').value = g.password;
      document.querySelector('#sn-login-btn, #login-btn').click();
    };
  }
  showCommon();

  return {
    lastDay,
    // returns {roll,name,admin} or null
    async login(course, roll, pass) {
      const g = guest(roll, pass); if (g) { put(slot('guest'), JSON.stringify([g.roll, String(pass).trim()])); return g; }
      const raw = await keyFor(roll, pass), who = await unlock(course, roll, raw);
      if (who) put(slot(who.admin ? 'owner' : course), JSON.stringify([who.roll, b64(raw)]));
      return who;
    },
    // stay logged in after a refresh (same browser tab). The owner and the common login stay logged in on every course page.
    async restore(course) {
      for (const k of [slot(course), slot('owner')]) {
        try { const [roll, raw] = JSON.parse(get(k)); const who = await unlock(course, roll, un64(raw)); if (who && (who.admin || !ended(course))) return who; } catch (e) {}
      }
      try { return guest(...JSON.parse(get(slot('guest')))); } catch (e) { return null; }
    },
    // feedback page: the student who is logged in now, or null. With an ID and password it checks those first.
    async student(courses, roll, pass) {
      for (const c of courses) {
        try {
          let raw, r = roll;
          if (roll) raw = await keyFor(roll, pass); else { const [a, b] = JSON.parse(get(slot(c))); r = a; raw = un64(b); }
          const who = await unlock(c, r, raw);
          if (who && !who.admin && !who.demo) return { course: c, roll: who.roll, name: who.name, code: hex(raw.slice(0, 8)), proof: await proofOf(raw) };
        } catch (e) { if (e.message === 'secure') throw e; }
      }
      return null;
    },
    // AI Tutor: the login of this browser tab, also for the owner and the dummy students. null for the free login
    async pass(course) {
      for (const k of [slot(course), slot('owner')]) {
        try { const [r, b] = JSON.parse(get(k)), raw = un64(b), who = await unlock(course, r, raw); if (who) return { roll: who.roll, code: hex(raw.slice(0, 8)), proof: await proofOf(raw) }; } catch (e) {}
      }
      return null;
    },
    logout(course) { del(slot(course)); del(slot('guest')); del(slot('owner')); },
    // used by add-student.html
    async line(roll, pass, name, owner) {
      const raw = await keyFor(roll, pass), iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await crypto.subtle.importKey('raw', raw.slice(16), 'AES-GCM', false, ['encrypt']);
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(owner ? { n: name, a: 1 } : { n: name }))));
      const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
      return { code: hex(raw.slice(0, 8)), text: `    '${hex(raw.slice(0, 8))}': '${b64(all)}${owner ? '' : '.' + await sha(te.encode(await proofOf(raw)))}',` };
    },
    // runs a login form: shows progress and a clear message
    async form(o) {
      const btn = o.button, old = btn.innerHTML, err = o.error, say = t => { err.innerHTML = t; err.style.display = 'block'; };
      if (btn.disabled) return;
      err.style.display = 'none';
      if (!o.roll.value.trim() || !o.pass.value.trim()) return say('Enter your roll number and password.');
      btn.disabled = true; btn.textContent = 'Checking…';
      try {
        const who = await STATUP_AUTH.login(o.course, o.roll.value, o.pass.value);
        const stop = who && ((o.check && o.check(who)) || (!who.admin && ended(o.course) && 'Access to this course ended on ' + lastDay() + '. Message STATUP on WhatsApp to continue.'));
        if (!who) say(wasCommon(o.roll.value) ? 'The free login is closed now. Use your own student ID, or message STATUP on WhatsApp to join.' : 'Invalid Roll Number or Password. Please try again.');
        else if (stop) { STATUP_AUTH.logout(o.course); say(stop); }
        else { o.pass.value = ''; o.done(who); }
      } catch (e) {
        say(e.message === 'secure' ? 'Login needs a secure page. Open this page with https:// at the start.' : 'Login did not work. Refresh the page and try again.');
      }
      btn.disabled = false; btn.innerHTML = old;
    }
  };
})();
