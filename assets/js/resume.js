// "Your resume angle", written for whoever is visiting.
// The resume text lives only in this browser (localStorage `ip-resume`). To write an angle, the text minus contact details
// goes to /api/angle, which asks the AI and stores nothing. Finished angles are cached here (`ip-angles`).
// A private pack (.json) can also be loaded: hand-written angles and stories that replace the generated ones (`ip-pack`).
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

export const getResume = () => LS.get('ip-resume');
export const getPack = () => LS.get('ip-pack');
export const hasOwn = () => !!(getResume() || getPack());

// ---------- reading the file (all in the browser) ----------
async function pdfText(buf) {
  const pdfjs = await import('../vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: buf, isEvalSupported: false }).promise;
  const pages = [];
  for (let i = 1; i <= Math.min(doc.numPages, 8); i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    let out = '', y = null;
    for (const it of items) {
      if (!('str' in it)) continue;
      if (y !== null && Math.abs(it.transform[5] - y) > 3 && !out.endsWith('\n')) out += '\n';
      out += it.str + (it.hasEOL ? '\n' : '');
      if (it.str.trim()) y = it.transform[5];
    }
    pages.push(out);
  }
  return pages.join('\n');
}
async function docxText(buf) {
  const { unzipSync, strFromU8 } = await import('../vendor/unzip.min.mjs');
  const f = unzipSync(new Uint8Array(buf), { filter: (x) => x.name === 'word/document.xml' && x.originalSize < 2e7 })['word/document.xml'];
  if (!f) throw new Error('read');
  const xml = new DOMParser().parseFromString(strFromU8(f), 'application/xml');
  return [...xml.getElementsByTagName('w:p')].map((p) => [...p.getElementsByTagName('*')].map((n) => (n.nodeName === 'w:t' ? n.textContent : n.nodeName === 'w:tab' || n.nodeName === 'w:br' ? ' ' : '')).join('')).join('\n');
}
const tidy = (t) => t.replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

// contact details never leave the browser
export function redact(t) {
  const lines = t.split('\n');
  if (lines[0] && lines[0].length < 45 && !/[\d,.|]/.test(lines[0])) lines.shift();
  return lines.join('\n')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '').replace(/(https?:\/\/|www\.)\S+/gi, '').replace(/\b(linkedin|github)\.com\/\S*/gi, '')
    .replace(/\+?\(?\d[\d ().-]{7,}\d/g, (m) => (m.replace(/\D/g, '').length >= 9 ? '' : m)).replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- private pack ----------
// Pack text is shown as HTML, so scripts, handlers and odd links are stripped first.
function safeHtml(s) {
  if (!/<[a-z!/]/i.test(s)) return s;
  const OK = new Set(['B', 'I', 'P', 'UL', 'OL', 'LI', 'CODE', 'PRE', 'BR', 'H4', 'EM', 'STRONG', 'SPAN', 'U']);
  const d = new DOMParser().parseFromString(`<body>${s}`, 'text/html');
  [...d.body.querySelectorAll('*')].forEach((n) => {
    if (['SCRIPT', 'STYLE', 'IFRAME', 'SVG', 'MATH', 'TEMPLATE'].includes(n.nodeName.toUpperCase())) return n.remove();
    if (!OK.has(n.nodeName)) return n.replaceWith(...n.childNodes);
    [...n.attributes].forEach((a) => { if (a.name !== 'class') n.removeAttribute(a.name); });
  });
  return d.body.innerHTML;
}
const clean = (v) => (typeof v === 'string' ? safeHtml(v) : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [esc(k), clean(x)])) : v);
function loadPack(text) {
  let p; try { p = JSON.parse(text); } catch { throw new Error('pack'); }
  if (p?.format !== 'devinterview-pack' || typeof p.angles !== 'object') throw new Error('pack');
  if (!LS.set('ip-pack', clean({ name: String(p.name || 'My notes').slice(0, 60), angles: p.angles || {}, lessons: p.lessons || {}, visuals: p.visuals || {} }))) throw new Error('space');
}

// lesson content with the visitor's own pack applied on top
export function withPack(key, c, vis) {
  const p = getPack();
  if (!p) return { c, vis };
  return { c: p.lessons?.[key] ? { ...c, ...p.lessons[key] } : c, vis: p.visuals?.[key] || vis };
}

