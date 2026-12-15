export default {
  title: 'Component patterns',
  brain: `Good React components are <b>LEGO bricks</b>. Small pieces with clear studs (props) snap together into anything. You don't build a special brick for every model. You <b>compose</b>: put bricks inside bricks (children), reuse <b>behaviour kits</b> (custom hooks), and offer <b>sets that work together</b> (compound components like <code>&lt;Tabs&gt;</code>, <code>&lt;Tabs.List&gt;</code>, <code>&lt;Tabs.Panel&gt;</code>). A brick with 25 configuration switches (props) is a smell that it should be split.`,
  resume: `On dashboards you've built reusable tables, filters, modals and charts across screens. Pivot Smartflow likely needed a consistent design system for many CSSD screens. Expect "how do you design reusable components?", "custom hooks vs HOCs vs render props" and "how would you structure a large React codebase?"`,
  scene: {
    nodes: [
      { id: 'page', text: '<TraysPage>', tone: 'purple', w: 1.5, pos: [-5.6, 0], size: 1, mpos: [0, -7.6] },
      { id: 'hook', text: 'useTrays(filters)\ncustom hook: data + logic', tone: 'amber', w: 2.2, pos: [-2, -2.4], size: 1, mpos: [-1.4, -4.8] },
      { id: 'card', text: '<Card>\n  {children}', tone: 'blue', w: 1.4, pos: [-2, 2.2], size: 0.95, mpos: [1.8, -2.4] },
      { id: 'tabs', text: '<Tabs> <Tabs.List>\n<Tabs.Panel>', tone: 'green', w: 1.9, pos: [1.8, 0], size: 1, mpos: [-1.2, 0.2] },
      { id: 'tbl', text: '<DataTable\n columns rows />', tone: 'blue', w: 1.7, pos: [5.2, -1.8], size: 0.95, mpos: [1.6, 2.6] },
      { id: 'ui', text: 'design system\nButton · Input · Modal', tone: 'grey', w: 2, pos: [5.2, 2], size: 0.95, mpos: [-1, 4.8] },
    ],
    links: [['page', 'hook'], ['page', 'card'], ['page', 'tabs'], ['tabs', 'tbl'], ['tabs', 'ui'], ['card', 'tabs']],
    scenarios: [
      {
        name: 'Compose the page',
        steps: [
          { text: 'The page calls a <b>custom hook</b> <code>useTrays(filters)</code> — fetching, filtering and derived counts live there, testable without UI.', flows: [{ from: 'page', to: 'hook', kind: 'data' }, { from: 'hook', to: 'page', kind: 'res', at: 0.9 }] },
          { text: 'Layout uses <b>composition</b>: <code>&lt;Card&gt;</code> doesn\'t know what\'s inside; it just renders <code>children</code>. No prop drilling through layout layers.', flows: [{ from: 'page', to: 'card' }, { from: 'card', to: 'tabs', at: 0.8 }] },
          { text: '<b>Compound components</b>: <code>&lt;Tabs&gt;</code> shares the active tab with its parts through a private context — flexible markup, one coherent API.', flows: [{ from: 'tabs', to: 'tbl', kind: 'res' }, { from: 'tabs', to: 'ui', kind: 'res' }] },
          { text: 'Leaves come from a <b>design system</b> (accessible primitives, consistent tokens) so every screen behaves the same.', focus: ['ui'] },
        ],
      },
      {
        name: 'Prop explosion',
        steps: [
          { text: 'A shared <code>&lt;Table&gt;</code> grows props for every screen: showFooter, footerVariant, renderHeaderLeft, isCompactUnlessMobile…', flows: [{ from: 'tabs', to: 'tbl', kind: 'fail', count: 4, gap: 0.15 }], badges: { tbl: '!27 props' } },
          { text: 'Refactor: expose slots/children and column definitions; move screen-specific behaviour into the screen. Fewer props, more composition.', flows: [{ from: 'tabs', to: 'tbl', kind: 'res', label: 'columns + slots' }] },
        ],
      },
    ],
  },
  limits: [
    ['Composition', 'children and slot props instead of configuration flags'],
    ['Custom hooks', 'Reuse stateful logic; name starts with use; each call has its own state'],
    ['Compound components', 'Parent + parts sharing implicit state via context'],
    ['Legacy patterns', 'HOCs and render props — mostly replaced by hooks'],
    ['Headless libraries', 'Radix, React Aria, TanStack Table: behaviour + accessibility without styles'],
    ['ref as prop', 'React 19: function components accept ref directly (forwardRef no longer needed)'],
  ],
  concepts: [
    { h: 'Composition over configuration', html: '<p>Pass elements as children or named slots. Lifting content up also improves performance: children passed in aren\'t re-created when the wrapper\'s state changes.</p>' },
    { h: 'Custom hooks', html: '<p>Extract logic (data, subscriptions, form logic) from UI. Components become thin views; hooks are unit-testable with renderHook.</p>' },
    { h: 'Compound components', html: '<p>Tabs, Accordion, Select, Menu: one root manages state; children read it from context. Users arrange markup freely.</p>' },
    { h: 'Container vs presentational (modern take)', html: '<p>Hooks hold logic, components render; keep presentational components pure and easy to test or show in Storybook.</p>' },
    { h: 'Project structure', html: '<p>Feature folders (orders/, trays/) with components, hooks, api and tests together; shared design system and utilities separately; avoid deep generic "components/" dumps.</p>' },
  ],
  use: [
    'children/slots for layout and containers',
    'Custom hooks for reusable behaviour',
    'Headless/accessible primitives for complex widgets',
  ],
  avoid: [
    'Boolean prop explosions',
    'Premature abstraction (wait for the third use case)',
    'Logic-heavy components that can\'t be tested without the DOM',
  ],
  failures: [
    { w: 'Shared component nobody can change', why: 'Too many config props and special cases.', fix: 'Composition, slots, split components.' },
    { w: 'Duplicated fetching logic', why: 'Copy-pasted effects.', fix: 'Custom hooks or query hooks.' },
    { w: 'Inaccessible custom dropdown', why: 'Hand-built widget without keyboard/ARIA.', fix: 'Headless accessible primitives.' },
    { w: 'Changes ripple across app', why: 'Feature code in shared folders.', fix: 'Feature-based structure, clear boundaries.' },
  ],
  qa: [
    { q: 'How do you design a reusable component?', a: '<p>Start from real use cases, keep the API small, prefer composition (children, slots) over config flags, make it accessible by default, keep it controlled/uncontrolled-friendly, document it in Storybook, and extract only after the third repetition.</p>' },
    { q: 'Custom hooks vs HOCs vs render props?', a: '<p>All share logic. Custom hooks are the modern default — no wrapper nesting, clear inputs/outputs, composable. HOCs and render props still appear in older code and some libraries but add indirection and prop collisions.</p>' },
    { q: 'What is a compound component?', a: '<p>A set of components that work together under a parent which owns shared state (via context), e.g. Tabs/Tabs.List/Tabs.Panel. It gives consumers flexible markup while keeping behaviour coherent.</p>' },
  ],
  pitch: `I design components like LEGO. Logic lives in custom hooks that can be tested without UI, layout uses composition with children and slots instead of growing boolean props, and multi-part widgets like tabs and menus are compound components sharing state through context. Leaves come from a design system built on headless, accessible primitives, so every screen behaves consistently. The code is organised by feature, and I only extract an abstraction once a pattern has repeated a few times.`,
  related: ['hooks', 'state', 'a11y', 'testing'],
  connects: [
    { s: 'hooks', dir: 'in', how: 'Custom hooks package behaviour', why: 'Reusable logic.' },
    { s: 'state', dir: 'out', how: 'Composition avoids prop drilling', why: 'Often no global state needed.' },
    { s: 'a11y', dir: 'out', how: 'Accessible primitives in the design system', why: 'Fix once, everywhere.' },
    { s: 'testing', dir: 'out', how: 'Hooks and pure components test easily', why: 'Design for testability.' },
    { s: 'perf', dir: 'out', how: 'Lifting content up as children', why: 'Avoids re-creating subtrees.' },
  ],
  viz: [
    { nodes: [['c', null, '<Card>{children}</Card>', 0, 0.8, { tone: 'blue' }], ['x', null, 'anything inside', 3.4, 0.8, { tone: 'green' }]], edges: [['c', 'x', 'res']] },
    { nodes: [['h', null, 'useTrays()', 0, 0.8, { tone: 'amber' }], ['a', null, 'TraysPage', 3, 0, { tone: 'blue' }], ['b', null, 'TrayWidget', 3, 1.6, { tone: 'blue' }]], edges: [['h', 'a', 'res'], ['h', 'b', 'res']] },
    { nodes: [['t', null, '<Tabs>', 0, 0.8, { tone: 'green' }], ['l', null, '<Tabs.List>', 2.8, 0, { tone: 'green' }], ['p', null, '<Tabs.Panel>', 2.8, 1.6, { tone: 'green' }]], edges: [['t', 'l', 'res', 'context'], ['t', 'p', 'res', 'context']] },
    { nodes: [['l', null, 'hook: logic', 0, 0.8, { tone: 'amber' }], ['v', null, 'component: view', 3, 0.8, { tone: 'blue' }]], edges: [['l', 'v', 'data', 'props']] },
    { nodes: [['o', null, 'features/orders/', 0, 0, { tone: 'purple' }], ['t', null, 'features/trays/', 0, 1.6, { tone: 'purple' }], ['ds', null, 'ui/ design system', 3.2, 0.8, { tone: 'grey' }]], edges: [['o', 'ds', 'req'], ['t', 'ds', 'req']] },
  ],
};
