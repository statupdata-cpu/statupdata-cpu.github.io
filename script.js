// STATUP: shared behaviour for every page (menu, accordion, 3D tilt, footer year, video tiles)
document.addEventListener('DOMContentLoaded', function () {
  // phone menu
  const toggle = document.getElementById('navToggle'), nav = document.getElementById('mainNav');
  if (toggle && nav) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', function () {
      const open = nav.classList.toggle('show');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
  // "Courses" menu closes when you click elsewhere or press Escape
  const courses = document.querySelector('.nav-courses');
  if (courses) {
    document.addEventListener('click', e => { if (!courses.contains(e.target)) courses.open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') courses.open = false; });
  }

  // accordion: one item open at a time
  document.querySelectorAll('.accordion').forEach(acc => {
    const heads = acc.querySelectorAll('.acc-head');
    heads.forEach(h => {
      h.setAttribute('aria-expanded', 'false');
      h.addEventListener('click', () => {
        const open = h.getAttribute('aria-expanded') === 'true';
        heads.forEach(x => { x.setAttribute('aria-expanded', 'false'); x.nextElementSibling.style.display = 'none'; });
        if (!open) { h.setAttribute('aria-expanded', 'true'); h.nextElementSibling.style.display = 'block'; }
      });
    });
  });

  // footer year
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // 3D illustrations turn towards the pointer
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    document.querySelectorAll('.stage').forEach(s => {
      const area = s.closest('.svc,.room-top,.page-top,.batch,.call') || s;
      area.addEventListener('pointermove', e => {
        const b = area.getBoundingClientRect();
        s.style.setProperty('--rx', ((e.clientX - b.left) / b.width * 2 - 1).toFixed(3));
        s.style.setProperty('--ry', ((e.clientY - b.top) / b.height * 2 - 1).toFixed(3));
      });
      area.addEventListener('pointerleave', () => { s.style.setProperty('--rx', 0); s.style.setProperty('--ry', 0); });
    });
  }

  // Services page: highlight the section you are reading
  const links = [...document.querySelectorAll('.svc-nav a[href^="#"]')];
  if (links.length) {
    const bar = links[0].parentElement;
    const seen = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => {
        const on = a.hash === '#' + e.target.id;
        a.classList.toggle('on', on);
        if (on) bar.scrollTo({ left: a.offsetLeft - bar.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
      });
    }), { rootMargin: '-30% 0px -60% 0px' });
    links.forEach(a => { const t = document.querySelector(a.hash); if (t) seen.observe(t); });
  }
});

// Course pages: when you change tab after scrolling down, start the new tab from its top
document.addEventListener('click', function (e) {
  if (!e.target.closest || !e.target.closest('.course .tab-btn,.course .pc-tab-btn')) return;
  const pane = document.querySelector('.tab-pane.active,.pc-pane.active');
  if (pane && pane.getBoundingClientRect().top < 0) pane.scrollIntoView({ block: 'start', behavior: 'instant' });
});

