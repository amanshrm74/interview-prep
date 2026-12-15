// Audio teacher: reads a lesson script with the browser's built-in text-to-speech (Web Speech API).
// A script is a list of segments: { section, text, el?, onStart? }. Each segment is split into
// sentence-sized chunks because long utterances get cut off in some browsers.

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const RATES = [0.8, 0.9, 1, 1.1, 1.25, 1.5];

export function speakable(html) {
  if (!html) return '';
  let s = String(html)
    .replace(/<\/(li|p|h\d|div|summary|tr)>/gi, '. ')
    .replace(/<br\s*\/?>/gi, '. ')
    .replace(/<[^>]+>/g, ' ');
  const ta = document.createElement('textarea');
  ta.innerHTML = s;
  s = ta.value;
  const rules = [
    [/₹\s?([\d,.]+)/g, '$1 rupees'],
    [/(\d)\s?ms\b/g, '$1 milliseconds'], [/(\d)\s?s\b/g, '$1 seconds'], [/(\d)\s?min\b/g, '$1 minutes'], [/(\d)\s?h\b/g, '$1 hours'],
    [/(\d)\s?KiB\b/g, '$1 kibibytes'], [/(\d)\s?MiB\b/g, '$1 mebibytes'], [/(\d)\s?TiB\b/g, '$1 tebibytes'],
    [/(\d)\s?kB\b/gi, '$1 kilobytes'], [/(\d)\s?MB\b/g, '$1 megabytes'], [/(\d)\s?GB\b/g, '$1 gigabytes'], [/(\d)\s?TB\b/g, '$1 terabytes'],
    [/(\d)\s?×\s?(\d)/g, '$1 times $2'], [/×/g, ' times '],
    [/→|⇒|->/g, ' to '], [/←/g, ' from '], [/⇄/g, ' both ways '],
    [/≥/g, ' at least '], [/≤/g, ' at most '], [/~\s?(\d)/g, 'about $1'], [/≈/g, ' about '],
    [/\bp(50|90|95|99)\b/g, 'p $1'], [/%/g, ' percent'], [/&/g, ' and '],
    [/\be\.g\./gi, 'for example'], [/\bi\.e\./gi, 'that is'], [/\betc\./gi, 'etcetera.'], [/\bvs\.?\b/g, 'versus'],
    [/[✓✔]/g, ''], [/[✗✕✖]/g, ''], [/[·•]/g, ', '], [/[|]/g, ', '], [/[`*_#]/g, ' '],
    [/\.\s*\./g, '.'], [/\s+([.,!?])/g, '$1'], [/\s{2,}/g, ' '],
  ];
  rules.forEach(([a, b]) => { s = s.replace(a, b); });
  return s.trim();
}

function chunks(text) {
  const parts = text.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) || [text];
  const out = [];
  let cur = '';
  parts.forEach((p) => {
    p = p.trim();
    if (!p) return;
    if ((cur + ' ' + p).length > 260 && cur) { out.push(cur); cur = p; } else cur = (cur + ' ' + p).trim();
  });
  if (cur) out.push(cur);
  return out;
}

export class Narrator {
  constructor() {
    this.supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    this.segments = [];
    this.seg = 0;
    this.chunk = 0;
    this.gen = 0;
    this.playing = false;
    this.rate = store.get('ip-rate', 1);
    this.voiceName = store.get('ip-voice', null);
    this.follow = store.get('ip-follow', true);
    this.onFinish = null;
    this.onNextTopic = null;
    this.title = '';
    this._buildUI();
    if (this.supported) {
      this._loadVoices();
      speechSynthesis.onvoiceschanged = () => this._loadVoices();
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.playing) this._wake(); });
  }

  // ---------- voices ----------
  _rankVoice(v) {
    const n = v.name.toLowerCase();
    let r = 0;
    if (!v.lang.toLowerCase().startsWith('en')) return -100;
    if (/natural|neural|premium|enhanced|online/.test(n)) r += 40;
    if (/google/.test(n)) r += 20;
    if (/en-in/i.test(v.lang)) r += 12;
    if (/en-gb|en-us/i.test(v.lang)) r += 8;
    if (/samantha|daniel|karen|rishi|veena|aria|jenny|guy|neerja|prabhat/.test(n)) r += 10;
    if (/compact|novelty|bells|bubbles|whisper|zarvox|trinoids|albert|bad news|good news|jester|organ|superstar|wobble|cellos/.test(n)) r -= 60;
    if (v.localService) r += 2;
    return r;
  }

  _loadVoices() {
    const all = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
    if (!all.length) return;
    this.voices = all.filter((v) => this._rankVoice(v) > -50).sort((a, b) => this._rankVoice(b) - this._rankVoice(a));
    if (!this.voices.length) this.voices = all;
    const sel = this.ui.voice;
    sel.innerHTML = this.voices.map((v, i) => `<option value="${i}">${v.name.replace(/Microsoft |Google /, '')} (${v.lang})</option>`).join('');
    let idx = this.voices.findIndex((v) => v.name === this.voiceName);
    if (idx < 0) idx = 0;
    sel.value = String(idx);
    this.voice = this.voices[idx];
  }

  // ---------- UI ----------
  _buildUI() {
    const bar = document.createElement('div');
    bar.className = 'player';
    bar.hidden = true;
    bar.innerHTML = `
      <div class="pl-info"><div class="pl-title" id="plTitle"></div><div class="pl-sec" id="plSec"></div><button id="plClose" class="pl-x" aria-label="Stop">✕</button></div>
      <div class="pl-prog"><i id="plProg"></i></div>
      <div class="pl-ctrl">
        <button id="plPrev" aria-label="Previous part">⏮</button>
        <button id="plPlay" class="big" aria-label="Pause">❚❚</button>
        <button id="plNext" aria-label="Next part">⏭</button>
        <button id="plNextTopic" aria-label="Next subtopic" title="Next subtopic" hidden>⤼</button>
        <button id="plRate" aria-label="Speed">1×</button>
        <button id="plFollow" aria-label="Follow along">👁</button>
        <select id="plVoice" aria-label="Voice"></select>
      </div>`;
    document.body.appendChild(bar);
    const $ = (id) => bar.querySelector('#' + id);
    this.ui = { bar, title: $('plTitle'), sec: $('plSec'), prog: $('plProg'), play: $('plPlay'), prev: $('plPrev'), next: $('plNext'), nextTopic: $('plNextTopic'), rate: $('plRate'), follow: $('plFollow'), voice: $('plVoice'), close: $('plClose') };
    const u = this.ui;
    u.play.onclick = () => (this.playing ? this.pause() : this.resume());
    u.prev.onclick = () => this.jump(this.chunk > 0 ? 0 : -1);
    u.next.onclick = () => this.jump(1);
    u.nextTopic.onclick = () => this.onNextTopic && this.onNextTopic();
    u.close.onclick = () => this.stop();
    u.rate.onclick = () => {
      const i = (RATES.indexOf(this.rate) + 1) % RATES.length;
      this.rate = RATES[i < 0 ? 2 : i];
      store.set('ip-rate', this.rate);
      this._renderRate();
      if (this.playing) this._restartChunk();
    };
    u.follow.onclick = () => { this.follow = !this.follow; store.set('ip-follow', this.follow); this._renderFollow(); };
    u.voice.onchange = () => {
      this.voice = this.voices[+u.voice.value];
      this.voiceName = this.voice.name;
      store.set('ip-voice', this.voiceName);
      if (this.playing) this._restartChunk();
    };
    this._renderRate();
    this._renderFollow();
  }

  _renderRate() { this.ui.rate.textContent = `${this.rate}×`; }
  _renderFollow() { this.ui.follow.classList.toggle('on', this.follow); this.ui.follow.title = this.follow ? 'Follow along: on' : 'Follow along: off'; }
  _renderPlay() { this.ui.play.textContent = this.playing ? '❚❚' : '▶'; this.ui.play.setAttribute('aria-label', this.playing ? 'Pause' : 'Play'); }

  _renderStatus() {
    const s = this.segments[this.seg];
    this.ui.title.textContent = this.title;
    this.ui.sec.textContent = s ? s.section : '';
    const total = this.segments.length || 1;
    this.ui.prog.style.width = `${Math.min(100, ((this.seg + (this.chunk / Math.max(1, (s?._chunks || []).length))) / total) * 100)}%`;
  }

  // ---------- playback ----------
  load(segments, { title = '', nextTopic = false } = {}) {
    this.segments = segments.map((s) => ({ ...s, _chunks: chunks(s.text) })).filter((s) => s._chunks.length);
    this.title = title;
    this.seg = 0;
    this.chunk = 0;
    this.ui.nextTopic.hidden = !nextTopic;
    this.ui.bar.hidden = false;
    document.body.classList.add('has-player');
  }

  _utter(text) {
    const u = new SpeechSynthesisUtterance(text);
    if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-IN';
    u.rate = this.rate;
    return u;
  }

  // speak a short line immediately (inside a tap) so iPhone unlocks audio before async work
  prime(text) {
    if (!this.supported) return;
    this.gen++;
    speechSynthesis.cancel();
    speechSynthesis.speak(this._utter(text));
    this._wake();
  }

  // closing line after a playlist ends
  say(text) {
    if (text && this.supported) {
      const u = this._utter(text);
      u.onend = () => this._releaseWake();
      speechSynthesis.speak(u);
    } else this._releaseWake();
  }

  start() {
    if (!this.supported) { alert('Text-to-speech is not supported in this browser.'); return; }
    this.playing = true;
    this._renderPlay();
    this._wake();
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      this.gen++;
      speechSynthesis.cancel();
      // some browsers drop a speak() issued right after cancel()
      setTimeout(() => this._enterSegment(), 80);
    } else this._enterSegment();
  }

  pause() {
    this.playing = false;
    this.gen++;
    speechSynthesis.cancel();
    this._renderPlay();
    this._releaseWake();
  }

  resume() {
    if (!this.segments.length) return;
    this.playing = true;
    this._renderPlay();
    this._wake();
    this._speak();
  }

  stop() {
    this.pause();
    this.ui.bar.hidden = true;
    document.body.classList.remove('has-player');
    document.querySelectorAll('.speaking').forEach((e) => e.classList.remove('speaking'));
    this.segments = [];
    this.onStop && this.onStop();
  }

  jump(d) {
    if (d === 0) { this.chunk = 0; } else {
      this.seg = Math.max(0, Math.min(this.segments.length - 1, this.seg + d));
      this.chunk = 0;
    }
    speechSynthesis.cancel();
    this.gen++;
    if (!this.playing) { this.playing = true; this._renderPlay(); this._wake(); }
    this._enterSegment();
  }

  _restartChunk() { speechSynthesis.cancel(); this.gen++; this._speak(); }

  _enterSegment() {
    const s = this.segments[this.seg];
    if (!s) return;
    document.querySelectorAll('.speaking').forEach((e) => e.classList.remove('speaking'));
    if (s.el) {
      s.el.classList.add('speaking');
      if (this.follow) s.el.scrollIntoView({ behavior: 'smooth', block: s.block || 'center' });
    }
    try { s.onStart && s.onStart(); } catch (e) { console.error(e); }
    this._speak();
  }

  _speak() {
    const s = this.segments[this.seg];
    if (!s || !this.playing) return;
    this._renderStatus();
    const text = s._chunks[this.chunk];
    const my = ++this.gen;
    const u = this._utter(text);
    u.onend = () => { if (my === this.gen && this.playing) this._advance(); };
    u.onerror = (e) => { if (my === this.gen && this.playing && e.error !== 'interrupted' && e.error !== 'canceled') this._advance(); };
    speechSynthesis.speak(u);
    // Chrome desktop sometimes stalls; nudge with resume
    if (speechSynthesis.paused) speechSynthesis.resume();
  }

  _advance() {
    const s = this.segments[this.seg];
    if (this.chunk + 1 < s._chunks.length) { this.chunk++; this._speak(); return; }
    if (this.seg + 1 < this.segments.length) {
      const gap = s.pause ?? 650;
      this.seg++; this.chunk = 0;
      const my = ++this.gen;
      setTimeout(() => { if (my === this.gen && this.playing) this._enterSegment(); }, gap);
      return;
    }
    // finished script
    this.playing = false;
    this._renderPlay();
    this._renderStatus();
    document.querySelectorAll('.speaking').forEach((e) => e.classList.remove('speaking'));
    if (this.onFinish) this.onFinish(); else this._releaseWake();
  }

  // keep the phone screen on while teaching (speech stops when the screen locks)
  async _wake() {
    try { if ('wakeLock' in navigator && !this.lock) { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => (this.lock = null)); } } catch {}
  }
  _releaseWake() { try { this.lock && this.lock.release(); } catch {} this.lock = null; }
}
