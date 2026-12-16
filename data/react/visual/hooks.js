// Hooks: numbered drawers per component, and effects that subscribe and clean up.
export default {
  engine: 'types',
  card: {
    emoji: '🗄️',
    hook: 'Each render is a photograph with frozen props and state. Hooks are numbered drawers React keeps beside your component, matched by call order.',
    facts: [
      '<b>Rules of hooks</b>: call them at the top level, same order every render (no ifs or loops), because React matches drawers by position.',
      '<code>useEffect</code> runs <b>after paint</b> to sync with the outside world; return a <b>cleanup</b>. Deps list everything you read.',
      '<code>useRef</code> = a mutable box that survives renders without causing one. Derived values: compute during render, don\'t store in state.',
    ],
    trap: 'Stale closures: an effect or interval that reads state from the render it was created in. Use functional updates or correct deps.',
  },
  scenarios: [
    {
      name: 'Effect lifecycle',
      code: `function TrayStatus({ trayId }) {
  const [status, setStatus] = useState('UNKNOWN');      // drawer 1
  const lastMsg = useRef(null);                          // drawer 2
  useEffect(() => {                                      // drawer 3
    const ch = ws.subscribe(\`tray:\${trayId}\`, (m) => { lastMsg.current = m; setStatus(m.status); });
    return () => ch.unsubscribe();                       // cleanup
  }, [trayId]);
  return <Badge>{status}</Badge>;
}`,
      outLabel: 'effects',
      steps: [
        { text: 'The component calls three hooks, in order. React stores them as <b>drawers 1, 2, 3</b> for this component.', line: '2-4', cards: [{ id: 'h1', name: 'drawer 1 · useState', props: ["status = 'UNKNOWN'"], tone: 'blue' }, { id: 'h2', name: 'drawer 2 · useRef', props: ['lastMsg.current = null'], tone: 'purple' }, { id: 'h3', name: 'drawer 3 · useEffect', props: ['deps: [42]'], tone: 'amber' }] },
        { text: '<b>After paint</b>, the effect runs and subscribes to tray 42\'s WebSocket channel. A message arrives and sets state.', line: 5, cards: [{ id: 'h1', name: 'drawer 1 · useState', props: ["status = 'STERILE'"], tone: 'blue' }, { id: 'h2', name: 'drawer 2 · useRef', props: ['lastMsg.current = {…}'], tone: 'purple' }, { id: 'h3', name: 'drawer 3 · useEffect', props: ['deps: [42]'], tone: 'amber' }], hl: { h1: ['status'] }, tsc: ['+subscribe tray:42'] },
        { text: 'The user opens tray 43: deps changed. React runs the <b>cleanup</b> first (unsubscribe 42), then the effect again (subscribe 43).', line: '6-7', cards: [{ id: 'h1', name: 'drawer 1 · useState', props: ["status = 'STERILE'"], tone: 'blue' }, { id: 'h2', name: 'drawer 2 · useRef', props: ['lastMsg.current = {…}'], tone: 'purple' }, { id: 'h3', name: 'drawer 3 · useEffect', props: ['deps: [43]'], tone: 'amber', tag: '~re-run' }], tsc: ['+subscribe tray:42', '~unsubscribe tray:42', '+subscribe tray:43'], note: '^No cleanup = leaked subscriptions and updates from the wrong tray.' },
      ],
    },
    {
      name: 'Stale closure',
      code: `// ❌ reads 'count' from the first render forever
useEffect(() => {
  const id = setInterval(() => setCount(count + 1), 1000);
  return () => clearInterval(id);
}, []);

// ✅ functional update: always gets the latest value
setCount((c) => c + 1);`,
      outLabel: 'screen',
      steps: [
        { text: 'The interval was created in the <b>first render\'s photograph</b>, where <code>count = 0</code>.', line: '2-5', cards: [{ id: 'r1', name: 'render #1 snapshot', props: ['count = 0', 'interval → setCount(0 + 1)'], tone: 'blue' }] },
        { text: 'Every tick sets 0 + 1. The counter sticks at <b>1</b>, because the closure never sees new renders.', '+cards': [{ id: 'r2', name: 'render #2 snapshot', props: ['count = 1'], tone: 'grey', via: 'tick' }, { id: 'r3', name: 'render #3 snapshot', props: ['count = 1'], tone: 'red', via: 'tick', tag: '!stuck' }], tsc: ['!1, 1, 1, 1…'] },
        { text: 'Fix: a <b>functional update</b> <code>setCount(c =&gt; c + 1)</code> always receives the latest value (or list <code>count</code> in deps).', line: 8, cards: [{ id: 'f', name: 'setCount(c => c + 1)', props: ['React passes the current value'], tone: 'green' }], tsc: ['+1, 2, 3, 4…'] },
      ],
    },
  ],
};
