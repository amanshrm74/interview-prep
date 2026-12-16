// Step-through player for topic-specific visuals.
// A lesson's visual file (data/<topic>/visual/<id>.js) exports:
//   { engine?, cfg?, card?, scenarios: [{ name, engine?, cfg?, code?, init?, steps: [{ text, line?, ...state }] }] }
// Each step's state is merged onto the previous step's state:
//   key: value   replaces,   '+key': [..] appends to a list,   '-key': [ids] removes from a list.
// Transient keys (note, flash, line, badges) apply to one step only.
// The player exposes the same API as the 3D FlowScene (goto, tour, dispose) so the audio narrator can drive it.
import { esc } from './util.js?v=__V__';

const TRANSIENT = new Set(['note', 'flash', 'line', 'badges']);
const keyOf = (x) => (x && typeof x === 'object' ? String(x.id ?? x.t ?? JSON.stringify(x)) : String(x).replace(/^[!+~*^_%]/, ''));

// '+rows': { t: [...] } appends to each list inside an object
const mergeObj = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Array.isArray(a[k]) && Array.isArray(b[k]) ? [...a[k], ...b[k]] : b[k]; return o; };

export function buildStates(sc) {
  let s = { ...(sc.init || {}) };
  return sc.steps.map((st) => {
    const n = {};
    for (const k in s) if (!TRANSIENT.has(k)) n[k] = s[k];
    for (const k in st) {
      if (k === 'text') continue;
      if (k[0] === '+') { const kk = k.slice(1); n[kk] = Array.isArray(st[k]) ? [...(n[kk] || []), ...st[k]] : mergeObj(n[kk], st[k]); }
      else if (k[0] === '-') { const kk = k.slice(1), rm = new Set(st[k].map(String)); n[kk] = (n[kk] || []).filter((x) => !rm.has(keyOf(x))); }
      else n[k] = st[k];
    }
    s = n;
    return n;
  });
}

// --- tiny syntax highlighter for JS / TS / SQL / shell snippets ---
const KW = /^(const|let|var|await|async|function|return|if|else|new|import|from|export|default|type|interface|for|of|try|catch|finally|throw|extends|keyof|infer|typeof|in|as|readonly|class|this|while|null|undefined|true|false|void|never|unknown|any|string|number|boolean|SELECT|FROM|WHERE|UPDATE|SET|INSERT|INTO|VALUES|BEGIN|COMMIT|ROLLBACK|CREATE|INDEX|ON|AND|OR|NOT|ORDER|BY|LIMIT|FOR|SKIP|LOCKED|NOWAIT|ALTER|TABLE|ADD|COLUMN|DROP|EXPLAIN|ANALYZE|JOIN|LEFT|GROUP|INCLUDE|CONCURRENTLY|PARTITION|RANGE|OF|IS|DEFAULT|REFERENCES|PRIMARY|KEY|UNIQUE|CHECK|CONSTRAINT|ISOLATION|LEVEL|SERIALIZABLE|REPEATABLE|READ|COMMITTED|RETURNING|DELETE|VACUUM|NULL|AS|WITH|DESC|ASC|USING|GET|INCR|EXPIRE|HSET|ZADD|XADD|PUBLISH|SUBSCRIBE|XREADGROUP|XACK|LPUSH|RPOP|SADD|ZRANGE|DEL|MULTI|EXEC|NX|EX)$/;
function hl(line) {
  const re = /(\/\/.*$|--.*$|#!.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|([A-Za-z_$][\w$]*)|(\d+(?:\.\d+)?)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(line))) {
    out += esc(line.slice(last, m.index));
    const [tok, com, str, word, num] = m;
    if (com) out += `<i class="c">${esc(com)}</i>`;
    else if (str) out += `<i class="s">${esc(str)}</i>`;
    else if (word) out += KW.test(word) ? `<i class="k">${esc(word)}</i>` : /^[A-Z]/.test(word) && word.length > 1 ? `<i class="ty">${esc(word)}</i>` : esc(word);
    else if (num) out += `<i class="n">${esc(num)}</i>`;
    last = m.index + tok.length;
  }
  return out + esc(line.slice(last));
}
function lineSet(l) {
  if (l == null) return new Set();
  if (typeof l === 'number') return new Set([l]);
  if (typeof l === 'string') {
    const s = new Set();
    l.split(',').forEach((part) => { const [a, b] = part.split('-').map(Number); for (let i = a; i <= (b || a); i++) s.add(i); });
    return s;
  }
  return new Set(l);
}

const ENGINE_CACHE = {};
async function loadEngine(name) {
  return (ENGINE_CACHE[name] ||= import(`./${name}.js?v=__V__`));
}

export async function mountVisual(container, vdef, ui) {
  const names = new Set(vdef.scenarios.map((s) => s.engine || vdef.engine));
  const mods = {};
  await Promise.all([...names].map(async (n) => { mods[n] = await loadEngine(n); }));
  return new Stepper(container, vdef, ui, mods);
}

