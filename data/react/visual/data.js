// Server state: one shared cache per query key, dedupe, stale-while-revalidate, invalidation after mutations.
const A = [{ id: 'a', label: '<OrdersTable>', tone: 'blue' }, { id: 'b', label: '<OrdersCount>', tone: 'blue' }, { id: 'q', label: 'Query cache', tone: 'purple' }, { id: 'api', label: 'API', tone: 'amber' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '📚',
    hook: 'Server data in the browser is a photocopy that starts going stale the moment it\'s made. A query library is the librarian who keeps one shared copy per document.',
    facts: [
      'Cache keyed by <b>query key</b> (<code>[\'orders\', filters]</code>): dedupes requests, shares results, refetches in the background.',
      '<b>staleTime</b> = how long data counts as fresh; <b>gcTime</b> = how long unused data stays cached.',
      'After a mutation: <b>invalidate</b> related keys (or update the cache optimistically and roll back on error).',
    ],
    trap: 'Copying query data into useState or Redux: now there are two sources of truth, and one goes stale.',
  },
  scenarios: [
    {
      name: 'Cache & dedupe',
      code: `const { data } = useQuery({ queryKey: ['orders', { status: 'OPEN' }], queryFn: fetchOrders, staleTime: 30_000 });`,
      steps: [
        { text: 'Two components ask for the same <code>[\'orders\']</code> query at the same time.', msgs: [['a', 'q', "useQuery(['orders'])"], ['b', 'q', "useQuery(['orders'])"]] },
        { text: 'The cache <b>dedupes</b>: one network request, and both components get the same data.', '+msgs': [['q', 'api', 'GET /orders (once)'], ['api', 'q', '200 · 120 rows', 'res'], ['q', 'a', 'data', 'res'], ['q', 'b', 'data', 'res']] },
        { text: 'The user leaves and comes back: cached data shows <b>instantly</b>, while a background refetch revalidates it (stale-while-revalidate).', '+msgs': [['—', 'user returns to the page'], ['q', 'a', 'cached rows (instant)', 'res'], ['q', 'api', 'refetch in background'], ['api', 'q', 'fresh rows', 'res']] },
      ],
    },
    {
      name: 'Mutate & invalidate',
      code: `const m = useMutation({
  mutationFn: cancelOrder,
  onMutate: async (id) => { /* optimistic: mark row CANCELLED, keep a snapshot */ },
  onError: (_e, _id, ctx) => qc.setQueryData(['orders'], ctx.snapshot),   // roll back
  onSettled: () => qc.invalidateQueries({ queryKey: ['orders'] }),         // refetch truth
});`,
      steps: [
        { text: 'Cancelling an order updates the row <b>optimistically</b>: the UI changes before the server answers.', line: 3, msgs: [['a', 'q', 'cancel #42 (optimistic)', 'data'], ['q', 'a', 'row → CANCELLED', 'res']] },
        { text: 'The mutation succeeds, then the <code>orders</code> queries are <b>invalidated</b>, so the table and the count refetch and stay consistent.', line: 5, '+msgs': [['a', 'api', 'PATCH /orders/42'], ['api', 'a', '200', 'res'], ['q', 'api', 'refetch [orders]'], ['api', 'q', 'fresh', 'res'], ['q', 'b', 'count updated', 'res']] },
        { text: 'If the server had refused, <code>onError</code> restores the snapshot, and the row flips back with an error toast.', line: 4, note: '^Optimistic UI = instant feel + a rollback plan.' },
      ],
    },
  ],
};