export async function acceptFile(file) {
  if (file.size > 10e6) throw new Error('big');
  const n = file.name.toLowerCase();
  if (n.endsWith('.json')) { loadPack(await file.text()); return 'pack'; }
  let t;
  try {
    t = n.endsWith('.pdf') ? await pdfText(await file.arrayBuffer()) : n.endsWith('.docx') ? await docxText(await file.arrayBuffer()) : /\.(txt|md)$/.test(n) ? await file.text() : null;
  } catch (e) { console.error(e); throw new Error('read'); }
  if (t === null) throw new Error('type');
  acceptText(t, file.name);
  return 'resume';
}
export function acceptText(raw, name = 'Pasted text') {
  const text = tidy(raw);
  if (redact(text).length < 200) throw new Error('short');
  LS.set('ip-resume', { name, text: text.slice(0, 20000), at: Date.now(), id: hash(text) });
  LS.del('ip-angles');
}
const ERR = {
  big: 'That file is over 10 MB. Try a smaller PDF, or paste the text.', type: 'Please use a PDF, Word (.docx) or text file.', read: 'I couldn\'t read that file. Try pasting the text instead.',
  short: 'I found very little text. If the PDF is a scan or an image, paste the text instead.', pack: 'That .json file isn\'t a Dev Interview Prep file.', space: 'Your browser\'s storage is full, so the file couldn\'t be saved.',
};

// ---------- upload panel (home, resume page and lesson) ----------
function uploader(box, onDone) {
  box.innerHTML = `<label class="rs-drop"><input type="file" accept=".pdf,.docx,.txt,.md,.json"><b>Choose your resume</b><span>PDF, Word or text. You can also drop it here.</span></label>
    <details class="rs-paste"><summary>Or paste the text</summary><textarea rows="7" aria-label="Resume text" placeholder="Paste your resume here"></textarea><button class="btn small">Use this text</button></details>
    <p class="rs-msg" role="status"></p>
    <p class="rs-priv">🔒 Your resume is saved only in this browser. To write your angles, its text (without your email, phone and links) is sent to an AI, and we don't store it. <a href="resume.html">Manage or delete</a></p>`;
  const msg = $('.rs-msg', box), drop = $('.rs-drop', box);
  const run = async (fn) => { msg.className = 'rs-msg'; msg.textContent = 'Reading…'; try { onDone(await fn()); } catch (e) { msg.className = 'rs-msg bad'; msg.textContent = ERR[e.message] || ERR.read; } };
  $('input', box).onchange = (e) => e.target.files[0] && run(() => acceptFile(e.target.files[0]));
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) run(() => acceptFile(e.dataTransfer.files[0])); };
  $('.rs-paste button', box).onclick = () => run(async () => acceptText($('textarea', box).value));
}

export function mountHomeCard(el) {
  if (hasOwn()) { el.innerHTML = `<div class="ov-row"><h2>📄 Your resume</h2><a href="resume.html">Manage ›</a></div><p class="muted">Every lesson's Interview tab now shows how to connect it to your own experience.</p>`; return; }
  el.innerHTML = '<div class="ov-row"><h2>📄 Make it yours</h2></div><p class="muted">Add your resume and every lesson shows which of your own projects to bring up, what to say, and what they\'ll ask next.</p><div></div>';
  uploader(el.lastElementChild, () => mountHomeCard(el));
}

export function renderResumePage() {
  document.title = 'Your resume · Dev Interview Prep';
  const main = $('#main'), r = getResume(), p = getPack(), n = Object.keys(LS.get('ip-angles')?.a || {}).length;
  main.innerHTML = `<h1>Your resume</h1><p class="lead">Used to write “Your resume angle” in every lesson.</p>
    ${r ? `<div class="card rs-card"><b>${esc(r.name)}</b><div class="muted">Added ${new Date(r.at).toLocaleDateString()} · ${n} angle${n === 1 ? '' : 's'} written so far</div>
      <details><summary>See the text we read</summary><pre>${esc(r.text)}</pre></details><button class="btn ghost small" data-del="r">Delete resume and angles</button></div>` : ''}
    ${p ? `<div class="card rs-card"><b>Private notes: ${p.name}</b><div class="muted">${Object.keys(p.angles).length} hand-written angles. These are used first.</div><button class="btn ghost small" data-del="p">Remove private notes</button></div>` : ''}
    <h2>${r ? 'Replace it' : 'Add your resume'}</h2><div id="rsUp"></div>`;
  uploader($('#rsUp'), renderResumePage);
  main.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { if (b.dataset.del === 'r') { LS.del('ip-resume'); LS.del('ip-angles'); } else LS.del('ip-pack'); renderResumePage(); }; });
}

