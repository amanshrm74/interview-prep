// Performance: find what re-renders, then stop the expensive parts from re-rendering.
const N = [
  { id: 'dash', label: '<Dashboard>', sub: 'filter state ✗' }, { id: 'input', label: '<FilterInput>', parent: 'dash' },
  { id: 'chart', label: '<RevenueChart>', parent: 'dash', sub: '40 ms render' }, { id: 'table', label: '<OrdersTable>', parent: 'dash', sub: '10,000 rows' },
];
export default {
  engine: 'tree',
  cfg: { nodes: N },
  card: {
    emoji: '🏎️',
    hook: 'A parent re-render re-asks every child "what do you look like now?". Memoisation is a note on the fridge: "same inputs, same answer, skip me".',
    facts: [
      'Measure first: React DevTools Profiler, "why did this render", Web Vitals (<b>INP</b>, LCP, CLS).',
      'Fixes in order: move state down, pass children, <b>React Compiler</b> / memo for expensive subtrees, <b>virtualise</b> long lists, defer non-urgent updates.',
      '<code>useMemo</code>/<code>useCallback</code> only help when a memoized child or effect depends on referential equality.',
    ],
    trap: 'Wrapping everything in memo: it adds comparison cost and hides the real problem (state in the wrong place).',
  },
  scenarios: [
    {
      name: 'Slow re-render',
      steps: [
        { text: 'The filter text lives in <code>Dashboard</code>. Every keystroke sets its state…', on: ['input'] },
        { text: '…so the 40 ms chart and the 10,000-row table <b>re-render on every keystroke</b>. Typing lags (bad INP).', render: ['dash', 'input', 'chart', 'table'], badges: { dash: '!INP 380 ms' } },
      ],
    },
    {
      name: 'Fixed',
      code: `function FilterInput({ onChange }) {            // state moved down
  const [text, setText] = useState('');
  const deferred = useDeferredValue(text);        // urgent: input, deferred: list
  useEffect(() => onChange(deferred), [deferred]);
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}
// React Compiler auto-memoizes <RevenueChart>; <OrdersTable> uses react-window (~30 rows in the DOM)`,
      steps: [
        { text: '<b>Move the state down</b> into the input. A keystroke now re-renders only <code>FilterInput</code>.', line: '1-2,5', nodes: [{ ...N[0], sub: 'no filter state' }, { ...N[1], sub: 'useState(text)' }, N[2], N[3]], render: ['input'] },
        { text: 'The <b>React Compiler</b> (or memo) skips the chart because its props didn\'t change.', line: 8, nodes: [{ ...N[0], sub: 'no filter state' }, { ...N[1], sub: 'useState(text)' }, { ...N[2], sub: 'memoized' }, N[3]], render: ['input'], skip: ['chart'] },
        { text: 'The table is <b>virtualised</b> (about 30 rows in the DOM) and gets a <b>deferred</b> value, so typing stays urgent and smooth.', line: 3, nodes: [{ ...N[0], sub: 'no filter state' }, { ...N[1], sub: 'useState(text)' }, { ...N[2], sub: 'memoized' }, { ...N[3], sub: 'virtualised · 30 rows' }], render: ['input', 'table'], skip: ['chart'], badges: { dash: '+INP 40 ms' }, note: '+Move state down first, memoize second.' },
      ],
    },
  ],
};
