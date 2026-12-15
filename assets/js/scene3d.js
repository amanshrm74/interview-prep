// 3D flow engine: service tiles with real AWS icons, links, and animated data packets.
// Scene definition format is documented in README.md.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/CSS2DRenderer.js';

const ICON_BASE = new URL('../icons/', import.meta.url).href;
const KIND_COLORS = {
  req: 0x4da3ff,    // request
  res: 0x3ddc84,    // response / success
  data: 0xffb347,   // data / object
  event: 0xff5fa2,  // event / notification
  msg: 0xc77dff,    // queue message
  fail: 0xff4d4d,   // failure
  log: 0x9aa4b2,    // telemetry
};
const TRAVEL = 1.5; // seconds per hop

const texCache = new Map();
function iconTexture(name) {
  if (texCache.has(name)) return texCache.get(name);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const rr = (r) => {
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, r);
  };
  rr(36); ctx.fillStyle = '#ffffff'; ctx.fill();
  const img = new Image();
  img.onload = () => {
    ctx.save(); rr(36); ctx.clip();
    if (name.startsWith('r-')) {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 34, 34, size - 68, size - 68);
    } else {
      ctx.drawImage(img, 0, 0, size, size);
    }
    ctx.restore();
    tex.needsUpdate = true;
  };
  img.src = ICON_BASE + name + '.svg';
  texCache.set(name, tex);
  return tex;
}

const TEXT_COLORS = { amber: '#ffb347', blue: '#4da3ff', green: '#3ddc84', red: '#ff6b6b', purple: '#c77dff', pink: '#ff5fa2', grey: '#9aa4b2' };
function textTexture(text, tone = 'grey', w = 1) {
  const H = 256, W = Math.round(256 * w);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const c = TEXT_COLORS[tone] || tone;
  ctx.beginPath(); ctx.roundRect(6, 6, W - 12, H - 12, 30);
  ctx.fillStyle = '#111933'; ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = c; ctx.stroke();
  const lines = String(text).split('\n');
  let fs = 64;
  ctx.font = `700 ${fs}px system-ui, sans-serif`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  fs = Math.min(fs, Math.floor(fs * (W - 40) / Math.max(widest, 1)), Math.floor((H - 50) / lines.length / 1.2));
  ctx.font = `700 ${fs}px system-ui, sans-serif`;
  ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.2));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function el(cls, text) {
  const d = document.createElement('div');
  d.className = cls;
  if (text != null) d.textContent = text;
  return d;
}

export class FlowScene {
  constructor(container, def, ui) {
    this.container = container;
    this.def = def;
    this.ui = ui; // { caption, counter, tabs, playBtn, prevBtn, nextBtn }
    this.nodes = new Map();
    this.links = [];
    this.packets = [];
    this.badges = [];
    this.scenarioIdx = 0;
    this.stepIdx = 0;
    this.playing = true;
    this.stepTimer = 0;
    this.stepLen = 4;
    this.visible = true;
    this._init();
  }

  _map(x, z) { return this.portrait ? [z * 1.0, x * 1.1] : [x, z]; }

