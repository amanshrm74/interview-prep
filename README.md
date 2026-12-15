# Interview Prep

Personal interview preparation site — every concept as a live 3D flow first, then the interview answer.
Deployed to GitHub Pages on every push to `main`.

Live: https://amanshrm74.github.io/interview-prep/

## Structure

```
index.html            home: topic cards + progress
topic.html?t=aws      subtopics of a topic
learn.html?t=aws&s=s3 one subtopic page (3D scene + content)
data/topics.js        registry of topics and subtopics
data/<topic>/<id>.js  content + scene for one subtopic
assets/js/scene3d.js  three.js flow engine
assets/js/app.js      page rendering
assets/icons/         official AWS architecture icons (via MIT-licensed aws-icons package)
assets/vendor/three/  three.js r170 (bundled, no CDN)
```

## Adding a subtopic

1. Add an entry to `data/topics.js` (`id`, `title`, `icon`, `group`, `tagline`).
2. Create `data/<topic>/<id>.js` exporting `{ title, brain, resume?, scene, limits, concepts, use, avoid, failures, qa, pitch, related }`.

## Scene format

```js
scene: {
  elevation: 50,                                  // optional camera angle
  nodes: [{ id, icon, label, pos: [x, z], size?, mpos? }], // x ≈ -7..7, z ≈ -3.5..3.5 (auto-rotated on phones)
  // mpos: [h, v] optional hand-placed phone position (h ≈ -3.4..3.4, v ≈ -8..5); zones can take mrect: [h1, v1, h2, v2]
  zones: [{ label, rect: [x1, z1, x2, z2], color, level? }],
  links: [['a', 'b', { bend?, dashed? }]],
  scenarios: [{ name, steps: [{
    text,                                          // caption (HTML)
    flows: [{ from, to, kind?, label?, at?, count?, gap?, dur?, bend? }],
    focus: ['id'],                                 // highlight nodes
    badges: { id: 'text' },                        // prefix '!' for a red badge
  }] }],
}
```

Packet kinds: `req` (blue), `res` (green), `data` (amber), `msg` (purple), `event` (pink), `fail` (red, stops and shakes), `log` (grey).

## Extras per subtopic (`data/<topic>/extra/<id>.js`)

```js
export default {
  // "Connects to other services" hub. dir: in = other service sends to/calls this one, out = this one calls it, both
  connects: [{ s: 'lambda' /* or icon + name */, dir: 'in' | 'out' | 'both', how, why }],
  // one animated diagram per core concept (same order as `concepts`), rendered by assets/js/viz2d.js
  viz: [{
    nodes: [[id, icon | null, label, x, y, { tone?, w?, big?, dash? }]],  // icon null = text box
    edges: [[from, to, kind, label?, { curve?, both?, dash? }]],
    groups: [[x0, y0, x1, y1, label, tone]], notes: [[x, y, text, tone?]],
    seq: true,  // animate edges one after another
  }],
};
```

## Audio teacher

`assets/js/narrator.js` reads each lesson with the browser's built-in text-to-speech (no audio files).
Lessons are hand-written narrated scripts in `data/<topic>/audio.js` (`intro`, `outro`, `lessons[id] = [[show, text], …]`).
`show` (intro, brain, concepts, flow, hub, failures, qa, pitch, limits) decides which part of the page scrolls into view;
`flow` also plays every 3D scenario back to back. Subtopics without a script fall back to reading the page (`buildDetailedScript`). Topic playlists render the next
lesson in place so speech keeps going without a page reload. A screen wake lock keeps the phone awake while playing.

### Recorded narration (MP3)

Topics with `narrated: true` in `data/topics.js` play pre-recorded MP3s from `audio/<topic>/` (natural Kokoro voice
`af_heart`), with `timings.json` marking when each paragraph starts so the page follows along. Regenerate after editing
`data/<topic>/audio.js`: delete the changed MP3s (or the timings entry) and run
`python3 tools/gen_audio.py aws data` (needs `pip install kokoro-onnx soundfile`, ffmpeg, and the model files in `~/tts`).
