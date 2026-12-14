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
  nodes: [{ id, icon, label, pos: [x, z], size? }], // x ≈ -7..7, z ≈ -3.5..3.5 (auto-rotated on phones)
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