// ---------- video tiles ----------
// The YouTube / Drive player is loaded only when someone presses play, so pages with 100+ videos stay fast.
function videoInfo(link, source) {
  link = String(link || '').trim();
  if (!link) return null;
  let m;
  if (/drive\.google\.com/.test(link)) { m = link.match(/\/d\/([\w-]+)/) || link.match(/[?&]id=([\w-]+)/); return m ? { type: 'drive', id: m[1] } : null; }
  if (/youtu/.test(link)) { m = link.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/); return m ? { type: 'youtube', id: m[1] } : null; }
  if (/^https?:/.test(link)) return null;
  return { type: source === 'drive' ? 'drive' : 'youtube', id: link };
}
function videoTile(info, title) {
  const t = String(title || 'Play video').replace(/<[^>]+>/g, '').replace(/"/g, '&quot;');
  const img = info.type === 'youtube' ? `<img src="https://i.ytimg.com/vi/${info.id}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">` : '';
  return `<button type="button" class="vt" data-vt="${info.type}" data-id="${info.id}" aria-label="Play: ${t}">${img}<span class="vt-play"><i class="ic ic-play"></i></span></button>`;
}
document.addEventListener('click', function (e) {
  const b = e.target.closest && e.target.closest('.vt');
  if (!b) return;
  const f = document.createElement('iframe');
  f.src = b.dataset.vt === 'youtube'
    ? `https://www.youtube.com/embed/${b.dataset.id}?autoplay=1&rel=0`
    : `https://drive.google.com/file/d/${b.dataset.id}/preview`;
  f.allow = 'accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;fullscreen';
  f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.title = b.getAttribute('aria-label').replace(/^Play: /, '');
  f.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;display:block';
  b.replaceWith(f);
});

// ---------- a new course tab opens from its top ----------
document.addEventListener('click', e => {
  if (!e.target.closest('.tab-btn, .pc-tab-btn')) return;
  setTimeout(() => {
    const pane = document.querySelector('.tab-pane.active, .pc-pane.active'); if (!pane) return;
    const bar = document.querySelector('.tab-bar, .pc-tab-bar'), row = bar && bar.scrollWidth > bar.clientWidth + 4;
    const top = 96 + (row ? bar.offsetHeight : 0), y = pane.getBoundingClientRect().top;
    if (y < top) window.scrollTo({ top: window.scrollY + y - top, behavior: 'instant' });
  }, 0);
});

// ---------- question text ----------
// Some questions were pasted from LaTeX. cleanTex() turns the leftover codes into normal text, lists and tables,
// and keeps "less than" signs from being read as HTML. The files qb_*.js are not changed.
const cleanTex = (function () {
  const TAGS = /^<\/?(?:b|i|u|em|strong|sub|sup|br|hr|p|div|span|ul|ol|li|table|thead|tbody|tr|td|th|code|pre|blockquote|img|small|h[1-6])(?=[\s>\/])[^<>]*>/i;
  const A = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' }, NB = '\u0002';
  const MAC = { PP: '\\mathbb{P}', Prob: '\\mathbb{P}', Real: '\\mathbb{R}', Poi: '\\operatorname{Poi}', Exp: '\\operatorname{Exp}', Ga: '\\operatorname{Ga}', wn: '\\operatorname{WN}', vech: '\\operatorname{vech}', vecop: '\\operatorname{vec}', indep: '\\perp\\!\\!\\!\\perp', Rp: '\\mathbb{R}^p', Gammap: '\\Gamma_p', textrupee: '₹' };
  const lt = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // small repairs inside formulas: "\simGeometric" → "\sim Geometric"
  const mathFix = m => m
    .replace(/\\(sim|overset|to|leq|geq|le|ge|in|cdot|times|mid|approx|quad|qquad|text)(?=[A-Z][A-Za-z])([A-Z][A-Za-z]*)/g, (x, c, w) => c === 'text' ? '\\text{' + w + '}' : '\\' + c + '\\text{' + w + '}')
    .replace(/\\((?:wide)?hat|bar|tilde|widetilde)\\(boldsymbol|mathbf|bm)\s*(\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z])/g, '\\$1{\\$2$3}')
    .replace(/\\([A-Za-z]+)/g, (x, n) => MAC[n] || x)
    .replace(/\\(cdot|times|Gamma|lambda|infty|gamma|preceq|neq|Leftrightarrow|Delta)(?!s(?![a-z]))([A-Za-z]+)/g, '\\$1 $2')
    .replace(/\\iid(?![a-z])/g, '\\overset{iid}{\\sim}').replace(/\\xspace/g, '')
    .replace(/\\(mid|cap|cup|sim)(?=[a-zA-Z])([a-zA-Z]+)/g, (x, c, w) => /^\\(?:simeq|midpoint)/.test(x) ? x : '\\' + c + '\\text{' + w + '}')
    .replace(/\^(\w)\^(?:\1|\{\1\})/g, '^{$1}').replace(/\^\{(\w)\}\^(?:\1|\{\1\})/g, '^{$1}');

  // cut the text into formulas and everything else
  function split(s, keep) {
    let out = '', i = 0;
    const put = (m, disp) => { keep.push((disp ? '$$' : '$') + lt(mathFix(m)) + (disp ? '$$' : '$')); return NB + (keep.length - 1) + NB; };
    while (i < s.length) {
      const c = s[i];
      if (c === '\\' && (s[i + 1] === '(' || s[i + 1] === '[')) {
        const e = s.indexOf(s[i + 1] === '(' ? '\\)' : '\\]', i + 2);
        if (e > 0) { out += put(s.slice(i + 2, e), s[i + 1] === '['); i = e + 2; continue; }
      }
      if (c === '\\' && s[i + 1] === '$') { keep.push('<span>$</span>'); out += NB + (keep.length - 1) + NB; i += 2; continue; }
      if (c === '$') {
        const d = s[i + 1] === '$'; let j = i + (d ? 2 : 1), lvl = 0, e = -1;
        for (; j < s.length; j++) {
          if (s[j] === '\\') { j++; continue; }
          if (s[j] === '{') lvl++; else if (s[j] === '}') lvl--;
          else if (lvl <= 0 && s[j] === '$' && (!d || s[j + 1] === '$')) { e = j; break; }
        }
        if (e > 0) { out += put(s.slice(i + (d ? 2 : 1), e), d); i = e + (d ? 2 : 1); continue; }
        keep.push('<span>$</span>'); out += NB + (keep.length - 1) + NB; i++; continue;
      }
      out += c; i++;
    }
    return out;
  }

  const arg = '\\{((?:[^{}]|\\{[^{}]*\\})*)\\}';
  const tidyCell = c => c.replace(/\\(?:top|mid|bottom)rule|\\hline/g, ' ').replace(/\s+/g, ' ').trim();
  const next = l => {
    const m = /^(\(?)([a-zA-Z]+|\d+)([).]?\)?)$/.exec(l); if (!m) return null;
    const R = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'], k = m[2];
    let n; const r = R.indexOf(k.toLowerCase());
    if (/^\d+$/.test(k)) n = String(+k + 1);
    else if (r >= 0 && (k.length > 1 || k.toLowerCase() === 'i')) n = k === k.toUpperCase() ? (R[r + 1] || '').toUpperCase() : R[r + 1];
    else n = k.length === 1 ? String.fromCharCode(k.charCodeAt(0) + 1) : '';
    return n ? m[1] + n + m[3] : null;
  };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // "List I / List II" tables: one row per label (a), (b), (c) …
  function table(body, eq) {
    body = body.replace(/&amp;/g, '&').replace(/\\(?:renewcommand\\?\{?\\?arraystretch\}?\{?[\d.]*\}?|small|footnotesize|centering|raggedright|arraybackslash)\b/g, ' ');
    if (eq) body = body.replace(/=/g, '&').replace(/;\s*(?=\\|\(|$)/g, ' ');
    let head = [];
    const mid = body.search(/\\midrule/);
    let top = mid >= 0 ? body.slice(0, mid) : '', rest = mid >= 0 ? body.slice(mid) : body;
    if (mid < 0) { const f = rest.search(/\((?:a|1|i|A|P|I)\)/); if (f > 0) { top = rest.slice(0, f); rest = rest.slice(f); } }
    head = tidyCell(top.replace(/\\multicolumn\{?\d\}?\{?(?:[|clr@]|\{\})*?[clr]\|?\}?(?:\{((?:[^{}]|\{[^{}]*\})*)\}|([^&\\]*))/g, (x, a, b) => a !== undefined ? a : b)).split('&').map(x => x.replace(/[.\s]+$/, '').replace(/^\|?\}\{(.*)\}$/, '$1').trim()).filter(Boolean);
    rest = tidyCell(rest).replace(/\s*\\\\(?:\[[^\]]*\])?\s*/g, ' ');
    if (/^1\.\s[^&]*&\s*2\.\s/.test(rest)) return '<br>' + rest.replace(/\s*&\s*/g, ' ').replace(/\s+(?=[2-9]\.\s)/g, '<br>');
    const first = /^\(?(?:[a-zA-Z]|\d{1,2}|[ivxIVX]{1,4})[).]?(?=\s|&)/.exec(rest);
    const rows = [];
    if (first) {
      let l = first[0], at = 0, nl;
      while ((nl = next(l))) {
        const m = new RegExp('(^|[\\s.;&' + NB + '])' + esc(nl) + '(?=\\s|&)', 'g'); m.lastIndex = at + l.length;
        let h = m.exec(rest); while (h && rest.slice(at, h.index).indexOf('&') < 0) h = m.exec(rest);
        if (!h) break;
        rows.push(rest.slice(at, h.index + h[1].length)); at = h.index + h[1].length; l = nl;
      }
      rows.push(rest.slice(at));
    } else rows.push(...rest.split(/\.\s+(?=[^&]+&)/));
    const cells = rows.map(r => {
      const c = r.split('&').map(x => x.trim()).filter((x, i) => x || (!i && !first)), o = [];
      for (let i = 0; i < c.length; i++) o.push(/^\(?(?:[a-zA-Z]|\d{1,2}|[ivxIVX]{1,4})[).]?$/.test(c[i]) && i + 1 < c.length ? c[i] + ' ' + c[++i] : c[i]);
      return o.map(x => x.replace(/\s*[.;]\s*$/, ''));
    }).filter(r => r.length);
    const n = Math.max(1, ...cells.map(r => r.length));
    return '<table class="q-table">' + (head.length === n ? '<tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr>' : head.length ? '<tr><th colspan="' + n + '">' + head.join(' / ') + '</th></tr>' : '') +
      cells.map(r => '<tr>' + r.map((c, i) => '<td' + (i === r.length - 1 && r.length < n ? ' colspan="' + (n - r.length + 1) + '"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
  }
  function list(kind, opt, body) {
    const t = /Roman/.test(opt) ? 'I' : /roman/.test(opt) ? 'i' : /Alph/.test(opt) ? 'A' : /alph/.test(opt) ? 'a' : '1';
    const it = body.split(/\\item(?![a-z])/).slice(1).map(x => { const m = /^\s*\[([^\]]*)\]\s*/.exec(x); return m ? { l: m[1], t: x.slice(m[0].length) } : { t: x }; });
    if (!it.length) return body;
    if (it.some(x => x.l)) return '<ul class="q-list lab">' + it.map(x => '<li><b>' + (x.l || '') + '</b> ' + x.t.trim() + '</li>').join('') + '</ul>';
    return (kind === 'itemize' ? '<ul class="q-list">' : '<ol class="q-list" type="' + t + '">') + it.map(x => '<li>' + x.t.trim() + '</li>').join('') + (kind === 'itemize' ? '</ul>' : '</ol>');
  }

  // "List I: (a) … (b) … List II: (1) … (2) …" on one line: two columns
  function items(x) {
    x = x.trim().replace(/^[|:\s]+/, '');
    const f = /^\(?(?:[a-zA-Z]|\d{1,2}|[ivx]{1,4})[.)]{1,2}(?=\s)/.exec(x), o = []; if (!f) return null;
    let l = f[0], at = 0, nl; const norm = k => k.replace('.)', ')').replace('))', ')');
    while ((nl = next(l))) {
      const m = new RegExp('[\\s;' + NB + ']' + esc(nl) + '(?=\\s)', 'g'); m.lastIndex = at + l.length; const h = m.exec(x); if (!h) break;
      o.push([norm(l), x.slice(at + l.length, h.index + (h[0][0] === NB ? 1 : 0))]); at = h.index + 1; l = nl;
    }
    o.push([norm(l), x.slice(at + l.length)]);
    return o.length > 1 ? o.map(([k, v]) => k + ' ' + v.trim().replace(/\s*[;.]\s*$/, '')) : null;
  }
  const pairs = (h1, h2, a, b) => '<table class="q-table"><tr><th>' + h1 + '</th><th>' + h2 + '</th></tr>' + Array.from({ length: Math.max(a.length, b.length) }, (_, i) => '<tr><td>' + (a[i] || '') + '</td><td>' + (b[i] || '') + '</td></tr>').join('') + '</table>';
  function columns(t) {
    t = t.replace(/(List|Column)([ -]?)I\s*:\s*((?:(?!\1\2I)[\s\S])+?)\s*\1\2II\s*:\s*([\s\S]+)$/, (x, w, g, a, b) => {
      const m = /^([\s\S]*?[.;)])\s+((?:Choose|Select|Codes?|Options|The correct|Which|What)\b[\s\S]*)$/.exec(b), A = items(a), B = items(m ? m[1] : b);
      return A && B ? pairs(w + g + 'I', w + g + 'II', A, B) + (m ? ' ' + m[2] : '') : x;
    });
    t = t.replace(/(?:List I \| List II;\s*)(\(a\) [\s\S]*? \| \(i\) [\s\S]*)$/, (x, b) => {
      const v = b.replace(/[\s;.]*$/, '').split(/;\s*(?=\([b-h]\) )/).map(y => y.split(/ \| (?=\([ivx]+\) )/));
      return v.length > 1 && v.every(y => y.length === 2) ? pairs('List I', 'List II', v.map(y => y[0].trim()), v.map(y => y[1].trim())) : x;
    });
    const e = /^([\s\S]*?)\s*(\(A\) = [\s\S]*? = \(1\) = [\s\S]*)$/.exec(t);
    if (e) {
      const and = v => v.trim().replace(/\s=\s/g, ' &amp; '), rows = e[2].replace(/[\s;.]*$/, '').split(/;\s*(?=\([B-H]\) = )/).map(v => /^(\([A-H]\)) = ([\s\S]*?) = (\(\d\)) = ([\s\S]*)$/.exec(v));
      if (rows.length > 1 && rows.every(Boolean)) return e[1] + pairs('List I', 'List II', rows.map(v => v[1] + ' ' + and(v[2])), rows.map(v => v[3] + ' ' + and(v[4])));
    }
    return t;
  }

  return function (s) {
    s = String(s == null ? '' : s);
    if (!/[\\<$~]|(?:List|Column)[ -]?I\s*:/.test(s)) return s;
    const keep = [];
    // aligned equations written outside $ signs
    s = s.replace(/\\begin\{(align|equation|gather)(\*?)\}([\s\S]*?)\\end\{\1\2\}/g, (x, e, st, b) => '$$\\begin{aligned}' + b.replace(/\.\s*(?=&=|&\\)/g, '\\\\ ') + '\\end{aligned}$$')
      .replace(/\\begin(?:align|equation)\*?([\s\S]*?)\\end(?:align|equation)\*?/g, (x, b) => '$$\\begin{aligned}' + b.replace(/&amp;/g, '&') + '\\end{aligned}$$');
    let t = split(s, keep);
    // real tags stay, other < signs become text
    t = t.replace(/<\/?expbox>/g, '').replace(/<[^<]*/g, x => { const m = TAGS.exec(x); if (!m) return '&lt;' + x.slice(1); keep.push(m[0]); return NB + (keep.length - 1) + NB + x.slice(m[0].length); });
    if (/\\/.test(t)) {
      t = t.replace(/\\setlength;\s*sep\{[^{}]*\}\s*;/g, ' ').replace(/\\all(?![a-z])/g, 'all').replace(/([a-z])\\\.(?=\s|$)/g, '$1.').replace(/\\renewcommand\{?\\arraystretch\}?\{?[\d.]+\}?/g, ' ').replace(/\\(?:setlength|addtolength)\s*\{?\\?[a-z]+\}?\s*(?:\{[^{}]*\}|-?[\d.]+(?:pt|em|cm|ex|mm))/g, ' ')
        .replace(/\\(?:begin|end)\{?(?:center|quote|flushleft|small|footnotesize)\}?/g, ' ')
        // side-by-side lists
        .replace(/\\begin\{?minipage\}?(?:\[t\])?\{?[\d.]+\\(?:textwidth|linewidth)\}?([\s\S]*?)\\end\{?minipage\}?%?\s*\\begin\{?minipage\}?(?:\[t\])?\{?[\d.]+\\(?:textwidth|linewidth)\}?([\s\S]*?)\\end\{?minipage\}?%?/g, (x, a, b) => {
          const col = c => c.replace(/\\\\/g, ' ').trim().replace(/\s+(?=\((?:[a-h]|\d|[ivx]+|[P-W]|[A-H])\)\s)/g, '<br>');
          return '<table class="q-table"><tr><td>' + col(a) + '</td><td>' + col(b) + '</td></tr></table>';
        })
        .replace(/\\begin\{tabularx?\}(?:\{\\(?:textwidth|linewidth)\})?\{((?:[^{}]|\{[^{}]*\})*)\}([\s\S]*?)\\end\{tabularx?\}/g, (x, c, b) => table(b))
        .replace(/\\begintabular((?:@?(?:\\hspace)?[\d.]*(?:cm|em)?[|@lcr]|p[\d.]+cm)+(?:l+|(?=\s)))?([\s\S]*?)\\endtabular/g, (x, c, b) => table(b))
        .replace(/(?:>\s*)?(?:&gt;)?\{?\\raggedright[\s\S]*?@\{\}\}\s*(\\toprule[\s\S]*?)(?:\\bottomrule|$)/g, (x, b) => table(b, true));
      for (let k = 0; k < 2; k++) t = t.replace(/\\begin\{?(itemize|enumerate)\}?(\[[^\]]*\])?((?:(?!\\begin\{?(?:itemize|enumerate))[\s\S])*?)\\end\{?\1\}?/g, (x, kind, o, b) => list(kind, o || '', b));
      t = t.replace(/(<\/table>)\s*\.(?=\s|$)/g, '$1').replace(/^\s*\\explanationtag\s*:?\s*/, '').replace(/\\explanationtag\s*:?/g, '<b>Explanation:</b>').replace(/\\wrongtag\s*:?/g, '<br><b>Why the other options are wrong:</b>').replace(/\\shortcuttag\s*:?/g, '<br><b>Shortcut:</b>').replace(/\\examtiptag\s*:?/g, '<br><b>Exam tip:</b>')
        .replace(new RegExp('\\\\correctans' + arg, 'g'), '<b>Correct answer: $1.</b>').replace(new RegExp('\\\\wrong' + arg, 'g'), '✗ $1')
        .replace(/\\smallp\{[^{}]*\}\}?\s*/g, '')
        .replace(/\\(?:tiny|scriptsize|footnotesize|small|normalsize|large|Large|noindent|centering|newpage|medskip|smallskip|bigskip|vspace\{[^{}]*\}|hfill|par)(?=[A-Z0-9a-z\s$({"]|$)(?![a-z]*\{)/g, '')
        .replace(/\\newline\s*/g, '<br>').replace(/\\\\(?=\s|$|\[)(?:\[[^\]]*\])?/g, '<br>')
        .replace(/\\underline\s*(?:\{\s*(?:\\hspace\*?\{?[\d.]+(?:cm|em)\}?)?\s*\}|\\hspace\{?[\d.]+(?:cm|em)\}?)/g, '________');
      for (let k = 0; k < 3; k++) t = t.replace(new RegExp('\\\\textbf' + arg, 'g'), '<b>$1</b>').replace(new RegExp('\\\\(?:textit|emph|textsl)' + arg, 'g'), '<i>$1</i>').replace(new RegExp('\\\\underline' + arg, 'g'), '<u>$1</u>')
        .replace(new RegExp('\\\\texttt' + arg, 'g'), '<code>$1</code>').replace(new RegExp('\\\\(?:text|textrm|mbox|textsf|textsc|operatorname|mathrm)' + arg, 'g'), '$1').replace(new RegExp('\\\\enquote' + arg, 'g'), '“$1”');
      t = t.replace(/\\textbf\{/g, '')
        .replace(/\\(?:checkmark|tick)\b/g, ' ✓').replace(/\\cross\b/g, ' ✗').replace(/\\textasciitilde\s*(?:\{\})?/g, '~').replace(/\\textbackslash\s*(?:\{\})?/g, '\\')
        .replace(/\\LaTeX\b(?:\{\})?/g, 'LaTeX').replace(/\\S(?=\d)/g, '§').replace(/\\l?dots\b/g, '…').replace(/\\times\b/g, '×').replace(/\\(?:to|rightarrow|Rightarrow)\b/g, '→').replace(/\\bullet\b/g, '•')
        .replace(/\\(?:top|mid|bottom)rule/g, ' ').replace(/\\(?:quad|qquad|hspace\{?[\d.]+(?:cm|em)\}?|,|;|!)/g, ' ').replace(/\\\^(?:\{\})?/g, '^').replace(/\\([%&#_{}])/g, '$1')
        .replace(/\\end\{tcolorbox\}[\s\S]*$/, '').replace(/\\texttimes\b/g, '✗').replace(new RegExp('\\\\textsuperscript' + arg, 'g'), '<sup>$1</sup>').replace(/Cram\\er/g, 'Cramér').replace(/L\\evy/g, 'Lévy').replace(/S\\arndal/g, 'Särndal').replace(/F\\eller/g, 'Feller').replace(/Stra\\ss ennetz/g, 'Straßennetz')
        .replace(/([A-Za-z])\\Ho\b/g, '$1ő').replace(/(Bienaym|Th|Ir|n|t|P)\\([aeiou])/g, (x, p, v) => p + A[v]);
    }
    if (/(?:List|Column)[ -]?II|\(1\) = /.test(t) && !/q-table/.test(t)) t = columns(t);
    return t.replace(/\u0002(\d+)\u0002/g, (x, k) => keep[+k]);
  };
})();
