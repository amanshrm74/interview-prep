export default {
  title: 'Concurrent features',
  brain: `Old React was a <b>cook who couldn't stop mid-recipe</b>. Once a big render started, a new urgent order (a keystroke) had to wait. Concurrent React can <b>pause</b> a low-priority dish, serve the urgent one, then resume or throw away the stale work. You label the work. A <b>transition</b> means "this can wait". <b>Suspense</b> means "show this placeholder while that part isn't ready". A <b>View Transition</b> means "animate between the old and new screen instead of jumping".`,
  resume: `Search-as-you-type over big lists, switching tabs on dashboards, and showing skeletons while sections load are concurrent features. Expect "what does startTransition do?", "useTransition vs useDeferredValue?" and "how does Suspense work?"`,
  scene: {
    nodes: [
      { id: 'kb', icon: 'r-user', label: 'User typing "ord"', pos: [-6.2, 0], mpos: [0, -7.8] },
      { id: 'urg', text: 'Urgent lane\ninput value', tone: 'red', w: 1.5, pos: [-2.8, -2], size: 1, mpos: [-1.8, -5] },
      { id: 'tr', text: 'Transition lane\nfilter 5,000 items', tone: 'blue', w: 1.8, pos: [-2.8, 2], size: 1, mpos: [1.8, -5] },
      { id: 'sch', text: 'Scheduler\n(interruptible render)', tone: 'purple', w: 1.9, pos: [0.8, 0], size: 1.05, mpos: [0, -2.2] },
      { id: 'sus', text: '<Suspense fallback>\nskeleton', tone: 'amber', w: 1.8, pos: [4, 2], size: 0.95, mpos: [1.8, 0.8] },
      { id: 'dom', icon: 'r-mobileclient', label: 'Screen', pos: [4.4, -2], mpos: [-1.8, 1] },
      { id: 'api', icon: 'r-internet', label: 'Slow section data', pos: [6.4, 0.6], mpos: [1.8, 3.8], size: 1.1 },
    ],
    links: [['kb', 'urg'], ['kb', 'tr'], ['urg', 'sch'], ['tr', 'sch'], ['sch', 'dom'], ['sch', 'sus'], ['sus', 'api']],
    scenarios: [
      {
        name: 'Transitions',
        steps: [
          { text: 'Each keystroke updates two things: the input text (urgent) and the filtered list (can wait). The list update is wrapped in <code>startTransition</code> (or the list reads <code>useDeferredValue(query)</code>).', flows: [{ from: 'kb', to: 'urg', label: 'o' }, { from: 'kb', to: 'tr', label: 'o' }] },
          { text: 'React renders the urgent update first — the input never lags.', flows: [{ from: 'urg', to: 'sch', kind: 'event' }, { from: 'sch', to: 'dom', kind: 'res', label: 'input = "o"', at: 0.7 }] },
          { text: 'It starts rendering the big list in the background; another keystroke arrives — React <b>abandons</b> the stale list render and starts again with "or".', flows: [{ from: 'tr', to: 'sch', kind: 'data' }, { from: 'kb', to: 'urg', label: 'r', at: 0.6 }, { from: 'sch', to: 'tr', kind: 'fail', label: 'discard', at: 1.1 }] },
          { text: 'When the user pauses, the final list commits. <code>isPending</code> from <code>useTransition</code> can dim the old list meanwhile.', flows: [{ from: 'sch', to: 'dom', kind: 'res', label: 'list for "ord"' }] },
        ],
      },
      {
        name: 'Suspense',
        steps: [
          { text: 'A dashboard section reads data that isn\'t ready (a suspending query / <code>use(promise)</code> / lazy component). It <b>suspends</b>.', flows: [{ from: 'sch', to: 'sus' }, { from: 'sus', to: 'api', at: 0.7 }] },
          { text: 'The nearest <code>&lt;Suspense&gt;</code> boundary shows its fallback skeleton; the rest of the page is interactive.', flows: [{ from: 'sus', to: 'dom', kind: 'res', label: 'skeleton', bend: 0.6 }] },
          { text: 'Data arrives → the section renders. During a transition, React keeps showing the <b>old content</b> instead of flashing a skeleton again.', flows: [{ from: 'api', to: 'sus', kind: 'res' }, { from: 'sus', to: 'dom', kind: 'res', at: 0.8, bend: 0.6 }] },
          { text: 'With <code>&lt;ViewTransition&gt;</code> (stable in React 19.3) the swap animates using the browser\'s View Transition API.', focus: ['dom'] },
        ],
      },
    ],
  },
  limits: [
    ['startTransition / useTransition', 'Mark updates as non-urgent; isPending flag'],
    ['useDeferredValue', 'Render with a lagging copy of a value; same effect when you don\'t own the setter'],
    ['Suspense', 'Declarative loading boundaries for lazy code, suspense-enabled data, use(promise), streaming SSR'],
    ['&lt;Activity&gt;', 'React 19.2: hide UI while keeping its state (mode="hidden")'],
    ['&lt;ViewTransition&gt;', 'Stable in React 19.3 (Sept 2026): animate enter/exit/update during transitions'],
  ],
  concepts: [
    { h: 'Concurrent rendering', html: '<p>Rendering can be interrupted, prioritised and discarded. Commits are still atomic — users never see half-rendered UI.</p>' },
    { h: 'Urgent vs transition updates', html: '<p>Typing, clicking, pressing → urgent. Showing results, switching tabs, navigating → transitions. Transitions are interruptible and don\'t show fallbacks for already-visible content.</p>' },
    { h: 'useTransition vs useDeferredValue', html: '<p>useTransition wraps the state update you control. useDeferredValue derives a deferred copy when you only receive the value (e.g. a prop).</p>' },
    { h: 'Suspense boundaries', html: '<p>Place them where a loading state makes sense to users (per panel/section), not around every component. Pair with Error Boundaries for failures.</p>' },
    { h: 'Streaming SSR', html: '<p>On the server, Suspense boundaries let HTML stream in chunks: shell first, slow sections later (see Server Components).</p>' },
  ],
  use: [
    'Search/filter over big data, tab switches, route changes',
    'Suspense boundaries per independently loading section',
    'View transitions for list reorders and page changes',
  ],
  avoid: [
    'Wrapping controlled input updates in transitions (input must be urgent)',
    'One giant Suspense boundary around the app',
    'Using transitions instead of fixing slow components',
  ],
  failures: [
    { w: 'Input lags while list filters', why: 'Everything urgent.', fix: 'Transition / deferred value for the list.' },
    { w: 'Content flashes back to skeleton', why: 'Navigation not in a transition.', fix: 'startTransition for navigation.' },
    { w: 'Whole page blank while one widget loads', why: 'Single high boundary.', fix: 'Granular Suspense boundaries.' },
    { w: 'Errors crash the page', why: 'No error boundary around suspending parts.', fix: 'Error Boundaries next to Suspense.' },
  ],
  qa: [
    { q: 'What does startTransition do?', a: '<p>It marks state updates as non-urgent. React keeps urgent updates (typing) responsive, renders the transition in the background, can interrupt or discard it if newer input arrives, and won\'t replace visible content with Suspense fallbacks during it.</p>' },
    { q: 'useTransition vs useDeferredValue?', a: '<p>useTransition when you own the state update — wrap the setter and get isPending. useDeferredValue when you receive a value (like a prop or query) and want expensive children to render with a lagging version.</p>' },
    { q: 'How does Suspense work?', a: '<p>A component that isn\'t ready (lazy code, suspense-enabled data, use(promise)) suspends; React shows the nearest Suspense boundary\'s fallback and retries rendering when the promise resolves. On the server it enables streaming HTML for each boundary.</p>' },
  ],
  pitch: `Concurrent React lets me tell React what's urgent. Typing and clicking stay urgent, while expensive results like filtering thousands of items go into a transition or useDeferredValue, which React can interrupt and discard when newer input arrives. Suspense boundaries, placed per section and paired with error boundaries, give declarative loading states and streaming SSR. Navigation in a transition avoids flashing skeletons. Now that View Transitions are stable in 19.3, those swaps can be animated too.`,
  related: ['perf', 'data', 'server', 'rendering'],
  connects: [
    { s: 'rendering', dir: 'in', how: 'Fiber enables interruptible renders', why: 'Foundation of concurrency.' },
    { s: 'perf', dir: 'both', how: 'Responsiveness without blocking', why: 'Better INP.' },
    { s: 'data', dir: 'in', how: 'Suspense-enabled queries', why: 'Declarative loading.' },
    { s: 'server', dir: 'out', how: 'Streaming SSR per boundary', why: 'Fast first paint.' },
    { s: 'a11y', dir: 'out', how: 'Respect prefers-reduced-motion in transitions', why: 'Animations for everyone, safely.' },
  ],
  viz: [
    { nodes: [['a', null, 'render A (big)', 0, 0.8, { tone: 'blue' }], ['k', null, 'keystroke!', 2.6, 0, { tone: 'red' }], ['b', null, 'pause A → handle key', 2.6, 1.6, { tone: 'purple' }]], edges: [['a', 'b', 'fail', 'interrupt'], ['k', 'b', 'event']] },
    { nodes: [['u', null, 'urgent: input', 0, 0.3, { tone: 'red' }], ['t', null, 'transition: results', 0, 1.5, { tone: 'blue' }]], notes: [[3.2, 0.3, 'never lags'], [3.2, 1.5, 'interruptible']] },
    { nodes: [['o', null, 'own setter →\nuseTransition', 0, 0.8, { tone: 'purple' }], ['v', null, 'only value →\nuseDeferredValue', 3.4, 0.8, { tone: 'purple' }]] },
    { nodes: [['p', null, 'page', 0, 0.8, { tone: 'green' }], ['s1', null, 'Suspense: chart', 3, 0, { tone: 'amber' }], ['s2', null, 'Suspense: table', 3, 1.6, { tone: 'amber' }]], edges: [['p', 's1', 'res'], ['p', 's2', 'res']] },
    { nodes: [['sh', null, 'shell HTML', 0, 0.8, { tone: 'green' }], ['c1', null, 'chunk: chart', 2.6, 0.8, { tone: 'blue' }], ['c2', null, 'chunk: table', 5.2, 0.8, { tone: 'blue' }]], edges: [['sh', 'c1', 'data'], ['c1', 'c2', 'data']], seq: true },
  ],
};
