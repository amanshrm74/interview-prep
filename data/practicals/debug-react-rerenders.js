export default {
  ticket: 'FE-512 · Performance',
  brief: `On the dashboard, typing in the <b>search box lags badly</b> (each keypress takes ~300 ms) since we added a theme toggle. The orders table has 500 rows; each row is <code>React.memo</code>'d.`,
  evidence: [
    { label: 'React Profiler (one keystroke)', kind: 'log', body: `Commit #14  duration 296 ms
  App                    0.4 ms
  AppProvider            0.3 ms   (context value changed)
  SearchBox              0.6 ms
  OrdersTable          288.0 ms
    OrderRow × 500        each rendered  — why: "context changed" (useApp)` },
    { label: 'AppProvider.tsx', kind: 'code', body: `export function AppProvider({ children }) {
  const [theme, setTheme] = useState('light');
  const [search, setSearch] = useState('');
  const value = { theme, setTheme, search, setSearch };   // new object every render
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}` },
    { label: 'OrderRow.tsx', kind: 'code', body: `export const OrderRow = React.memo(function OrderRow({ order }) {
  const { theme } = useApp();           // reads context
  return <tr className={theme}>…</tr>;
});` },
  ],
  question: {
    q: 'Why do all 500 rows re-render on every keystroke?',
    options: ['React.memo is broken for table rows', 'search lives in the same context as theme, and the value object is recreated on every render; every consumer (each OrderRow) re-renders when the context value changes, and memo can\'t stop context updates', 'The key prop is missing', 'The search input is uncontrolled'],
    answer: 1,
    explain: 'Each keystroke updates search → AppProvider renders → a new value object → every component that calls useApp re-renders, regardless of React.memo (memo only compares props). The rows only need theme, but they subscribe to everything.',
  },
  fix: `<ol><li>Split contexts by update frequency: <code>ThemeContext</code> (rare) and search state kept local to the page/table, or in the URL.</li><li><code>useMemo</code> the provider value so it changes only when its fields change.</li><li>Pass <code>theme</code> as a prop to rows from the table, or use CSS variables on a parent class so rows don't need context at all.</li><li>Use <code>useDeferredValue(search)</code> for filtering 500 rows; virtualise if lists grow.</li></ol>`,
  followups: [
    { q: 'Context vs a state library for frequently changing state?', a: 'Context re-renders all consumers on any change. Libraries (Zustand, Redux with selectors) let components subscribe to slices.' },
    { q: 'When should you reach for memo/useMemo/useCallback?', a: 'After profiling shows real wasted renders of expensive subtrees, and only when props can actually be kept stable.' },
  ],
};
