// Rendering & reconciliation on a component tree: render → diff → commit, and why keys matter.
const N = [
  { id: 'app', label: '<App>' }, { id: 'page', label: '<TraysPage>', parent: 'app' }, { id: 'hdr', label: '<Header>', parent: 'page' },
  { id: 'list', label: '<TrayList>', parent: 'page', sub: 'trays state' }, { id: 't1', label: '<TrayRow #41>', parent: 'list' }, { id: 't2', label: '<TrayRow #42>', parent: 'list' }, { id: 't3', label: '<TrayRow #43>', parent: 'list' },
];
export default {
  engine: 'tree',
  cfg: { nodes: N },
  card: {
    emoji: '📐',
    hook: 'React is an architect who redraws the blueprint, compares it with the last one, and sends builders only to the walls that changed.',
    facts: [
      '<b>Render</b> (pure, may run many times) → <b>reconcile</b> (diff the new tree with the old) → <b>commit</b> (touch the DOM, run effects).',
      'A state change re-renders that component <b>and its children</b>; only real differences reach the DOM.',
      '<b>Keys</b> give list items identity. Use stable ids, never the array index when items can move.',
    ],
    trap: '"Re-render" ≠ "DOM update". Many re-renders are cheap; the DOM changes only where output differs.',
  },
  scenarios: [
    {
      name: 'One update',
      code: `function TrayList() {
  const [trays, setTrays] = useState(initial);
  const markSterile = (id) =>
    setTrays((ts) => ts.map((t) => (t.id === id ? { ...t, status: 'STERILE' } : t)));
  return trays.map((t) => <TrayRow key={t.id} tray={t} onMark={markSterile} />);
}`,
      steps: [
        { text: 'A click on tray #42 calls <code>setTrays</code>. React <b>schedules</b> an update for <code>TrayList</code>.', line: '3-4', on: ['list'], side: { title: 'DOM changes', items: [] } },
        { text: '<b>Render phase</b>: TrayList and its children re-run and produce a new tree. Nothing on screen changes yet.', render: ['list', 't1', 't2', 't3'], on: [] },
        { text: '<b>Reconcile</b>: compare with the previous tree. Rows #41 and #43 produce identical output, only #42\'s badge differs.', render: ['list', 't1', 't2', 't3'], badges: { t2: '+status changed', t1: '_same', t3: '_same' } },
        { text: '<b>Commit</b>: one DOM text node is updated. Header and the page never re-rendered at all.', render: [], on: ['t2'], side: { title: 'DOM changes', items: ['+span.badge: "STERILE"'] }, note: '+Many components rendered, one DOM node changed.' },
      ],
    },
    {
      name: 'Bad keys',
      code: `// ❌ index keys
trays.map((t, i) => <TrayRow key={i} tray={t} />)
// ✅ stable identity
trays.map((t) => <TrayRow key={t.id} tray={t} />)`,
      steps: [
        { text: 'The list uses the <b>array index</b> as the key. Row #42\'s checkbox is ticked (local state inside that row).', line: 2, nodes: [N[0], N[1], N[2], N[3], { ...N[4], label: 'key=0 · #41' }, { ...N[5], label: 'key=1 · #42 ☑' }, { ...N[6], label: 'key=2 · #43' }] },
        { text: 'A new tray #40 is inserted at the top. Every index shifts, so React thinks <b>every row changed</b>, and the tick stays with <code>key=1</code>, which is now tray #41!', nodes: [N[0], N[1], N[2], N[3], { id: 'n0', label: 'key=0 · #40', parent: 'list' }, { ...N[4], label: 'key=1 · #41 ☑' }, { ...N[5], label: 'key=2 · #42' }, { ...N[6], label: 'key=3 · #43' }], render: ['n0', 't1', 't2', 't3'], err: ['t1'], badges: { t1: '!wrong row ticked' } },
        { text: 'With <code>key={t.id}</code>, React matches rows by identity: it inserts one row and keeps #42\'s state with #42.', line: 4, nodes: [N[0], N[1], N[2], N[3], { id: 'n0', label: 'key=40 · new', parent: 'list' }, { ...N[4], label: 'key=41' }, { ...N[5], label: 'key=42 ☑' }, { ...N[6], label: 'key=43' }], render: ['n0'], err: [], badges: { n0: '+1 insert', t2: '+state kept' } },
      ],
    },
  ],
};
