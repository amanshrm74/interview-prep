# Interview Prep

Personal interview preparation site. Every concept is a picture to remember, an interactive visual in that topic's own
language, then the interview answer.
Deployed to GitHub Pages on every push to `main`.

Live: https://amanshrm74.github.io/interview-prep/

## Structure

```
index.html                 home: topic cards + progress
topic.html?t=aws           subtopics of a topic
learn.html?t=aws&s=s3      one lesson
data/topics.js             registry of topics and subtopics
data/<topic>/<id>.js       lesson content
data/<topic>/visual/<id>.js  memory card + interactive visual for the lesson
data/<topic>/audio.js      narrated lesson scripts
assets/js/app.js           page rendering + audio teacher
assets/js/viz/             visual engines (stepper + one file per engine)
assets/icons/              official AWS architecture icons (via MIT-licensed aws-icons package)
```

## Lesson page

Header → **Remember it** card (hook, 3 facts, interview trap, the full analogy folded inside) → **See it work** (the
interactive visual) → one tabbed panel: Interview (30-second answer, questions, resume angle) · How it works · What breaks ·
Numbers · Connects to. Nothing is shown twice.

## Adding a lesson

1. Add an entry to `data/topics.js` (`id`, `title`, `icon`, `group`, `tagline`).
2. Create `data/<topic>/<id>.js` exporting `{ title, brain, resume?, limits, concepts, use, avoid, failures, qa, pitch, related, connects?, scene? }`.
3. Create `data/<topic>/visual/<id>.js` with a `card` and either `scenarios` (any engine) or nothing, in which case the
   lesson's `scene` is drawn by the 2D architecture engine.

## Visuals (`data/<topic>/visual/<id>.js`)

```js
export default {
  engine: 'loop',                                  // default engine for all scenarios
  cfg: { … },                                      // engine config shared by scenarios
  card: { emoji, hook, facts: [3 facts], trap },   // "Remember it as" card
  scenarios: [{ name, engine?, cfg?, code?, init?, steps: [{ text, line?, ...state }] }],
};
```

Each step's state is merged onto the previous one: `key` replaces, `'+key'` appends (also inside objects of lists),
`'-key'` removes; `note`, `line`, `badges`, `flash` last one step. `line` highlights code lines (`3`, `'2-4'`, `'1,6'`).
Item tone prefixes: `!` red, `+` green, `~` amber, `*` purple, `^` blue, `_` grey, `%` pink.

| engine | picture | used for |
|---|---|---|
| `arch` | services and packets in 2D, from a lesson's `scene` | AWS, HA/DR, IaC, orchestration, config |
| `loop` | call stack, task queues, loop phases, libuv pool | Node event loop |
| `lanes` | timelines: who is busy when | async, retries, deploys, SLOs, tracing, profiling |
| `pipe` | stages with buffers and a moving token | streams, middleware, CI/CD, RAG, document AI |
| `heap` | GC roots → young → old + heap chart | memory & leaks |
| `types` | type/class cards, unions, transforms | TypeScript, SOLID & patterns |
| `tree` | React component tree with re-renders | rendering, state, performance |
| `btree` | B-tree descent + heap pages | indexes |
| `table` | rows with versions, locks, partitions | MVCC, schema, logs, evals |
| `swim` | concurrent sessions + shared rows | transactions, locking, outbox |
| `seq` | sequence diagram | caching, replication, sagas, tool calls |
| `redis` | keys drawn as data structures + command log | Redis, streams, rate limiting |
| `vec` | 2D embedding space | embeddings & vector search |
| `ring` | consistent-hashing ring | sharding |

### Architecture scene format (`scene` in a lesson file, drawn by `arch`)

```js
scene: {
  nodes: [{ id, icon | text, label?, tone?, w?, pos: [x, z], mpos?: [h, v], size? }],  // mpos = hand-placed phone position
  zones: [{ label, rect: [x1, z1, x2, z2], mrect?, color }],
  links: [['a', 'b', { bend?, dashed? }]],
  scenarios: [{ name, steps: [{ text, flows: [{ from, to, kind?, label?, at?, count?, gap?, dur?, bend? }], focus: ['id'], badges: { id: 'text' } }] }],
}
```

Packet kinds: `req` (blue), `res` (green), `data` (amber), `msg` (purple), `event` (pink), `fail` (red, stops), `log` (grey).

## Audio teacher

`assets/js/narrator.js` reads each lesson with the browser's built-in text-to-speech (no audio files).
Lessons are hand-written narrated scripts in `data/<topic>/audio.js` (`intro`, `outro`, `lessons[id] = [[show, text], …]`).
`show` (intro, brain, concepts, flow, hub, failures, qa, pitch, limits) decides which part of the page scrolls into view;
`flow` also plays every visual scenario back to back. Subtopics without a script fall back to reading the page (`buildDetailedScript`). Topic playlists render the next
lesson in place so speech keeps going without a page reload. A screen wake lock keeps the phone awake while playing.

### Recorded narration (MP3)

Topics with `narrated: true` in `data/topics.js` play pre-recorded MP3s from `audio/<topic>/` (natural Kokoro voice
`af_heart`), with `timings.json` marking when each paragraph starts so the page follows along. Regenerate after editing
`data/<topic>/audio.js`: delete the changed MP3s (or the timings entry) and run
`python3 tools/gen_audio.py aws data` (needs `pip install kokoro-onnx soundfile`, ffmpeg, and the model files in `~/tts`).
