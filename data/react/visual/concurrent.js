// Concurrent rendering on a timeline: urgent updates interrupt low-priority renders.
export default {
  engine: 'lanes',
  card: {
    emoji: '👩‍🍳',
    hook: 'Old React was a cook who couldn\'t stop mid-recipe. Concurrent React pauses a low-priority dish to serve an urgent order, then resumes or throws the stale dish away.',
    facts: [
      '<code>startTransition</code> / <code>useTransition</code>: mark an update as non-urgent and interruptible; <code>isPending</code> shows progress.',
      '<code>useDeferredValue</code>: a lagging copy of a value for expensive children.',
      '<b>Suspense</b>: show a fallback while a part of the tree waits (lazy code, data in frameworks), and stream it in when ready.',
    ],
    trap: 'Transitions don\'t make slow code faster. They keep the UI responsive while it runs.',
  },
  scenarios: [
    {
      name: 'Transitions',
      cfg: { max: 500, tick: 100, lanes: [{ id: 'k', label: 'keystrokes', tone: 'grey' }, { id: 'u', label: 'urgent: input', tone: 'green' }, { id: 't', label: 'transition: list', tone: 'purple' }] },
      code: `const [query, setQuery] = useState('');
const [isPending, startTransition] = useTransition();
function onChange(e) {
  setQuery(e.target.value);                          // urgent
  startTransition(() => setFilter(e.target.value));  // can be interrupted
}`,
      steps: [
        { text: 'Key "b" is pressed. The input updates <b>urgently</b> (a few ms).', line: 4, bars: [{ lane: 'k', from: 0, to: 8, t: 'b', tone: 'grey' }, { lane: 'u', from: 0, to: 12, t: '', tone: 'green' }] },
        { text: 'Filtering 5,000 items starts as a <b>transition</b> in the background.', line: 5, '+bars': [{ lane: 't', from: 12, to: 160, t: 'render list "b"…', tone: 'purple', id: 'b1' }] },
        { text: 'Key "i" arrives mid-render. React <b>abandons</b> the stale "b" render, updates the input first, then starts "bi".', '+bars': [{ lane: 'k', from: 150, to: 158, t: 'i', tone: 'grey' }, { lane: 'u', from: 150, to: 162, t: '', tone: 'green' }, { lane: 't', from: 160, to: 170, t: '✕', tone: 'red' }, { lane: 't', from: 170, to: 420, t: 'render list "bi" → commit', tone: 'purple' }], marks: [{ at: 160, t: '!abandoned' }] },
        { text: 'The input never lagged. Users see <code>isPending</code> as a subtle spinner on the list.', total: '+input always < 16 ms' },
      ],
    },
    {
      name: 'Suspense',
      cfg: { max: 1200, tick: 200, lanes: [{ id: 'shell', label: 'page shell', tone: 'blue' }, { id: 'kpi', label: '<KPIs>', tone: 'green' }, { id: 'chart', label: '<SlowChart>', tone: 'purple' }] },
      code: `<Dashboard>
  <KPIs />
  <Suspense fallback={<ChartSkeleton />}>
    <SlowChart />            {/* waits for slow data */}
  </Suspense>
</Dashboard>`,
      steps: [
        { text: 'The shell and KPIs are ready fast and appear immediately.', line: '1-2', bars: [{ lane: 'shell', from: 0, to: 150, t: 'shell', tone: 'blue' }, { lane: 'kpi', from: 50, to: 200, t: 'KPIs', tone: 'green' }] },
        { text: 'The chart\'s data is slow, so its <b>Suspense boundary</b> shows a skeleton instead of blocking the whole page.', line: '3-5', '+bars': [{ lane: 'chart', from: 150, to: 1000, t: 'skeleton…', tone: 'grey', dash: true }] },
        { text: 'When the data arrives, the chart streams in and replaces the skeleton.', '+bars': [{ lane: 'chart', from: 1000, to: 1150, t: 'chart', tone: 'purple' }], total: '+useful page at 200 ms, not 1.1 s' },
      ],
    },
  ],
};
