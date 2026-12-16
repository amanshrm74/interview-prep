export default {
  title: 'Testing React',
  brain: `Test the way a <b>user</b> would check your app, not the way a mechanic inspects the engine. A user doesn't know about state variables or which component renders what. They find a <b>button by its name</b>, type into a <b>field by its label</b>, and expect to <b>see a result</b>. React Testing Library makes you test exactly that. <b>MSW</b> plays a fake back office at the network level, so components behave as they would in real life. A few <b>Playwright</b> journeys check that the whole building works end to end.`,
  resume: `Jest and Supertest are on your resume for the backend. For React, the same mindset applies with RTL and Vitest or Jest. Expect "what do you test in a component?", "how do you mock API calls?", "unit vs integration vs E2E?" and "how do you avoid flaky tests?"`,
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
};
