export default {
  title: 'Concurrent features',
  brain: `Old React was a <b>cook who couldn't stop mid-recipe</b>. Once a big render started, a new urgent order (a keystroke) had to wait. Concurrent React can <b>pause</b> a low-priority dish, serve the urgent one, then resume or throw away the stale work. You label the work. A <b>transition</b> means "this can wait". <b>Suspense</b> means "show this placeholder while that part isn't ready". A <b>View Transition</b> means "animate between the old and new screen instead of jumping".`,
  resume: `Search-as-you-type over big lists, switching tabs on dashboards, and showing skeletons while sections load are concurrent features. Expect "what does startTransition do?", "useTransition vs useDeferredValue?" and "how does Suspense work?"`,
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
};
