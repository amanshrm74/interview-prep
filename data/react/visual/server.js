// Where the HTML is made: streaming SSR with Server Components, and hydration mismatches.
export default {
  card: {
    emoji: '🍽️',
    hook: 'Where is the meal cooked? CSR: the guest cooks. SSR: cooked fresh per order. SSG: pre-cooked. RSC: cooked in the kitchen, and only the interactive garnish is finished at the table.',
    facts: [
      '<b>Server Components</b> run only on the server (can query the DB, ship zero JS). <b>Client Components</b> (<code>"use client"</code>) hydrate and handle interaction.',
      '<b>Streaming SSR</b>: send the shell first, then slower sections as they resolve (Suspense boundaries).',
      '<b>Hydration</b> attaches React to server HTML; the first client render must match the server output.',
    ],
    trap: 'Hydration mismatches: <code>Date.now()</code>, <code>Math.random()</code>, locale formatting or <code>window</code> checks during render.',
  },
  scenarios: [
    {
      name: 'Streaming SSR + RSC',
      engine: 'lanes',
      cfg: { max: 1000, tick: 200, lanes: [{ id: 'srv', label: 'server (RSC)', tone: 'purple' }, { id: 'net', label: 'HTML stream', tone: 'blue' }, { id: 'js', label: 'client JS', tone: 'amber' }, { id: 'ui', label: 'user sees', tone: 'green' }] },
      code: `// app/orders/[id]/page.tsx: a Server Component
export default async function OrderPage({ params }) {
  const order = await db.order.find(params.id);     // runs on the server only
  return (<>
    <OrderSummary order={order} />                   {/* 0 KB JS */}
    <Suspense fallback={<Skeleton />}><Timeline id={order.id} /></Suspense>
    <CancelButton id={order.id} />                   {/* "use client": hydrates */}
  </>);
}`,
      steps: [
        { text: 'The browser requests the order page. Server Components <b>query the DB directly</b>, with no API round trip from the client.', line: '2-3', bars: [{ lane: 'srv', from: 0, to: 120, t: 'db query', tone: 'purple' }] },
        { text: 'HTML <b>streams</b>: the shell and summary first, and the slow timeline later through its Suspense boundary.', line: '5-6', '+bars': [{ lane: 'net', from: 120, to: 200, t: 'shell+summary', tone: 'blue' }, { lane: 'ui', from: 200, to: 1000, t: 'content visible', tone: 'green' }, { lane: 'srv', from: 200, to: 650, t: 'timeline data', tone: 'purple' }, { lane: 'net', from: 650, to: 700, t: 'timeline', tone: 'blue' }] },
        { text: 'Only the small client islands (the cancel button) ship JavaScript and <b>hydrate</b>. The summary sends no JS at all.', line: 7, '+bars': [{ lane: 'js', from: 220, to: 380, t: 'CancelButton 4 KB', tone: 'amber' }], total: '+fast LCP, tiny bundle' },
      ],
    },
    {
      name: 'Hydration mismatch',
      engine: 'types',
      code: `// ❌ different on server and client
<p>Updated {new Date().toLocaleTimeString()}</p>

// ✅ render a stable value; fill client-only bits after mount
const [now, setNow] = useState<string | null>(null);
useEffect(() => setNow(new Date().toLocaleTimeString()), []);
<p>Updated {now ?? '…'}</p>`,
      outLabel: 'console',
      steps: [
        { text: 'The server renders the time at 10:00:01. The browser hydrates a second later, in a different time zone.', line: 2, cards: [{ id: 's', name: 'server HTML', props: ['Updated 10:00:01 AM (UTC)'], tone: 'purple' }, { id: 'c', name: 'client first render', props: ['Updated 3:30:02 PM (IST)'], tone: 'amber', via: '≠' }], bad: { c: ['Updated 3:30:02 PM (IST)'] }, tsc: ['!Hydration failed: text content does not match'] },
        { text: 'Fix: render something <b>stable</b> on both sides, then fill client-only values in an effect after mount (or use <code>suppressHydrationWarning</code> for a timestamp).', line: '5-7', cards: [{ id: 's', name: 'server HTML', props: ['Updated …'], tone: 'purple' }, { id: 'c', name: 'client first render', props: ['Updated …'], tone: 'green', via: '=' }, { id: 'e', name: 'after mount (effect)', props: ['Updated 3:30:02 PM'], tone: 'green', via: 'then' }], bad: {}, tsc: ['+no mismatch'] },
      ],
    },
  ],
};
