export default {
  title: 'Component patterns',
  brain: `Good React components are <b>LEGO bricks</b>. Small pieces with clear studs (props) snap together into anything. You don't build a special brick for every model. You <b>compose</b>: put bricks inside bricks (children), reuse <b>behaviour kits</b> (custom hooks), and offer <b>sets that work together</b> (compound components like <code>&lt;Tabs&gt;</code>, <code>&lt;Tabs.List&gt;</code>, <code>&lt;Tabs.Panel&gt;</code>). A brick with 25 configuration switches (props) is a smell that it should be split.`,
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
};
