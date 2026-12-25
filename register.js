// STATUP registration: step 1 is the short form on this page, step 2 is the Google Form for payment (PROGRAMS in settings.js).
// The answers go to the Registrations tab of your Google Sheet. If they cannot be saved, the student still gets the Google Form.
(function () {
  const $ = id => document.getElementById(id), F = $('rgForm'); if (!F) return;
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URLX = typeof SHEET_URL === 'string' && /^https?:\/\//.test(SHEET_URL.trim()) ? SHEET_URL.trim() : '';
  const COURSE = ['statistics', 'economics', 'commerce', 'english', 'masscomm', 'history', 'management', 'paper1', 'kset'];
  const WA = 'https://wa.me/919385362051', KEEP = 'statup_reg';
  const say = (t, el) => { $('rgMsg').textContent = t; $('rgMsg').hidden = !t; document.querySelectorAll('#rgForm [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); if (el) { $(el).setAttribute('aria-invalid', 'true'); $(el).focus(); } };
  const store = v => { try { v ? localStorage.setItem(KEEP, JSON.stringify(v)) : localStorage.removeItem(KEEP); } catch (e) {} };
  const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch (e) { return null; } };

  // the list of programs
  const opt = k => `<option value="${k}">${E(PROGRAMS[k].name)}</option>`, all = Object.keys(PROGRAMS);
  $('rgCourse').innerHTML = '<option value="">Choose one</option>' + `<optgroup label="Exam courses">${all.filter(k => COURSE.includes(k) || k === 'population').map(opt).join('')}</optgroup><optgroup label="Workshops, software and support">${all.filter(k => !COURSE.includes(k) && k !== 'population').map(opt).join('')}</optgroup>`;
  $('rgFees').innerHTML = COURSE.filter(k => PROGRAMS[k] && PROGRAMS[k].fee).map(k => `<tr><td>${E(PROGRAMS[k].name)}</td><td>${RUPEES(PROGRAMS[k].fee)}</td></tr>`).join('');
  function view() {
    const k = $('rgCourse').value, p = PROGRAMS[k];
    $('rgFee').hidden = !p; $('rgCodeBox').hidden = !COURSE.includes(k);
    if (p) $('rgFee').innerHTML = p.fee ? `Fee: <b>${RUPEES(p.fee)}</b>. You pay in step 2.` : p.form ? 'If there is a fee, you see it in step 2.' : 'STATUP tells you the fee and the dates on WhatsApp.';
    $('rgGo').textContent = p && !p.form ? 'Send registration' : 'Save and go to payment';
  }
  $('rgCourse').onchange = view;
  function choose(k) { if (PROGRAMS[k]) $('rgCourse').value = k; again(); view(); }
  function again() { F.hidden = false; $('rgNext').hidden = true; say(''); }
  choose(new URLSearchParams(location.search).get('for'));
  // a Register button on this page opens the form with that program
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="register.html"]'); if (!a || !a.hash || a.hash !== '#form') return;
    e.preventDefault(); choose(new URLSearchParams(a.search).get('for')); $('form').scrollIntoView({ block: 'start' });
    setTimeout(() => ($('rgCourse').value ? $('rgName') : $('rgCourse')).focus({ preventScroll: true }), 300);
  });

  // step 2
  function next(k, saved, name) {
    const p = PROGRAMS[k], course = COURSE.includes(k), box = $('rgNext');
    let h = p.form ? `<h2>Step 2: ${course || k === 'population' ? 'Pay and finish' : 'Complete the form'}</h2>` : `<h2>${saved ? 'Registration received' : 'Send your registration on WhatsApp'}</h2>`;
    h += saved ? `<p class="fb-me"><i class="ic ic-circle-check" aria-hidden="true"></i><span>Your details are saved${name ? ', ' + E(name) : ''}.</span></p>` : p.form ? '<p>Your details could not be saved here. Please continue: the next form collects everything.</p>' : '<p>Your details could not be saved here. Please send your name and the program on WhatsApp.</p>';
    h += `<dl class="rg-sum"><dt>${course ? 'Course' : 'Program'}</dt><dd>${E(p.name)}</dd>${p.fee ? `<dt>Fee</dt><dd class="rg-big">${RUPEES(p.fee)}</dd>` : ''}</dl>`;
    if (p.form) h += `<a class="btn primary" id="rgPay" href="${E(p.form)}" target="_blank" rel="noopener">${course || k === 'population' ? 'Open the payment form' : 'Open the form'}</a><ul class="rg-list">${course ? '<li>Keep your passport size photo and payment screenshot ready.</li>' : ''}<li>Write the same name and WhatsApp number there.</li><li>Google can ask you to sign in.</li></ul><p><b>${course ? 'Your registration is complete only after you send that form.' : 'Send that form to finish.'}</b>${course ? ' We check your payment and send your student ID and password on WhatsApp.' : ''}</p>`;
    else h += saved ? '<p>STATUP will message you on WhatsApp about the dates and the fee.</p>' : `<a class="btn primary" href="${WA}?text=${encodeURIComponent('Registration: ' + p.name)}" target="_blank" rel="noopener">Open WhatsApp</a>`;
    h += `<p class="rg-foot"><a class="link" href="${WA}" target="_blank" rel="noopener">Ask STATUP on WhatsApp</a><button type="button" class="link" id="rgMore">Register for another program</button></p>`;
    box.innerHTML = h; box.hidden = false; F.hidden = true; $('rgBack').hidden = true;
    $('rgMore').onclick = () => { again(); $('rgCourse').value = ''; view(); $('rgCourse').focus(); };
    $('form').scrollIntoView({ block: 'start' }); box.focus({ preventScroll: true });
  }
  // a student who closed the page after step 1 can go on
  const old = kept();
  if (old && PROGRAMS[old.k] && PROGRAMS[old.k].form && Date.now() - old.at < 14 * 864e5) {
    $('rgBackText').textContent = 'You registered for ' + PROGRAMS[old.k].name + '. Did you send the payment form?';
    $('rgBack').hidden = false; $('rgBackGo').onclick = () => next(old.k, true); $('rgBackNo').onclick = () => { store(null); $('rgBack').hidden = true; };
  }

  F.onsubmit = async e => {
    e.preventDefault();
    const k = $('rgCourse').value, name = $('rgName').value.trim().replace(/\s+/g, ' '), mail = $('rgMail').value.trim(), go = $('rgGo');
    let tel = $('rgTel').value.replace(/[^\d+]/g, ''); const d = tel.replace(/\D/g, '').replace(/^0+/, '');
    if (name.length < 2) return say('Write your full name.', 'rgName');
    if (!(d.length === 10 && /^[6-9]/.test(d)) && !(d.length >= 11 && d.length <= 15)) return say('Write a correct WhatsApp number. For a number outside India, add the country code.', 'rgTel');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return say('Write a correct email address.', 'rgMail');
    if (!k) return say('Choose your course or program.', 'rgCourse');
    if (!$('rgOk').checked) return say('Tick the box so that STATUP can contact you.', 'rgOk');
    tel = d.length === 10 ? '91' + d : d; say(''); go.disabled = true; const label = go.textContent; go.textContent = 'Saving…';
    let saved = false;
    if (URLX) try {
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
      const r = await (await fetch(URLX, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: stop.signal, redirect: 'follow', body: JSON.stringify({ do: 'register', program: k, name, tel, mail, coupon: COURSE.includes(k) ? $('rgCode').value.trim() : '', ok: true, web: $('rgWeb').value }) })).json(); clearTimeout(t);
      if (!r.ok && r.why === 'coupon') { go.disabled = false; go.textContent = label; return say('This coupon code is not correct. Correct it, or leave it empty.', 'rgCode'); }
      if (!r.ok && r.why === 'check') { go.disabled = false; go.textContent = label; return say('Check your name, WhatsApp number and email, and try again.', 'rgName'); }
      saved = !!r.ok;
    } catch (x) {}
    go.disabled = false; go.textContent = label;
    store({ k, at: Date.now() }); next(k, saved, name);
  };
})();
