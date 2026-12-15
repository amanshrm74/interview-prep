export default {
  title: 'Hooks & effects',
  brain: `Each component render is a <b>photograph</b>. In a given snapshot, props and state are frozen values. Hooks are <b>numbered drawers</b> React keeps next to your component. The first <code>useState</code> is drawer 1, the second is drawer 2, and so on. That's why hooks must be called in the <b>same order every time</b>: no ifs, no loops. <b>Effects</b> are "after the photo is taken, go sync with the outside world" (subscribe, connect, fetch). Every effect that connects must also <b>disconnect</b> (cleanup).`,
  resume: `Real-time dashboards (WebSocket subscriptions in useEffect), polling, chart libraries, and the classic stale-closure bug in an interval that always logs the old count. Interviewers ask "useEffect vs useLayoutEffect", "why did my effect run twice?" and "what's a stale closure?"`,
  scene: {
    nodes: [
      { id: 'comp', text: 'TrayStatus({ trayId })', tone: 'purple', w: 1.9, pos: [-5, 0], size: 1.1, mpos: [0, -7.4] },
      { id: 'h1', text: 'drawer 1\nuseState(status)', tone: 'blue', w: 1.6, pos: [-1.6, -2.2], size: 0.95, mpos: [-1.8, -4.4] },
      { id: 'h2', text: 'drawer 2\nuseRef(socket)', tone: 'blue', w: 1.6, pos: [-1.6, 0], size: 0.95, mpos: [1.8, -4.4] },
      { id: 'h3', text: 'drawer 3\nuseEffect(subscribe, [trayId])', tone: 'amber', w: 2.3, pos: [-1.6, 2.2], size: 0.95, mpos: [0, -1.8] },
      { id: 'ws', icon: 'apigw', label: 'WebSocket (status updates)', pos: [2.8, 2.2], mpos: [0, 1.2] },
      { id: 'dom', icon: 'r-mobileclient', label: 'Screen', pos: [2.8, -2.2], mpos: [0, 4.2] },
    ],
    links: [['comp', 'h1'], ['comp', 'h2'], ['comp', 'h3'], ['h3', 'ws'], ['ws', 'h1', { dashed: true, bend: 0.4 }], ['h1', 'dom']],
    scenarios: [
      {
        name: 'Effect lifecycle',
        steps: [
          { text: 'First render for tray T-12: hooks are created in order — state, ref, effect. The screen commits.', flows: [{ from: 'comp', to: 'h1' }, { from: 'comp', to: 'h2', at: 0.3 }, { from: 'comp', to: 'h3', at: 0.6 }, { from: 'h1', to: 'dom', kind: 'res', at: 1.2 }] },
          { text: '<b>After paint</b>, the effect runs: it subscribes to <code>tray:T-12</code> on the WebSocket.', flows: [{ from: 'h3', to: 'ws', kind: 'event', label: 'subscribe T-12' }] },
          { text: 'Messages call <code>setStatus</code> → re-render → screen updates. The effect does <b>not</b> re-run because <code>trayId</code> didn\'t change.', flows: [{ from: 'ws', to: 'h1', kind: 'msg', label: 'STERILIZED', bend: 0.4 }, { from: 'h1', to: 'dom', kind: 'res', at: 0.9 }] },
          { text: 'User opens tray T-13: dependencies changed, so React runs the <b>cleanup</b> (unsubscribe T-12) then the effect again (subscribe T-13). No leaked subscriptions.', flows: [{ from: 'h3', to: 'ws', kind: 'fail', label: 'unsubscribe T-12' }, { from: 'h3', to: 'ws', kind: 'event', label: 'subscribe T-13', at: 1 }] },
        ],
      },
      {
        name: 'Stale closure',
        steps: [
          { text: 'An effect with <code>[]</code> deps starts <code>setInterval(() =&gt; setCount(count + 1), 1000)</code>.', flows: [{ from: 'comp', to: 'h3' }] },
          { text: 'The callback captured <code>count</code> from the <b>first</b> render (0). Every tick sets 0 + 1 — the counter is stuck at 1.', flows: [{ from: 'h3', to: 'h1', kind: 'fail', count: 3, gap: 0.4, label: 'count = 0 forever' }], badges: { h1: '!stuck at 1' } },
          { text: 'Fixes: functional update <code>setCount(c =&gt; c + 1)</code>, list the dependency (and accept re-subscribing), or read the latest value via a ref / <code>useEffectEvent</code>.', flows: [{ from: 'h3', to: 'h1', kind: 'res', label: 'c => c + 1' }] },
        ],
      },
    ],
  },
  limits: [
    ['Rules of hooks', 'Only at the top level of components/custom hooks; same order every render (lint: eslint-plugin-react-hooks)'],
    ['useEffect', 'After paint; for syncing with external systems'],
    ['useLayoutEffect', 'After DOM mutation, before paint; measuring layout (blocks paint)'],
    ['useEffectEvent', 'Stable in React 19.2: read latest props/state inside effects without re-running them'],
    ['React 19 additions', '<code>use()</code> (read promises/context), useActionState, useOptimistic, useFormStatus, ref as a prop'],
  ],
  concepts: [
    { h: 'Snapshots', html: '<p>Each render sees its own props and state. Setting state doesn\'t change the current variable — it schedules a new render with the new value.</p>' },
    { h: 'useState vs useReducer vs useRef', html: '<p>useState for simple values; useReducer for related state transitions; useRef for mutable values that shouldn\'t trigger renders (timers, DOM nodes, latest values).</p>' },
    { h: 'Effects are for synchronisation', html: '<p>Use effects to connect to things outside React (sockets, subscriptions, DOM APIs, analytics). Not for deriving data (compute during render) or for responding to events (do it in the handler).</p>' },
    { h: 'Dependencies & cleanup', html: '<p>Deps list everything the effect reads. Cleanup undoes the effect; runs before the next effect and on unmount. StrictMode runs setup→cleanup→setup in dev to prove cleanup works.</p>' },
    { h: 'You might not need an effect', html: '<p>Derived values: compute in render (or useMemo). Resetting state on prop change: use a key. Fetching: prefer a data library or framework loader. Chained effects → usually one event handler.</p>' },
    { h: 'Custom hooks', html: '<p>Extract stateful logic (useTraySubscription) to reuse it; each call gets its own state. They share logic, not state.</p>' },
  ],
  use: [
    'useEffect for subscriptions, timers, imperative libraries',
    'useRef for DOM access and values outside render',
    'Custom hooks to package reusable stateful logic',
  ],
  avoid: [
    'Effects that only set derived state',
    'Missing dependencies / disabling the lint rule',
    'Fetching in effects without cancellation or race handling',
  ],
  failures: [
    { w: 'Infinite render loop', why: 'Effect sets state that is in its own deps (or a new object every render).', fix: 'Derive in render, stabilise deps, or move logic to an event.' },
    { w: 'Stale values in callbacks', why: 'Closure captured an old render.', fix: 'Functional updates, correct deps, refs/useEffectEvent.' },
    { w: 'Memory leaks / duplicate subscriptions', why: 'No cleanup.', fix: 'Always return a cleanup.' },
    { w: 'Out-of-order fetch results', why: 'Earlier slow request resolves after later one.', fix: 'Ignore flag / AbortController in cleanup, or TanStack Query.' },
  ],
  qa: [
    { q: 'useEffect vs useLayoutEffect?', a: '<p>useEffect runs after the browser paints — use it for most synchronisation. useLayoutEffect runs after DOM mutations but before paint, so you can measure layout and update without flicker; it blocks painting, so use it sparingly.</p>' },
    { q: 'Why must hooks be called in the same order?', a: '<p>React identifies hooks by call order within a component, not by name. Conditional or looped hooks shift the order between renders, so state would be read from the wrong slot.</p>' },
    { q: 'What is a stale closure and how do you fix it?', a: '<p>A function (like an interval or event callback created in an effect) captures values from the render in which it was created, so it keeps seeing old state. Fix with functional state updates, correct dependency arrays, refs holding the latest value, or useEffectEvent.</p>' },
    { q: 'Why does my effect run twice?', a: '<p>In development, StrictMode mounts, unmounts and remounts components to reveal effects without proper cleanup. It doesn\'t happen in production; the fix is correct cleanup, not removing StrictMode.</p>' },
  ],
  pitch: `Each render is a snapshot of props and state, and hooks are slots React tracks by call order, which is why they stay at the top level. I use effects only to synchronise with outside systems like WebSocket subscriptions or imperative libraries. Every effect lists its dependencies and returns a cleanup, and StrictMode's double-run proves the cleanup works. Derived data is computed during render, responses to user actions live in event handlers, and stale closures are fixed with functional updates or useEffectEvent. That's how the real-time tray-status screens stay leak-free.`,
  related: ['rendering', 'patterns', 'data', 'perf'],
  connects: [
    { s: 'rendering', dir: 'in', how: 'Effects run after commit', why: 'Know when your code runs.' },
    { s: 'patterns', dir: 'out', how: 'Custom hooks', why: 'Reuse stateful logic.' },
    { s: 'data', dir: 'out', how: 'Replace fetch-in-effect with a query library', why: 'Caching, races, retries handled.' },
    { s: 'aws/apigateway', dir: 'in', how: 'WebSocket API pushes updates', why: 'Effects subscribe and clean up.' },
    { s: 'node/eventloop', dir: 'both', how: 'Same JS model: closures, microtasks', why: 'Stale closures are a JS concept.' },
  ],
  viz: [
    { nodes: [['r1', null, 'render 1\ncount = 0', 0, 0.8, { tone: 'blue' }], ['r2', null, 'render 2\ncount = 1', 2.6, 0.8, { tone: 'blue' }], ['r3', null, 'render 3\ncount = 2', 5.2, 0.8, { tone: 'blue' }]], edges: [['r1', 'r2', 'res', 'setCount'], ['r2', 'r3', 'res', 'setCount']], seq: true },
    { nodes: [['s', null, 'useState: value', 0, 0, { tone: 'blue' }], ['d', null, 'useReducer: transitions', 0, 1.1, { tone: 'purple' }], ['f', null, 'useRef: no re-render', 0, 2.2, { tone: 'grey' }]] },
    { nodes: [['c', null, 'commit + paint', 0, 0.8, { tone: 'green' }], ['e', null, 'effect: subscribe', 2.8, 0.8, { tone: 'amber' }], ['x', 'apigw', 'socket', 5.4, 0.8]], edges: [['c', 'e', 'res'], ['e', 'x', 'event']] },
    { nodes: [['a', null, 'deps changed', 0, 0.8, { tone: 'amber' }], ['b', null, 'cleanup old', 2.4, 0.8, { tone: 'red' }], ['c', null, 'run new', 4.8, 0.8, { tone: 'green' }]], edges: [['a', 'b', 'res'], ['b', 'c', 'res']], seq: true },
    { nodes: [['x', null, 'effect → setFullName', 0, 0.8, { tone: 'red' }], ['y', null, 'const fullName =\n first + " " + last', 3.4, 0.8, { tone: 'green' }]] },
    { nodes: [['h', null, 'useTraySubscription(id)', 0, 0.8, { tone: 'purple' }], ['a', null, 'screen A', 3.4, 0, { tone: 'blue' }], ['b', null, 'screen B', 3.4, 1.6, { tone: 'blue' }]], edges: [['h', 'a', 'res', 'own state'], ['h', 'b', 'res', 'own state']] },
  ],
};
