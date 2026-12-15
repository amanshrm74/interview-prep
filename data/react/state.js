export default {
  title: 'State management',
  brain: `State is like <b>stuff in a house</b>. Your toothbrush stays in your room (local state). The TV remote sits in the living room because two people need it (state lifted to a common parent). The house address goes on a <b>board by the door</b> that every room can read (Context). Shared household accounts go to a <b>proper ledger</b> with clear rules for every change (a store like Redux or Zustand). And the fridge contents belong to the <b>shop's inventory</b>. That's <b>server state</b>, a cache of somebody else's data, not your state at all.`,
  resume: `At EPAM you built React/Redux dashboards. Expect "would you still use Redux today?", "Context vs Redux?" and "how do you avoid prop drilling without re-rendering everything?" A modern answer separates server state (TanStack Query) from client state (local/Zustand/Redux Toolkit).`,
  scene: {
    nodes: [
      { id: 'app', text: '<App>', tone: 'purple', w: 1.1, pos: [-5.8, 0], size: 1, mpos: [0, -7.6] },
      { id: 'ctx', text: 'ThemeContext / AuthContext\n(rarely changes)', tone: 'pink', w: 2.2, pos: [-2.6, -2.4], size: 0.95, mpos: [-1.2, -5] },
      { id: 'store', text: 'Store (Redux Toolkit / Zustand)\ncart · filters · UI', tone: 'amber', w: 2.4, pos: [-2.6, 2.4], size: 0.95, mpos: [1.2, -2.6] },
      { id: 'list', text: '<OrderList>', tone: 'blue', w: 1.4, pos: [1, -1.2], size: 0.95, mpos: [-1.8, 0.2] },
      { id: 'badge', text: '<CartBadge>', tone: 'blue', w: 1.4, pos: [1, 1.6], size: 0.95, mpos: [1.8, 0.2] },
      { id: 'input', text: '<SearchBox>\nlocal useState', tone: 'green', w: 1.6, pos: [4.4, -2.4], size: 0.95, mpos: [-1.8, 3] },
      { id: 'q', icon: 'r-internet', label: 'Server state (query cache)', pos: [4.6, 1.8], mpos: [1.8, 3.4], size: 1.1 },
    ],
    links: [['app', 'ctx'], ['app', 'store'], ['ctx', 'list'], ['store', 'badge'], ['store', 'list'], ['list', 'input'], ['list', 'q']],
    scenarios: [
      {
        name: 'Where state lives',
        steps: [
          { text: 'Typing in the search box is <b>local state</b> — only that component re-renders on each keystroke.', flows: [{ from: 'list', to: 'input', label: 'keystrokes' }], badges: { input: 'local' } },
          { text: 'Theme and logged-in user change rarely and are needed everywhere → <b>Context</b>, read by any descendant without prop drilling.', flows: [{ from: 'app', to: 'ctx' }, { from: 'ctx', to: 'list', kind: 'res', at: 0.8 }] },
          { text: 'The cart is updated from many places and shown in many places → a <b>store</b> with explicit actions. Components subscribe to <b>slices</b> with selectors.', flows: [{ from: 'list', to: 'store', kind: 'event', label: 'addItem', bend: 0.4 }, { from: 'store', to: 'badge', kind: 'res', label: '3 items', at: 0.9 }] },
          { text: 'Orders come from the API — that\'s <b>server state</b>: cached, refetched and invalidated by a query library, not copied into Redux.', flows: [{ from: 'list', to: 'q', kind: 'req' }, { from: 'q', to: 'list', kind: 'res', at: 0.9 }] },
        ],
      },
      {
        name: 'Context re-render trap',
        steps: [
          { text: 'Someone puts a fast-changing value (cart + live order status) into one big Context.', flows: [{ from: 'app', to: 'ctx', kind: 'fail', label: 'value = {...} every render' }] },
          { text: 'Every consumer re-renders whenever <b>any</b> part of the value changes — and a new object literal each render changes it every time.', flows: [{ from: 'ctx', to: 'list', kind: 'fail', count: 4, gap: 0.15 }], badges: { list: '!re-renders' } },
          { text: 'Fixes: split contexts by concern, memoise the value, or use a store with <b>selector subscriptions</b> so CartBadge re-renders only when the count changes.', flows: [{ from: 'store', to: 'badge', kind: 'res', label: 'selector: count' }] },
        ],
      },
    ],
  },
  limits: [
    ['Local', 'useState / useReducer inside the component that uses it'],
    ['Lifted', 'Closest common parent passes props down'],
    ['Context', 'Dependency injection for rarely changing values; all consumers re-render on change'],
    ['Redux Toolkit', 'createSlice, Immer, RTK Query, DevTools; good for large teams and complex flows'],
    ['Zustand / Jotai', 'Small stores with selector-based subscriptions, minimal boilerplate'],
    ['URL state', 'Filters, pagination, tabs in the query string — shareable and back-button friendly'],
  ],
  concepts: [
    { h: 'Classify state first', html: '<p>Server state (API data), client/UI state (modals, selections), form state, URL state, derived state (compute, don\'t store). Most "state management" pain is server state stored in the wrong place.</p>' },
    { h: 'Colocate', html: '<p>Keep state as close as possible to where it\'s used; lift only as high as needed. Fewer components re-render, code is easier to delete.</p>' },
    { h: 'Context', html: '<p>Great for theme, locale, auth, feature flags, dependency injection. Not a state manager: no selectors, so frequent updates re-render all consumers. Split contexts and memoise values.</p>' },
    { h: 'Stores', html: '<p>Redux Toolkit: predictable actions/reducers, time-travel DevTools, middleware, great for complex shared client state. Zustand: hooks-first store with selectors. Both avoid prop drilling and limit re-renders via subscriptions.</p>' },
    { h: 'Immutability', html: '<p>React and selectors detect change by reference. Never mutate; create new objects (Immer lets you write "mutating" code that produces immutable updates).</p>' },
  ],
  use: [
    'Local state by default',
    'Context for low-frequency global values',
    'A store for complex, frequently updated shared client state',
    'Query library for server data; URL for shareable view state',
  ],
  avoid: [
    'Putting API responses into Redux by hand',
    'One giant context for everything',
    'Storing derived values (keep a single source of truth)',
  ],
  failures: [
    { w: 'Whole app re-renders on each update', why: 'Fast-changing value in a broad Context.', fix: 'Split contexts or store with selectors.' },
    { w: 'Stale data after mutation', why: 'Server data copied into client state.', fix: 'Query cache + invalidation.' },
    { w: 'UI not updating', why: 'Mutated state in place (same reference).', fix: 'Immutable updates / Immer.' },
    { w: 'Out-of-sync duplicates', why: 'Same data stored twice.', fix: 'Single source of truth; derive the rest.' },
  ],
  qa: [
    { q: 'Context vs Redux?', a: '<p>Context passes a value down the tree; every consumer re-renders when it changes, and it has no built-in update logic. Redux (or Zustand) is a store with explicit update rules and selector subscriptions, so components re-render only when their slice changes. Use Context for rarely changing globals, a store for complex frequently updated shared state.</p>' },
    { q: 'Would you still use Redux today?', a: '<p>For server data, no — a query library (TanStack Query or RTK Query) handles caching, refetching and invalidation. For complex client state shared across many screens with large teams, Redux Toolkit is still a solid, well-tooled choice; for smaller needs, local state, Context or Zustand.</p>' },
    { q: 'How do you avoid prop drilling?', a: '<p>Composition first (pass components as children), then Context for stable cross-cutting values, then a store with selectors for frequently changing shared state.</p>' },
  ],
  pitch: `I classify state before choosing a tool. Server data lives in a query cache like TanStack Query, never copied into Redux. View state worth sharing goes in the URL. Derived values are computed, not stored. Remaining client state is colocated as low as possible, rarely changing globals like theme and auth go in split, memoised contexts, and complex shared client state goes in a store with selectors. That's Redux Toolkit for big teams, which is what I used on the EPAM dashboards, or Zustand for lighter apps.`,
  related: ['data', 'perf', 'patterns', 'rendering'],
  connects: [
    { s: 'data', dir: 'out', how: 'Server state → query cache', why: 'Not a client-state problem.' },
    { s: 'perf', dir: 'out', how: 'Selectors & colocation limit re-renders', why: 'State placement is performance.' },
    { s: 'rendering', dir: 'in', how: 'State change triggers render of owner subtree', why: 'Where it lives = what re-renders.' },
    { s: 'patterns', dir: 'out', how: 'Composition avoids drilling', why: 'Often no library needed.' },
    { s: 'forms', dir: 'out', how: 'Form state stays local / form library', why: 'Keystrokes shouldn\'t hit global stores.' },
  ],
  viz: [
    { nodes: [['s', null, 'server', 0, 0, { tone: 'blue' }], ['c', null, 'client / UI', 1.8, 0, { tone: 'amber' }], ['f', null, 'form', 3.6, 0, { tone: 'green' }], ['u', null, 'URL', 0.9, 1.5, { tone: 'purple' }], ['d', null, 'derived', 2.7, 1.5, { tone: 'grey' }]] },
    { nodes: [['p', null, 'parent', 0, 0.8, { tone: 'purple' }], ['a', null, 'only user', 3, 0.8, { tone: 'green' }]], edges: [['p', 'a', 'res', 'move state down']] },
    { nodes: [['ctx', null, 'Context value', 0, 0.8, { tone: 'pink' }], ['a', null, 'consumer', 3, 0, { tone: 'blue' }], ['b', null, 'consumer', 3, 1.6, { tone: 'blue' }]], edges: [['ctx', 'a', 'fail', 're-render'], ['ctx', 'b', 'fail', 're-render']] },
    { nodes: [['st', null, 'store', 0, 0.8, { tone: 'amber' }], ['a', null, 'useCart(s => s.count)', 3.4, 0.8, { tone: 'blue' }]], edges: [['st', 'a', 'res', 'only on change']] },
    { nodes: [['m', null, 'items.push(x) ✗', 0, 0.8, { tone: 'red' }], ['i', null, '[...items, x] ✓', 3.2, 0.8, { tone: 'green' }]] },
  ],
};
