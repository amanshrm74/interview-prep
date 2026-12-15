export default {
  title: 'Testing React',
  brain: `Test the way a <b>user</b> would check your app, not the way a mechanic inspects the engine. A user doesn't know about state variables or which component renders what. They find a <b>button by its name</b>, type into a <b>field by its label</b>, and expect to <b>see a result</b>. React Testing Library makes you test exactly that. <b>MSW</b> plays a fake back office at the network level, so components behave as they would in real life. A few <b>Playwright</b> journeys check that the whole building works end to end.`,
  resume: `Jest and Supertest are on your resume for the backend. For React, the same mindset applies with RTL and Vitest or Jest. Expect "what do you test in a component?", "how do you mock API calls?", "unit vs integration vs E2E?" and "how do you avoid flaky tests?"`,
  scene: {
    nodes: [
      { id: 't', text: 'test: "cancels an order"', tone: 'purple', w: 2, pos: [-5.4, 0], size: 1.05, mpos: [0, -7.6] },
      { id: 'rtl', text: 'RTL: render(<OrdersPage/>)\nscreen.getByRole(...)', tone: 'blue', w: 2.3, pos: [-1.6, 0], size: 1.05, mpos: [0, -4.8] },
      { id: 'ue', text: 'userEvent.click\n"Cancel order"', tone: 'amber', w: 1.7, pos: [-1.6, -2.6], size: 0.95, mpos: [-1.9, -2.2] },
      { id: 'msw', text: 'MSW handlers\nfake API', tone: 'green', w: 1.5, pos: [2.2, 1.8], size: 0.95, mpos: [1.9, -2.2] },
      { id: 'ass', text: 'expect(findByText\n("Cancelled"))', tone: 'green', w: 1.8, pos: [2.2, -1.8], size: 0.95, mpos: [0, 0.6] },
      { id: 'e2e', text: 'Playwright E2E\nreal browser + staging', tone: 'grey', w: 2, pos: [5.6, 0], size: 0.95, mpos: [0, 3.6] },
    ],
    links: [['t', 'rtl'], ['rtl', 'ue'], ['rtl', 'msw'], ['rtl', 'ass'], ['ass', 'e2e', { dashed: true }]],
    scenarios: [
      {
        name: 'Integration test',
        steps: [
          { text: 'Render the real page with real hooks and query client — only the <b>network</b> is faked by MSW.', flows: [{ from: 't', to: 'rtl' }, { from: 'rtl', to: 'msw', kind: 'req', label: 'GET /orders', at: 0.8 }, { from: 'msw', to: 'rtl', kind: 'res', at: 1.5 }] },
          { text: 'Find elements like a user: <code>getByRole("button", { name: /cancel order/i })</code> — this also checks accessibility.', flows: [{ from: 'rtl', to: 'ue', kind: 'event' }] },
          { text: '<code>await user.click(...)</code> → the component sends PATCH; MSW responds.', flows: [{ from: 'ue', to: 'rtl', kind: 'event', bend: 0.4 }, { from: 'rtl', to: 'msw', kind: 'req', label: 'PATCH', at: 0.7 }, { from: 'msw', to: 'rtl', kind: 'res', at: 1.4 }] },
          { text: 'Assert on what the user sees: <code>await screen.findByText("Cancelled")</code>. No checks on internal state — refactors don\'t break the test.', flows: [{ from: 'rtl', to: 'ass', kind: 'res' }] },
        ],
      },
      {
        name: 'Test pyramid',
        steps: [
          { text: '<b>Many</b> fast unit tests for pure logic and custom hooks (<code>renderHook</code>).', focus: ['rtl'] },
          { text: '<b>Most confidence</b> from integration tests of components/screens with RTL + MSW.', flows: [{ from: 'rtl', to: 'ass', kind: 'res' }] },
          { text: '<b>A few</b> Playwright E2E tests on critical journeys (login, checkout), in CI against a preview/staging deploy.', flows: [{ from: 'ass', to: 'e2e', kind: 'req' }] },
        ],
      },
    ],
  },
  limits: [
    ['Runners', 'Vitest (Vite-native, fast) or Jest; jsdom/happy-dom environment'],
    ['React Testing Library', 'Query priority: getByRole → getByLabelText → getByText → getByTestId (last resort)'],
    ['Async', 'findBy* / waitFor for async UI; userEvent (not fireEvent) for realistic interactions'],
    ['Network mocking', 'MSW intercepts fetch/XHR in tests, Storybook and the browser'],
    ['E2E', 'Playwright (multi-browser, auto-waiting, traces); Cypress'],
  ],
  concepts: [
    { h: 'Test behaviour, not implementation', html: '<p>Assert on rendered output and user-visible effects; avoid testing state, hook calls or component internals. Tests should survive refactors.</p>' },
    { h: 'Testing trophy', html: '<p>Static checks (TypeScript, ESLint) at the base, lots of integration tests, some unit tests, few E2E. Integration tests give the best confidence per cost.</p>' },
    { h: 'Mocking strategy', html: '<p>Mock at the network boundary (MSW) rather than mocking modules or hooks — the code under test stays real.</p>' },
    { h: 'Async & flakiness', html: '<p>Use findBy/waitFor, avoid arbitrary sleeps, reset handlers and query cache between tests, control time with fake timers when needed.</p>' },
    { h: 'Other layers', html: '<p>Visual regression (Storybook + Chromatic/Playwright screenshots), accessibility checks (axe), contract tests against the API schema.</p>' },
  ],
  use: [
    'RTL + MSW integration tests for screens',
    'renderHook for custom hooks',
    'Playwright for critical user journeys in CI',
  ],
  avoid: [
    'Snapshot tests of whole components as the main strategy',
    'getByTestId everywhere',
    'sleep(1000) in tests',
  ],
  failures: [
    { w: 'Tests break on every refactor', why: 'Testing implementation details.', fix: 'Query by role/label, assert on output.' },
    { w: 'Flaky async tests', why: 'Timing assumptions; shared state between tests.', fix: 'findBy/waitFor; reset MSW and caches.' },
    { w: '"act" warnings', why: 'State updates after the test finished awaiting.', fix: 'Await user events and async UI.' },
    { w: 'Green tests, broken app', why: 'Everything mocked.', fix: 'Mock only the network; add E2E for key flows.' },
  ],
  qa: [
    { q: 'What do you test in a React component?', a: '<p>Behaviour users care about: what renders for given data, what happens on interaction, loading/error/empty states, and accessibility basics — via RTL queries by role and label, with the network mocked by MSW. Not internal state or which hooks were called.</p>' },
    { q: 'Unit vs integration vs E2E for frontend?', a: '<p>Unit: pure functions and hooks, fast and many. Integration: a component or screen with real children, hooks and query client, network mocked — the bulk of the confidence. E2E: real browser against a deployed environment for a handful of critical journeys.</p>' },
    { q: 'How do you mock APIs in tests?', a: '<p>MSW request handlers intercept fetch at the network layer, so components and data libraries run unchanged; tests override handlers to simulate errors or edge cases. The same handlers power Storybook and local development.</p>' },
  ],
  pitch: `I test React the way users use it. Most of my tests are integration tests with React Testing Library: render a real screen, find elements by role and label, interact with userEvent, and assert on what appears. Only the network is mocked, with MSW, so hooks and the query client run for real. Pure logic and custom hooks get fast unit tests in Vitest or Jest. A handful of Playwright journeys run in CI against a preview deploy. That's the same philosophy as the Jest and Supertest suites on my backend work.`,
  related: ['patterns', 'a11y', 'build', 'data'],
  connects: [
    { s: 'a11y', dir: 'both', how: 'Role-based queries + axe checks', why: 'Testable UI is accessible UI.' },
    { s: 'data', dir: 'in', how: 'MSW mocks the API under the query layer', why: 'Real data flow in tests.' },
    { s: 'build', dir: 'out', how: 'Tests gate CI/CD', why: 'Broken builds never deploy.' },
    { s: 'node/express', dir: 'both', how: 'Supertest on the backend, RTL on the frontend', why: 'Same behaviour-first mindset.' },
    { s: 'patterns', dir: 'in', how: 'Logic in hooks, pure views', why: 'Easier to test.' },
  ],
  viz: [
    { nodes: [['i', null, 'state === "x" ✗', 0, 0.8, { tone: 'red' }], ['b', null, 'sees "Cancelled" ✓', 3.2, 0.8, { tone: 'green' }]] },
    { nodes: [['s', null, 'static: TS + lint', 0, 2, { tone: 'grey', w: 3 }], ['u', null, 'unit', 0, 1.2, { tone: 'blue' }], ['i', null, 'integration (most)', 2.4, 1.2, { tone: 'green' }], ['e', null, 'E2E (few)', 1.2, 0.2, { tone: 'purple' }]] },
    { nodes: [['c', null, 'component + hooks\n(real)', 0, 0.8, { tone: 'blue' }], ['m', null, 'MSW', 3, 0.8, { tone: 'green' }]], edges: [['c', 'm', 'req', 'fetch'], ['m', 'c', 'res', 'fake JSON', { curve: 0.35 }]] },
    { nodes: [['w', null, 'await findByText()', 0, 0.8, { tone: 'green' }], ['s', null, 'sleep(1000)', 3.2, 0.8, { tone: 'red' }]] },
    { nodes: [['sb', null, 'Storybook', 0, 0.8, { tone: 'purple' }], ['v', null, 'visual diffs', 2.6, 0, { tone: 'blue' }], ['a', null, 'axe a11y', 2.6, 1.6, { tone: 'green' }]], edges: [['sb', 'v', 'res'], ['sb', 'a', 'res']] },
  ],
};
