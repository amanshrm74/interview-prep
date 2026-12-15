export default {
  title: 'Data fetching & server state',
  brain: `Server data in the browser is a <b>photocopy of a document</b> that lives elsewhere. It starts going <b>stale</b> the moment you make it. A query library is a <b>librarian</b> who keeps one shared copy per document (a cache keyed by query key). It hands it out instantly, quietly fetches a fresh copy when it's stale (stale-while-revalidate), and <b>throws the copy away</b> when someone edits the original (invalidation). Real-time updates are the original's author <b>calling the librarian directly</b> to say "it changed".`,
  resume: `Dashboards that poll or refresh (EPAM), live instrument status (Pivot Smartflow), and Socket.io notifications from your Node backend. Expect "how do you fetch data in React?", "how do you avoid race conditions?" and "how do you keep a list in sync after a mutation or a WebSocket event?"`,
  scene: {
    nodes: [
      { id: 'a', text: '<OrdersTable>', tone: 'blue', w: 1.5, pos: [-5.6, -1.6], size: 0.95, mpos: [-1.9, -7.4] },
      { id: 'b', text: '<OrdersCount>', tone: 'blue', w: 1.5, pos: [-5.6, 1.6], size: 0.95, mpos: [1.9, -7.4] },
      { id: 'cache', text: 'Query cache\n["orders", {status}]', tone: 'purple', w: 1.9, pos: [-1.8, 0], size: 1.1, mpos: [0, -4.4] },
      { id: 'api', icon: 'apigw', label: 'GET /orders', pos: [2, -1.8], mpos: [-1.9, -1] },
      { id: 'ws', icon: 'r-internet', label: 'WebSocket: order.updated', pos: [2, 1.8], mpos: [1.9, -1], size: 1.1 },
      { id: 'db', icon: 'r-postgres', label: 'Orders DB', pos: [5.6, 0], mpos: [0, 2.4] },
    ],
    links: [['a', 'cache'], ['b', 'cache'], ['cache', 'api'], ['api', 'db'], ['db', 'ws'], ['ws', 'cache']],
    scenarios: [
      {
        name: 'Cache & dedupe',
        steps: [
          { text: 'Two components ask for <code>useQuery({ queryKey: ["orders", {status: "open"}] })</code> at the same time.', flows: [{ from: 'a', to: 'cache' }, { from: 'b', to: 'cache' }] },
          { text: 'The library makes <b>one</b> request (deduplication) and shares the result. Loading and error states come for free.', flows: [{ from: 'cache', to: 'api' }, { from: 'api', to: 'db', kind: 'data', at: 0.8 }, { from: 'api', to: 'cache', kind: 'res', at: 1.6 }] },
          { text: 'User navigates away and back: cached data shows <b>instantly</b>; because it\'s stale, a background refetch updates it silently (stale-while-revalidate).', flows: [{ from: 'cache', to: 'a', kind: 'res', label: 'instant' }, { from: 'cache', to: 'api', at: 0.6 }, { from: 'api', to: 'cache', kind: 'res', at: 1.4 }] },
        ],
      },
      {
        name: 'Mutate & invalidate',
        steps: [
          { text: 'User cancels an order: <code>useMutation</code> calls the API. With an <b>optimistic update</b> the row shows "Cancelled" immediately.', flows: [{ from: 'a', to: 'cache', kind: 'res', label: 'optimistic' }, { from: 'cache', to: 'api', label: 'PATCH /orders/42', at: 0.6 }] },
          { text: 'On success, <code>invalidateQueries(["orders"])</code> refetches every orders query — table and count stay consistent. On error, the optimistic change is <b>rolled back</b>.', flows: [{ from: 'api', to: 'cache', kind: 'res' }, { from: 'cache', to: 'a', kind: 'res', at: 0.8 }, { from: 'cache', to: 'b', kind: 'res', at: 0.8 }] },
        ],
      },
      {
        name: 'Real-time push',
        steps: [
          { text: 'Another user (or the kitchen) updates order 57. The backend emits <code>order.updated</code> over the WebSocket.', flows: [{ from: 'db', to: 'ws', kind: 'event' }] },
          { text: 'A small handler either <b>patches</b> the cached item with <code>setQueryData</code> or <b>invalidates</b> the query — no manual state copying.', flows: [{ from: 'ws', to: 'cache', kind: 'event', label: 'setQueryData' }] },
          { text: 'Every component reading that query re-renders with fresh data. If the socket drops, refetch-on-reconnect and polling fallbacks fill the gap.', flows: [{ from: 'cache', to: 'a', kind: 'res' }, { from: 'cache', to: 'b', kind: 'res' }] },
        ],
      },
    ],
  },
  limits: [
    ['Libraries', 'TanStack Query, RTK Query, SWR; framework loaders (Next.js, React Router)'],
    ['staleTime vs gcTime', 'staleTime: how long data counts as fresh; gcTime: how long unused cache is kept'],
    ['React 19 use()', 'Read a promise during render with Suspense (promise must be cached, not created in render)'],
    ['Races', 'Abort or ignore outdated responses — query libraries handle this by key'],
    ['Waterfalls', 'Nested components fetching sequentially; hoist/prefetch or fetch in parallel'],
  ],
  concepts: [
    { h: 'Server state is different', html: '<p>It\'s remote, shared, async, can change without you, and goes stale. It needs caching, deduping, background refresh, retries, pagination and invalidation — not a useState.</p>' },
    { h: 'Query keys', html: '<p>Arrays that identify data (<code>["orders", {status, page}]</code>). Same key = same cache entry; invalidating a prefix refreshes all matching queries.</p>' },
    { h: 'Mutations', html: '<p>Writes go through mutations; afterwards invalidate or update affected queries. Optimistic updates with rollback make UIs feel instant.</p>' },
    { h: 'Fetch in effects (and why not)', html: '<p>Manual fetch-in-useEffect needs loading/error state, cancellation, race handling, caching, retries — easy to get wrong. Use a library or framework data layer.</p>' },
    { h: 'Real-time', html: '<p>WebSocket/SSE events patch or invalidate the cache. Polling (refetchInterval) as a simpler alternative or fallback.</p>' },
    { h: 'Avoid waterfalls', html: '<p>Fetch in parallel, prefetch on hover/route, use framework loaders or Server Components so data starts loading before the component tree renders.</p>' },
  ],
  use: [
    'TanStack Query / RTK Query for all API data',
    'Optimistic updates for quick, likely-to-succeed actions',
    'WebSocket events → cache updates for live dashboards',
  ],
  avoid: [
    'Copying API data into global stores',
    'Unbounded polling of large lists',
    'Request waterfalls from nested fetches',
  ],
  failures: [
    { w: 'Old results overwrite new ones', why: 'Race between requests in a fetch effect.', fix: 'Abort in cleanup or query library.' },
    { w: 'List not updated after save', why: 'Missing invalidation.', fix: 'invalidateQueries on mutation success.' },
    { w: 'Slow page from sequential loads', why: 'Request waterfall.', fix: 'Parallel queries, prefetching, loaders.' },
    { w: 'Duplicate requests', why: 'Each component fetches on its own.', fix: 'Shared cache with dedupe.' },
  ],
  qa: [
    { q: 'How do you fetch data in a React app?', a: '<p>Through a data layer: TanStack Query (or RTK Query / framework loaders / Server Components). It caches by key, dedupes, handles loading/error, retries, refetches stale data and supports mutations with invalidation. Raw fetch-in-useEffect is error-prone (races, no cache).</p>' },
    { q: 'What is stale-while-revalidate?', a: '<p>Show cached (possibly stale) data immediately, then fetch fresh data in the background and update when it arrives — fast UI with eventual freshness.</p>' },
    { q: 'How do you integrate WebSocket updates with fetched data?', a: '<p>Keep the query cache as the single source of truth. On a socket event, either patch the specific entry with setQueryData or invalidate the affected queries. Handle reconnects by refetching, and fall back to polling if the socket is down.</p>' },
  ],
  pitch: `I treat server data as a cache of someone else's data, not as React state. TanStack Query, or RTK Query in Redux apps, caches by query key, dedupes requests, shows stale data instantly and revalidates in the background. Writes are mutations that invalidate or update the affected queries, with optimistic updates and rollback where it makes sense. For live dashboards, WebSocket events from the Node backend patch the cache, and refetch-on-reconnect covers socket drops. That removes a whole class of race and staleness bugs.`,
  related: ['state', 'concurrent', 'server', 'hooks'],
  connects: [
    { s: 'state', dir: 'in', how: 'Server state separated from client state', why: 'Right tool for each.' },
    { s: 'concurrent', dir: 'out', how: 'Suspense for loading states', why: 'Declarative loading UI.' },
    { s: 'server', dir: 'out', how: 'Prefetch on the server, hydrate the cache', why: 'No loading spinners on first load.' },
    { s: 'aws/apigateway', dir: 'out', how: 'REST + WebSocket APIs', why: 'Fetch and push.' },
    { s: 'data/caching', dir: 'both', how: 'Same cache invalidation ideas', why: 'Frontend cache is another layer.' },
    { s: 'reliability/consistency', dir: 'in', how: 'UI is an eventually consistent replica', why: 'Design for staleness.' },
  ],
  viz: [
    { nodes: [['s', 'r-internet', 'server (truth)', 0, 0.8], ['c', null, 'browser copy\n(goes stale)', 3, 0.8, { tone: 'purple' }]], edges: [['s', 'c', 'data', 'snapshot']] },
    { nodes: [['k', null, '["orders", {status: "open"}]', 0, 0.8, { tone: 'purple' }], ['e', null, 'one cache entry', 3.6, 0.8, { tone: 'green' }]], edges: [['k', 'e', 'res']] },
    { nodes: [['m', null, 'mutation', 0, 0.8, { tone: 'amber' }], ['o', null, 'optimistic UI', 2.4, 0, { tone: 'green' }], ['i', null, 'invalidate → refetch', 2.4, 1.6, { tone: 'blue' }]], edges: [['m', 'o', 'res'], ['m', 'i', 'res']] },
    { nodes: [['f', null, 'fetch in effect', 0, 0.8, { tone: 'red' }]], notes: [[2.6, 0.3, 'races · no cache', 'red'], [2.6, 1.3, 'no retry · no dedupe', 'red']] },
    { nodes: [['w', 'r-internet', 'socket event', 0, 0.8], ['c', null, 'setQueryData', 2.8, 0.8, { tone: 'purple' }], ['u', null, 'components update', 5.4, 0.8, { tone: 'blue' }]], edges: [['w', 'c', 'event'], ['c', 'u', 'res']] },
    { nodes: [['a', null, 'user', 0, 0, { tone: 'blue' }], ['b', null, 'orders', 1.8, 0, { tone: 'blue' }], ['c', null, 'items', 3.6, 0, { tone: 'blue' }], ['p', null, 'all in parallel', 1.8, 1.6, { tone: 'green' }]], edges: [['a', 'b', 'fail', 'waits'], ['b', 'c', 'fail', 'waits']] },
  ],
};
