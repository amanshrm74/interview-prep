export default {
  ticket: 'Lab · local, ~2–3 h',
  brief: `Build an <b>admin orders table</b> in React + TypeScript against a paginated API: server-side pagination, filtering and sorting synced to the URL, optimistic status updates with rollback, and no wasted re-renders, all accessible by keyboard.`,
  choices: [{ h: 'Data layer', options: ['TanStack Query', 'SWR', 'RTK Query'] }, { h: 'API', options: ['json-server / MSW mock', 'Your own Node API from another lab'] }],
  milestones: [
    { h: 'Fetch with a query library', goal: 'Loading, error and empty states; query key includes page, filters and sort; previous data kept while the next page loads.', hints: ['placeholderData: keepPreviousData (TanStack v5).'], check: 'Paging never flashes an empty table.' },
    { h: 'State in the URL', goal: 'page, status filter, sort and search live in the query string (shareable, back button works).', hints: ['useSearchParams; debounce the search input (300 ms).'], check: 'Copy the URL into a new tab → same view.' },
    { h: 'Optimistic update', goal: 'Change an order\'s status instantly; on server error roll back and show a toast.', hints: ['onMutate: snapshot + setQueryData; onError: restore; onSettled: invalidate.'], check: 'With the mock API forced to fail, the row reverts.' },
    { h: 'Performance', goal: 'Typing in search doesn\'t re-render every row; 1,000 rows on a page stay smooth.', hints: ['React.memo rows with stable props; virtualise (TanStack Virtual) when large.', 'Profile with React DevTools.'], check: 'The profiler shows only the changed row re-rendering on a status change.' },
    { h: 'Accessibility', goal: 'Real &lt;table&gt; semantics, sortable headers as buttons with aria-sort, focus management after actions, visible focus.', hints: [], check: 'Usable with keyboard only; axe shows 0 serious issues.' },
    { h: 'Tests', goal: 'React Testing Library + MSW: filtering, the optimistic rollback, and the empty state.', hints: ['Test behaviour (what the user sees), not implementation.'], check: 'Tests pass with no act() warnings.' },
  ],
  files: [],
  pitfalls: ['Copying server data into useState (two sources of truth).', 'Query keys missing a filter → stale data shown.', 'Debouncing the fetch but not the URL update (or the reverse).', 'Index as the key in lists that reorder.'],
  followups: [
    { q: 'Server state vs client state?', a: 'Server state (cached, async, shared) belongs in a query cache; UI state (open modal, input text) in local state or URL; global client state rarely needs a store.' },
    { q: 'When does memoisation not help?', a: 'When props are new objects or functions on every render, or when rendering is cheap. Measure first.' },
    { q: 'How do you handle 100k rows?', a: 'Server-side pagination/filtering plus virtualisation; never ship 100k rows to the browser for display.' },
  ],
};