  _init() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.portrait = w / h < 0.9;
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x0b1020);
    scene.fog = new THREE.Fog(0x0b1020, 30, 60);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
    const renderer = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    this.container.appendChild(renderer.domElement);

    const labels = (this.labelRenderer = new CSS2DRenderer());
    labels.setSize(w, h);
    labels.domElement.className = 'label-layer';
    this.container.appendChild(labels.domElement);

    // lights
    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a2035, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(6, 12, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
    scene.add(sun);

    // floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.ShadowMaterial({ opacity: 0.35 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(80, 80, 0x22305a, 0x161f3d);
    grid.position.y = 0.001;
    scene.add(grid);

    (this.def.zones || []).forEach((z) => this._addZone(z));
    this.def.nodes.forEach((n) => this._addNode(n));
    (this.def.links || []).forEach(([a, b, opt]) => this._addLink(a, b, opt || {}));

    const controls = (this.controls = new OrbitControls(this.camera, renderer.domElement));
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 4;
    controls.maxDistance = 45;
    // phone: one finger scrolls the page, two fingers rotate/zoom
    controls.touches = { ONE: -1, TWO: THREE.TOUCH.DOLLY_ROTATE };
    renderer.domElement.style.touchAction = 'pan-y';
    this._fitCamera();

    this.clock = new THREE.Clock();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this._io = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting));
    this._io.observe(this.container);

    this._buildTabs();
    this.setScenario(0);
    renderer.setAnimationLoop(() => this._tick());
  }

  _addZone(z) {
    // Optional mrect: hand-tuned portrait rectangle in final [h1, v1, h2, v2] coords.
    const pr = this.portrait && z.mrect;
    let [x1, z1] = pr ? [z.mrect[0], z.mrect[1]] : this._map(z.rect[0], z.rect[1]);
    let [x2, z2] = pr ? [z.mrect[2], z.mrect[3]] : this._map(z.rect[2], z.rect[3]);
    [x1, x2] = [Math.min(x1, x2), Math.max(x1, x2)];
    [z1, z2] = [Math.min(z1, z2), Math.max(z1, z2)];
    const color = new THREE.Color(z.color || '#8c4fff');
    const wdt = x2 - x1, dep = z2 - z1;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(wdt, dep),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.09, depthWrite: false })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((x1 + x2) / 2, 0.01 + (z.level || 0) * 0.01, (z1 + z2) / 2);
    this.scene.add(plane);
    const pts = [
      new THREE.Vector3(x1, 0.02, z1), new THREE.Vector3(x2, 0.02, z1),
      new THREE.Vector3(x2, 0.02, z2), new THREE.Vector3(x1, 0.02, z2),
    ];
    const border = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineDashedMaterial({ color, dashSize: 0.3, gapSize: 0.18 })
    );
    border.computeLineDistances();
    this.scene.add(border);
    const lab = new CSS2DObject(el('zone-label', z.label));
    lab.element.style.color = color.getStyle();
    lab.element.style.borderColor = color.getStyle();
    lab.position.set(x1 + 0.2, 0.05, z1 + 0.2);
    lab.center.set(0, 0);
    this.scene.add(lab);
  }

  _addNode(n) {
    const size = n.size || 1.3;
    const group = new THREE.Group();
    // Optional mpos: hand-tuned portrait position in final [horizontal, vertical] coords.
    const [x, zPos] = this.portrait && n.mpos ? n.mpos : this._map(n.pos[0], n.pos[1]);
    group.position.set(x, 0, zPos);

    const wf = n.text ? (n.w || 1) : 1;
    const tex = n.text ? textTexture('', n.tone, wf) : iconTexture(n.icon);
    const side = new THREE.MeshStandardMaterial({ color: n.text ? 0x1d2747 : 0xe9edf5, roughness: 0.6, transparent: true });
    const face = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const tile = new THREE.Mesh(new THREE.BoxGeometry(size * wf, size, 0.16), [side, side, side, side, face, side]);
    tile.position.y = size / 2 + 0.25;
    tile.castShadow = true;
    group.add(tile);

    // pedestal + focus ring
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.3, size * 0.38, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: 0x2a3560, roughness: 0.8 })
    );
    ped.position.y = 0.06;
    ped.receiveShadow = true;
    group.add(ped);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(size * 0.72, 0.05, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);

    let textEl = null;
    if (n.text) {
      const tl = new CSS2DObject(el('tile-text t-' + (n.tone || 'grey'), n.text));
      tl.position.set(0, 0, 0.1);
      tile.add(tl);
      textEl = tl.element;
    }
    const label = new CSS2DObject(el('node-label', n.label || ''));
    if (!n.label) label.element.style.display = 'none';
    label.position.set(0, -0.05, size * 0.55);
    label.center.set(0.5, 0);
    group.add(label);

    this.scene.add(group);
    this.nodes.set(n.id, {
      def: n, group, tile, ring, mats: [side, face], size, textEl,
      top: new THREE.Vector3(x, size + 0.5, zPos),
      mid: new THREE.Vector3(x, size / 2 + 0.25, zPos),
      phase: Math.random() * Math.PI * 2, focus: 0, focusTarget: 0, dim: 0, dimTarget: 0,
    });
  }

  _curve(a, b, bend = 0) {
    const A = this.nodes.get(a), B = this.nodes.get(b);
    if (!A || !B) throw new Error(`Unknown node in link ${a} -> ${b}`);
    const p0 = A.mid.clone(), p2 = B.mid.clone();
    const dist = p0.distanceTo(p2);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += 0.6 + dist * 0.12;
    if (bend) {
      const dir = p2.clone().sub(p0).normalize();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(bend);
      mid.add(perp);
    }
    return new THREE.QuadraticBezierCurve3(p0, mid, p2);
  }

  _addLink(a, b, opt) {
    const curve = this._curve(a, b, opt.bend || 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0x5a6fb0, transparent: true, opacity: 0.45 });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, opt.dashed ? 0.02 : 0.035, 8), mat);
    this.scene.add(tube);
    this.links.push({ a, b, curve, mat, glow: 0, bend: opt.bend || 0 });
  }

  _findCurve(from, to, bend) {
    for (const l of this.links) {
      if (l.a === from && l.b === to) return { curve: l.curve, link: l, reverse: false };
      if (l.a === to && l.b === from) return { curve: l.curve, link: l, reverse: true };
    }
    return { curve: this._curve(from, to, bend || 0.8), link: null, reverse: false };
  }

  _fitCamera() {
    const pts = [];
    this.nodes.forEach((n) => {
      const p = n.group.position;
      pts.push(new THREE.Vector3(p.x, n.size + 0.9, p.z), new THREE.Vector3(p.x, -0.4, p.z + n.size * 0.6));
      pts.push(new THREE.Vector3(p.x - n.size * 0.8 * (n.def.w || 1), 0.6, p.z), new THREE.Vector3(p.x + n.size * 0.8 * (n.def.w || 1), 0.6, p.z));
    });
    this.scene.children.filter((o) => o.isLineLoop).forEach((o) => {
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) pts.push(new THREE.Vector3(a.getX(i), 0, a.getZ(i)));
    });
    const box = new THREE.Box3().setFromPoints(pts);
    const center = box.getCenter(new THREE.Vector3());
    center.y = 0.6;
    const elev = THREE.MathUtils.degToRad(this.def.elevation || (this.portrait ? 66 : 50));
    const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
    const cam = this.camera, v = new THREE.Vector3();
    let lo = 3, hi = 120;
    for (let i = 0; i < 28; i++) {
      const d = (lo + hi) / 2;
      cam.position.copy(center).addScaledVector(dir, d);
      cam.lookAt(center);
      cam.updateMatrixWorld();
      const fits = pts.every((p) => { v.copy(p).project(cam); return Math.abs(v.x) < 0.9 && Math.abs(v.y) < 0.86 && v.z < 1; });
      fits ? (hi = d) : (lo = d);
    }
    cam.position.copy(center).addScaledVector(dir, hi);
    this.controls.target.copy(center);
    this.controls.update();
    this.home = { pos: cam.position.clone(), target: center.clone() };
  }

  resetView() {
    this.camera.position.copy(this.home.pos);
    this.controls.target.copy(this.home.target);
    this.controls.update();
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    if ((w / h < 0.9) !== this.portrait) {
      const { def, ui, container, scenarioIdx } = this;
      this.dispose();
      container.appendChild(Object.assign(document.createElement('div'), { className: 'hint', textContent: 'drag to rotate · 2 fingers on phone' }));
      const fresh = new FlowScene(container, def, ui);
      fresh.setScenario(scenarioIdx);
      this.replacedBy = fresh;
      return;
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
    this._fitCamera();
  }

  // ---------- scenarios ----------
  _buildTabs() {
    const tabs = this.ui.tabs;
    tabs.innerHTML = '';
    this.def.scenarios.forEach((s, i) => {
      const b = document.createElement('button');
      b.textContent = s.name;
      b.onclick = () => this.setScenario(i);
      tabs.appendChild(b);
    });
    this.ui.playBtn.onclick = () => this.togglePlay();
    this.ui.nextBtn.onclick = () => this.go(1, true);
    this.ui.prevBtn.onclick = () => this.go(-1, true);
    if (this.ui.resetBtn) this.ui.resetBtn.onclick = () => this.resetView();
  }

  setScenario(i) {
    this.scenarioIdx = i;
    [...this.ui.tabs.children].forEach((b, j) => b.classList.toggle('active', i === j));
    this._startStep(0);
  }

  // used by the audio narrator: show a specific scenario step and hold it (no auto-advance)
  goto(si, sj) {
    if (si !== this.scenarioIdx) {
      this.scenarioIdx = si;
      [...this.ui.tabs.children].forEach((b, j) => b.classList.toggle('active', si === j));
    }
    if (this.playing) this.togglePlay();
    this._startStep(sj);
  }

  togglePlay() {
    this.playing = !this.playing;
    this.ui.playBtn.textContent = this.playing ? '❚❚' : '▶';
    this.ui.playBtn.setAttribute('aria-label', this.playing ? 'Pause' : 'Play');
    if (this.playing && this.stepTimer >= this.stepLen) this.go(1);
  }

  // play every scenario back to back (used while the audio lesson talks about the flow)
  tour() {
    this.touring = true;
    this.setScenario(0);
    if (!this.playing) this.togglePlay();
  }

  go(d, manual) {
    const steps = this.def.scenarios[this.scenarioIdx].steps;
    let n = this.stepIdx + d;
    if (manual) this.touring = false;
    if (n >= steps.length && this.touring && !manual) {
      this.setScenario((this.scenarioIdx + 1) % this.def.scenarios.length);
      return;
    }
    if (n >= steps.length) n = 0;
    if (n < 0) n = steps.length - 1;
    if (manual && this.playing) this.togglePlay();
    this._startStep(n);
  }

  _clearStep() {
    this.packets.forEach((p) => { this.scene.remove(p.mesh); p.label && p.mesh.remove(p.label); });
    this.packets = [];
    this.badges.forEach((b) => b.parent.remove(b));
    this.badges = [];
  }

  _startStep(i) {
    this._clearStep();
    this.stepIdx = i;
    this.stepTimer = 0;
    const sc = this.def.scenarios[this.scenarioIdx];
    const step = sc.steps[i];
    this.ui.caption.innerHTML = step.text;
    this.ui.counter.textContent = `Step ${i + 1} / ${sc.steps.length}`;

    // focus / dim
    const focus = new Set(step.focus || []);
    (step.flows || []).forEach((f) => { focus.add(f.from); focus.add(f.to); });
    this.nodes.forEach((n, id) => {
      n.focusTarget = (step.focus || []).includes(id) ? 1 : 0;
      n.dimTarget = focus.size && !focus.has(id) ? 1 : 0;
    });

    // badges
    Object.entries(step.badges || {}).forEach(([id, text]) => {
      const n = this.nodes.get(id);
      if (!n) return;
      const isBad = text.startsWith('!');
      const b = new CSS2DObject(el('badge' + (isBad ? ' bad' : ''), isBad ? text.slice(1) : text));
      b.position.set(0, n.size + 0.55, 0);
      b.center.set(0.5, 1);
      n.group.add(b);
      this.badges.push(b);
    });

    // packets
    let end = 0;
    (step.flows || []).forEach((f) => {
      const count = f.count || 1;
      for (let k = 0; k < count; k++) {
        const start = (f.at || 0) + k * (f.gap || 0.35);
        const { curve, link, reverse } = this._findCurve(f.from, f.to, f.bend);
        const kind = f.kind || 'req';
        const color = KIND_COLORS[kind] || KIND_COLORS.req;
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(kind === 'log' ? 0.12 : 0.17, 20, 16),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3 })
        );
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(0.34, 16, 12),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false })
        );
        mesh.add(glow);
        mesh.visible = false;
        let label = null;
        if (f.label && k === 0) {
          label = new CSS2DObject(el('packet-label k-' + kind, f.label));
          label.position.set(0, 0.42, 0);
          label.center.set(0.5, 1);
          label.visible = false;
          mesh.add(label);
        }
        this.scene.add(mesh);
        const dur = (f.dur || TRAVEL);
        this.packets.push({ mesh, label, curve, reverse, link, start, dur, kind, done: false });
        end = Math.max(end, start + dur);
      }
    });
    const readTime = Math.max(3.2, step.text.replace(/<[^>]+>/g, '').length * 0.05);
    this.stepLen = Math.max(end + 1.2, readTime);
  }

  _tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.visible || document.hidden) return;
    const t = this.clock.elapsedTime;
    this.stepTimer += dt;

    // billboard tiles toward camera (around Y), idle bob, focus / dim easing
    const cam = this.camera.position;
    this.nodes.forEach((n) => {
      const p = n.group.position;
      n.tile.quaternion.copy(this.camera.quaternion);
      n.focus += (n.focusTarget - n.focus) * Math.min(1, dt * 6);
      n.dim += (n.dimTarget - n.dim) * Math.min(1, dt * 6);
      n.tile.position.y = n.size / 2 + 0.25 + Math.sin(t * 1.6 + n.phase) * 0.04 + n.focus * 0.25;
      const s = 1 + n.focus * 0.12;
      n.tile.scale.set(s, s, s);
      n.ring.material.opacity = n.focus * (0.6 + Math.sin(t * 5) * 0.3);
      const op = 1 - n.dim * 0.55;
      n.mats.forEach((m) => (m.opacity = op));
      if (n.textEl) n.textEl.style.opacity = op;
    });

    // links fade
    this.links.forEach((l) => {
      l.glow = Math.max(0, l.glow - dt * 1.5);
      l.mat.opacity = 0.35 + l.glow * 0.55;
      l.mat.color.setHex(l.glow > 0.05 ? 0x9ec5ff : 0x5a6fb0);
    });

    // packets
    const st = this.stepTimer;
    this.packets.forEach((p) => {
      const local = (st - p.start) / p.dur;
      if (local < 0) return;
      p.mesh.visible = true;
      if (p.label) p.label.visible = true;
      let u = Math.min(local, 1);
      if (p.kind === 'fail') {
        // travels 60%, shakes, then fades
        const stopAt = 0.6;
        if (u > stopAt) {
          const shake = Math.sin(st * 60) * 0.06 * Math.max(0, 1 - (local - stopAt) * 1.5);
          u = stopAt;
          const pos = p.curve.getPointAt(p.reverse ? 1 - u : u);
          p.mesh.position.set(pos.x + shake, pos.y, pos.z);
          p.mesh.scale.setScalar(1 + Math.max(0, local - stopAt) * 0.6);
          return;
        }
      }
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; // ease in-out
      const pos = p.curve.getPointAt(p.reverse ? 1 - e : e);
      p.mesh.position.copy(pos);
      if (p.link && local <= 1) p.link.glow = 1;
      if (local >= 1 && p.kind !== 'fail') {
        // park on the target, shrinking
        const fade = Math.max(0, 1 - (local - 1) * 2.5);
        p.mesh.scale.setScalar(Math.max(0.001, fade));
        if (p.label) p.label.visible = fade > 0.1;
      }
    });

    if (this.playing && this.stepTimer >= this.stepLen) this.go(1);

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this._onResize);
    this._io.disconnect();
    this.renderer.dispose();
    this.container.innerHTML = '';
  }
}
