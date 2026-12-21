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
    u.prev.onclick = () => this.jump(this.mode === 'audio' ? -1 : this.chunk > 0 ? 0 : -1);
    u.next.onclick = () => this.jump(1);
    u.nextTopic.onclick = () => this.onNextTopic && this.onNextTopic();
    u.close.onclick = () => this.stop();
    u.rate.onclick = () => {
      const i = (RATES.indexOf(this.rate) + 1) % RATES.length;
      this.rate = RATES[i < 0 ? 2 : i];
      store.set('ip-rate', this.rate);
      this._renderRate();
      if (this.mode === 'audio') { if (this.audio) this.audio.playbackRate = this.rate; }
      else if (this.playing) this._restartChunk();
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

  // ---------- MP3 mode (pre-recorded natural narration) ----------
  _ensureAudio() {
    if (this.audio) return this.audio;
    const a = (this.audio = new Audio());
    a.preload = 'auto';
    a.addEventListener('timeupdate', () => this._onTime());
    a.addEventListener('ended', () => {
      this.playing = false; this._renderPlay();
      if (this.onFinish) this.onFinish();
    });
    a.addEventListener('play', () => { this.playing = true; this._renderPlay(); });
    a.addEventListener('pause', () => { if (!a.ended) { this.playing = false; this._renderPlay(); } });
    this.ui.bar.querySelector('.pl-prog').addEventListener('click', (e) => {
      if (this.mode !== 'audio' || !a.duration) return;
      const r = e.currentTarget.getBoundingClientRect();
      a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
    });
    if ('mediaSession' in navigator) {
      const ms = navigator.mediaSession;
      const set = (k, f) => { try { ms.setActionHandler(k, f); } catch {} };
      set('play', () => this.resume());
      set('pause', () => this.pause());
      set('previoustrack', () => this.jump(-1));
      set('nexttrack', () => (this.onNextTopic ? this.onNextTopic() : this.jump(1)));
      set('seekbackward', () => { a.currentTime = Math.max(0, a.currentTime - 15); });
      set('seekforward', () => { a.currentTime = Math.min(a.duration || 0, a.currentTime + 15); });
    }
    return a;
  }

  // must be called inside a tap the first time (iPhone), later calls reuse the unlocked element
  playTrack(src, { title = '', nextTopic = false, album = '' } = {}) {
    if (this.mode === 'speech' && this.supported) { this.gen++; speechSynthesis.cancel(); }
    this.mode = 'audio';
    const a = this._ensureAudio();
    this.marks = []; this.curMark = -1; this.onMark = null;
    this.title = title;
    a.src = src;
    a.playbackRate = this.rate;
    a.play().catch((e) => console.warn('play blocked', e));
    this.playing = true;
    this.ui.voice.hidden = true;
    this.ui.nextTopic.hidden = !nextTopic;
    this.ui.bar.hidden = false;
    document.body.classList.add('has-player');
    this._renderPlay();
    this.ui.title.textContent = title;
    this.ui.sec.textContent = '';
    if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Dev Interview Prep', album });
    }
  }

  setMarks(marks, onMark) { this.marks = marks || []; this.onMark = onMark; this.curMark = -1; this._onTime(); }

  _onTime() {
    if (this.mode !== 'audio' || !this.audio) return;
    const t = this.audio.currentTime;
    const d = this.audio.duration || 0;
    this.ui.prog.style.width = d ? `${(t / d) * 100}%` : '0%';
    let idx = -1;
    this.marks.forEach((m, i) => { if (m[0] <= t + 0.05) idx = i; });
    if (idx !== this.curMark && idx >= 0) {
      this.curMark = idx;
      const show = this.marks[idx][1];
      try { this.onMark && this.onMark(show, this.follow); } catch (e) { console.error(e); }
      this.ui.sec.textContent = this.labelFor ? this.labelFor(show) : show;
    }
  }

  // ---------- playback ----------
  load(segments, { title = '', nextTopic = false } = {}) {
    if (this.audio) this.audio.pause();
    this.mode = 'speech';
    this.ui.voice.hidden = false;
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
    if (this.mode === 'audio') { this.audio?.pause(); this.playing = false; this._renderPlay(); return; }
    this.playing = false;
    this.gen++;
    speechSynthesis.cancel();
    this._renderPlay();
    this._releaseWake();
  }

  resume() {
    if (this.mode === 'audio') { this.audio?.play(); this.playing = true; this._renderPlay(); return; }
    if (!this.segments.length) return;
    this.playing = true;
    this._renderPlay();
    this._wake();
    this._speak();
  }

  stop() {
    this.pause();
    if (this.audio) this.audio.removeAttribute('src');
    this.onFinish = null;
    this.ui.bar.hidden = true;
    document.body.classList.remove('has-player');
    document.querySelectorAll('.speaking').forEach((e) => e.classList.remove('speaking'));
    this.segments = [];
    this.onStop && this.onStop();
  }

  jump(d) {
    if (this.mode === 'audio') {
      const a = this.audio; if (!a) return;
      if (!this.marks.length) { a.currentTime = Math.max(0, a.currentTime + 15 * (d || -1)); return; }
      let i = this.curMark;
      if (d === 0 || d < 0) { if (d < 0 && a.currentTime - (this.marks[i]?.[0] ?? 0) < 3) i = Math.max(0, i - 1); }
      else i = Math.min(this.marks.length - 1, i + 1);
      a.currentTime = this.marks[i][0] + 0.01;
      if (a.paused) a.play();
      return;
    }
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
