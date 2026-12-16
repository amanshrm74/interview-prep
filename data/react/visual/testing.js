// Testing React like a user: real page, mocked network, queries by role.
export default {
  card: {
    emoji: '🧪',
    hook: 'Test the way a user checks your app, not the way a mechanic inspects the engine: find the button by its name, click, expect the text.',
    facts: [
      '<b>React Testing Library</b>: query by role/label/text (<code>getByRole(\'button\', { name: /cancel/i })</code>), use <code>user-event</code>, assert on what users see.',
      '<b>MSW</b> mocks the network at the request level, so the real fetching code runs.',
      'Balance: many fast unit/integration tests (Vitest), a few <b>Playwright</b> E2E tests for critical journeys.',
    ],
    trap: 'Testing implementation details (state values, component names, snapshots of huge trees): tests break on every refactor.',
  },
  scenarios: [
    {
      name: 'Integration test',
      engine: 'seq',
      cfg: { actors: [{ id: 't', label: 'Test (RTL)', tone: 'purple' }, { id: 'p', label: '<OrdersPage>', tone: 'blue' }, { id: 'm', label: 'MSW', tone: 'amber' }] },
      code: `test('cancels an order', async () => {
  server.use(http.patch('/api/orders/:id', () => HttpResponse.json({ status: 'CANCELLED' })));
  render(<OrdersPage />, { wrapper: Providers });
  await user.click(await screen.findByRole('button', { name: /cancel order 42/i }));
  expect(await screen.findByText(/cancelled/i)).toBeInTheDocument();
});`,
      steps: [
        { text: 'Render the <b>real page</b>. It fetches orders, and MSW answers the request.', line: 3, msgs: [['t', 'p', 'render(<OrdersPage/>)'], ['p', 'm', 'GET /api/orders'], ['m', 'p', 'fixture rows', 'res']] },
        { text: 'Find the button the way a user would, <b>by role and name</b>, and click it.', line: 4, '+msgs': [['t', 'p', "click button 'Cancel order 42'"], ['p', 'm', 'PATCH /api/orders/42'], ['m', 'p', '{ status: CANCELLED }', 'res']] },
        { text: 'Wait for the visible result. Nothing internal is inspected, so refactors don\'t break the test.', line: 5, '+msgs': [['t', 'p', "findByText('Cancelled')"], ['p', 't', 'found ✓', 'res']] },
      ],
    },
    {
      name: 'Test pyramid',
      engine: 'table',
      cfg: { tables: [{ id: 'p', name: 'what to test where', cols: ['layer', 'tool', 'how many', 'speed'], tone: 'purple' }] },
      steps: [
        { text: 'Many cheap tests at the bottom: pure functions and hooks.', rows: { p: [{ c: ['unit', 'Vitest', 'many', '~ms'], id: 'u', tone: 'green' }] } },
        { text: 'Most confidence comes from <b>integration</b> tests: a page or feature with RTL + MSW.', '+rows': { p: [{ c: ['integration', 'RTL + MSW', 'most value', '~100 ms'], id: 'i', tone: 'blue', hl: true }] } },
        { text: 'A few <b>E2E</b> tests for critical journeys (login, checkout) in a real browser, plus visual / a11y checks.', '+rows': { p: [{ c: ['E2E', 'Playwright', 'few', 'seconds'], id: 'e', tone: 'amber' }] }, note: '^Write tests users would recognise; mock the network, not your components.' },
      ],
    },
  ],
};