export class Stepper {
  constructor(container, def, ui, mods) {
    Object.assign(this, { container, def, ui, mods });
    this.si = 0; this.sj = 0; this.playing = true; this.timer = 0;
    container.innerHTML = '';
    container.classList.add('v2stage');
    this.root = document.createElement('div');
    this.root.className = 'v2';
    container.appendChild(this.root);
    this._tabs();
    this.setScenario(0);
    // pause the autoplay when the viewer is off screen (saves battery on phones)
    this._io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible && this.playing) this._arm(); });
    this._io.observe(container);
  }

  _tabs() {
    const { tabs, playBtn, nextBtn, prevBtn, resetBtn } = this.ui;
    tabs.innerHTML = '';
    this.def.scenarios.forEach((s, i) => {
      const b = document.createElement('button');
      b.textContent = s.name;
      b.onclick = () => { this.touring = false; this.setScenario(i); };
      tabs.appendChild(b);
    });
    playBtn.onclick = () => this.togglePlay();
    nextBtn.onclick = () => this.go(1, true);
    prevBtn.onclick = () => this.go(-1, true);
    if (resetBtn) { resetBtn.title = 'Restart scenario'; resetBtn.setAttribute('aria-label', 'Restart scenario'); resetBtn.onclick = () => this._show(0); }
  }

  setScenario(i) {
    this.si = i;
    [...this.ui.tabs.children].forEach((b, j) => b.classList.toggle('active', i === j));
    const sc = this.def.scenarios[i];
    this.states = buildStates(sc);
    try { this.view?.destroy?.(); } catch (e) { console.error(e); }
    this.root.innerHTML = '';
    this.root.classList.toggle('has-code', !!sc.code);
    if (sc.code) {
      const pre = document.createElement('pre');
      pre.className = 'v2-code';
      pre.innerHTML = sc.code.replace(/^\n/, '').replace(/\s+$/, '').split('\n')
        .map((l, k) => `<span class="ln" data-n="${k + 1}">${hl(l) || ' '}</span>`).join('');
      this.root.appendChild(pre);
      this.codeEl = pre;
    } else this.codeEl = null;
    const eng = document.createElement('div');
    eng.className = 'v2-eng';
    this.root.appendChild(eng);
    const name = sc.engine || this.def.engine;
    const cfg = { ...(this.def.cfg || {}), ...(sc.cfg || {}) };
    this.view = this.mods[name].mount(eng, cfg, sc);
    this.prev = null;
    this._show(0);
  }

  _show(j, held) {
    const sc = this.def.scenarios[this.si];
    this.sj = j;
    const st = this.states[j];
    const prev = j > 0 && this.lastShown === j - 1 ? this.states[j - 1] : null;
    try { this.view.render(st, prev, sc.steps[j]); } catch (e) { console.error(e); }
    this.lastShown = j;
    if (this.codeEl) {
      const on = lineSet(sc.steps[j].line);
      let first = null;
      this.codeEl.querySelectorAll('.ln').forEach((el) => { const hit = on.has(+el.dataset.n); el.classList.toggle('on', hit); if (hit && !first) first = el; });
      if (first) this.codeEl.scrollTo({ top: Math.max(0, first.offsetTop - this.codeEl.clientHeight / 3), behavior: 'smooth' });
    }
    this.ui.caption.innerHTML = sc.steps[j].text;
    this.ui.counter.textContent = `Step ${j + 1} / ${sc.steps.length}`;
    if (!held) this._arm();
  }

  _dur() {
    const words = String(this.def.scenarios[this.si].steps[this.sj].text).replace(/<[^>]+>/g, '').split(/\s+/).length;
    return Math.min(12000, Math.max(4200, 2200 + words * 230));
  }

  _arm() {
    clearTimeout(this.timer);
    if (!this.playing || this.visible === false || this.disposed) return;
    this.timer = setTimeout(() => this.go(1), this._dur());
  }

  go(d, manual) {
    const steps = this.def.scenarios[this.si].steps;
    let n = this.sj + d;
    if (manual) { this.touring = false; if (this.playing) this.togglePlay(); }
    if (n >= steps.length) {
      if (this.touring) return this.setScenario((this.si + 1) % this.def.scenarios.length);
      n = 0;
    }
    if (n < 0) n = steps.length - 1;
    this._show(n);
  }

  togglePlay() {
    this.playing = !this.playing;
    this.ui.playBtn.textContent = this.playing ? '❚❚' : '▶';
    this.ui.playBtn.setAttribute('aria-label', this.playing ? 'Pause' : 'Play');
    if (this.playing) this._arm(); else clearTimeout(this.timer);
  }

  // narrator: show a scenario step and hold it
  goto(si, sj) {
    if (this.playing) this.togglePlay();
    if (si !== this.si) this.setScenario(si);
    this._show(Math.min(sj, this.def.scenarios[si].steps.length - 1), true);
  }

  // narrator: play every scenario back to back
  tour() {
    this.touring = true;
    if (!this.playing) this.togglePlay();
    this.setScenario(0);
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.timer);
    this._io?.disconnect();
    try { this.view?.destroy?.(); } catch {}
    this.container.innerHTML = '';
    this.container.classList.remove('v2stage');
  }
}
