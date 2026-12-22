// ════════════════════════════════════════════════════════════════════
//  STUDENT FEEDBACK
//  Paste the web app address of your Google feedback script between the quotes. It ends with /exec
//  While it is empty, the Feedback page sends people to WhatsApp and no feedback is shown.
// ════════════════════════════════════════════════════════════════════
const FEEDBACK_URL = '';

const FEEDBACK = (function () {
  const url = String(FEEDBACK_URL).trim(), on = /^https?:\/\//.test(url);
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const photo = p => /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(p || '') ? p : '';
  const day = d => { const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }); };
  const initials = n => String(n).trim().split(/\s+/).slice(0, 2).map(w => [...w][0] || '').join('').toUpperCase();
  const card = f => `<figure class="fb-card">
      ${photo(f.photo) ? `<img src="${photo(f.photo)}" width="96" height="96" alt="${E(f.name)}">` : `<span class="fb-none" aria-hidden="true">${E(initials(f.name))}</span>`}
      <div><blockquote>${E(f.text).replace(/\n+/g, '<br>')}</blockquote>
      <figcaption><b>${E(f.name)}</b><span>${[f.course, day(f.date)].filter(Boolean).map(E).join(', ')}</span>${f.student ? '<span class="fb-real"><i class="ic ic-circle-check"></i>Student login</span>' : ''}</figcaption></div></figure>`;
  let ready = null;
  const load = again => (!again && ready) || (ready = fetch(url, { redirect: 'follow' }).then(r => r.json()).then(d => { if (!d.ok) throw 0; return d.items || []; }));
  // fills every <div data-feedback="3"> with the newest feedback
  function show(again) {
    document.querySelectorAll('[data-feedback]').forEach(async el => {
      const all = el.dataset.feedback === 'all', note = t => { el.innerHTML = `<p class="fb-note">${t}</p>`; };
      if (!on) return note('Student feedback will appear here.');
      if (!again) note('Loading feedback…');
      try {
        const L = await load(again), use = all ? L : L.slice(0, +el.dataset.feedback || 3);
        if (use.length) el.innerHTML = `<div class="fb-wall">${use.map(card).join('')}</div>`; else note('No feedback yet. Be the first to write one.');
      } catch (e) { note('The feedback did not load. Refresh the page to try again.'); }
    });
  }
  // makes a small square JPEG (also removes location data from the photo)
  async function shrink(file) {
    const src = URL.createObjectURL(file), im = new Image();
    try {
      await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = src; });
      const w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h); if (!s) throw 0;
      for (const [px, q] of [[360, .82], [360, .7], [320, .66], [280, .6], [240, .55]]) {
        const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, px, px); g.imageSmoothingQuality = 'high';
        g.drawImage(im, (w - s) / 2, h > w ? (h - s) * .25 : 0, s, s, 0, 0, px, px);
        const out = c.toDataURL('image/jpeg', q); if (out.length < 44000) return out;
      }
      throw 0;
    } finally { URL.revokeObjectURL(src); }
  }
  const send = d => fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), redirect: 'follow' }).then(r => r.json());
  return { on, show, shrink, send };
})();
FEEDBACK.show();