// ---------- the box on a lesson ----------
const MATCH = { strong: ['Strong match', 'ok'], partial: ['Related experience', 'mid'], none: ['Not on your resume', 'no'] };
const brackets = (s) => esc(s).replace(/\[[^\]]{1,120}\]/g, (m) => `<mark>${m}</mark>`);
function draw(o) {
  const [label, tone] = MATCH[o.match] || MATCH.partial;
  return `<span class="rs-tag ${tone}">${label}</span><p>${brackets(o.angle)}</p>
    ${o.say ? `<div class="rs-say"><span>Say it like this</span>“${brackets(o.say.replace(/^["“]|["”]$/g, ''))}”</div>` : ''}
    ${(o.stories || []).map((s) => `<details class="rs-story"><summary>${esc(s.title || 'Your story')}</summary><div>${['s', 't', 'a', 'r'].filter((k) => s[k]).map((k) => `<p>${brackets(s[k])}</p>`).join('')}${s.follow.length ? `<div class="rs-exp"><span>Expect next</span><ul>${s.follow.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}</div></details>`).join('')}
    ${o.expect?.length ? `<div class="rs-exp"><span>Expect next</span><ul>${o.expect.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}`;
}
// no AI available: show the resume lines that mention this lesson's words
function localMatch(resume, words) {
  const ws = [...new Set(words.join(' ').toLowerCase().match(/[a-z][a-z0-9.+#]{2,}/g) || [])].filter((w) => !STOP.has(w));
  return resume.split('\n').map((l) => ({ l: l.trim(), n: ws.filter((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.+]/g, '\\$&')}($|[^a-z0-9])`, 'i').test(l)).length })).filter((x) => x.n && x.l.length > 30).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.l);
}
const STOP = new Set('the and for with your how what when why from into that this not are you use vs data design system service services patterns basics amazon aws managed serverless key one many time questions'.split(' '));

export function mountAngle(el, key, meta) {
  const pack = getPack(), r = getResume();
  const head = '<b>Your resume angle</b>';
  if (pack?.angles?.[key]) { el.innerHTML = `${head}<div>${pack.angles[key]}</div>`; return; }
  if (!r) {
    el.innerHTML = `${head}<p>Add your resume to see which of your own projects to bring up here, what to say, and what they'll ask next.</p><details class="rs-add"><summary>Add my resume</summary><div></div></details>`;
    uploader($('.rs-add > div', el), () => mountAngle(el, key, meta));
    return;
  }
  const cache = LS.get('ip-angles');
  const have = cache?.id === r.id ? cache.a[key] : null;
  const show = (o) => {
    el.innerHTML = `${head}${draw(o)}<div class="rs-foot"><span>AI draft from your resume. Check every detail before you use it.</span><button type="button">Rewrite</button></div>`;
    $('.rs-foot button', el).onclick = write;
  };
  async function write() {
    el.innerHTML = `${head}<p class="rs-wait" role="status">Reading your resume for this topic…</p>`;
    let code = 'offline';
    try {
      const res = await fetch('/api/angle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lesson: key, resume: redact(r.text) }) });
      const o = await res.json();
      if (res.ok) {
        const c = LS.get('ip-angles'), next = c?.id === r.id ? c : { id: r.id, a: {} };
        next.a[key] = o; LS.set('ip-angles', next);
        if (el.isConnected) show(o);
        return;
      }
      code = o.error;
    } catch (e) { console.error(e); }
    const lines = localMatch(redact(r.text), [meta.title, meta.tagline]);
    const why = { daily_limit: 'Today\'s free AI limit is used up. It resets at 5:30 am India time.', slow_down: 'That was a lot of lessons at once. Try again in a minute.' }[code] || 'Your angle couldn\'t be written just now.';
    el.innerHTML = `${head}<p>${why}</p>${lines.length ? `<div class="rs-exp"><span>Related lines on your resume</span><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}<div class="rs-foot"><span></span><button type="button">Try again</button></div>`;
    $('.rs-foot button', el).onclick = write;
  }
  if (have) return show(have);
  // written only when the reader reaches it, so skimming lessons doesn't use up the daily AI allowance
  el.innerHTML = `${head}<p class="rs-wait">Reading your resume for this topic…</p>`;
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); write(); } }, { rootMargin: '150px' });
  io.observe(el);
}
