export default {
  title: 'Accessibility & UX',
  brain: `Imagine using your app with your <b>eyes closed and only the Tab key</b>. A screen reader reads the page as a <b>table of contents</b> built from semantics: headings, landmarks, buttons with names, inputs with labels. If you built a "button" out of a <code>&lt;div&gt;</code>, it's invisible in that list, so you can't reach it or press it. Accessibility means making that list complete and honest, keeping <b>focus</b> where the user expects, and never using <b>colour alone</b> to carry meaning.`,
  resume: `Hospital staff using Pivot Smartflow in CSSD rooms (gloves, touch screens, scanners, varied eyesight) make accessibility and robust UX very real. Enterprise clients often require WCAG compliance. Expect "how do you make a custom modal accessible?" and "what's ARIA and when should you use it?"`,
  limits: [
    ['Standard', 'WCAG 2.2 AA is the common target; European Accessibility Act applies since June 2025'],
    ['Contrast', '≥ 4.5:1 for normal text, 3:1 for large text and UI components'],
    ['First rule of ARIA', 'Use native HTML elements; ARIA only when no native element fits'],
    ['Focus', 'Visible focus indicator; logical order; manage focus on route change and dialogs'],
    ['Tooling', 'eslint-plugin-jsx-a11y, axe (jest-axe / Playwright), Lighthouse, real screen readers (NVDA, VoiceOver)'],
  ],
  concepts: [
    { h: 'Semantic HTML first', html: '<p>button, a, label, input, nav, main, headings in order, lists, tables with headers. They bring roles, keyboard support and names for free.</p>' },
    { h: 'Accessible names', html: '<p>Every control needs a name: visible label (&lt;label htmlFor&gt;), aria-label for icon buttons, alt text for meaningful images (alt="" for decorative).</p>' },
    { h: 'Focus management in SPAs', html: '<p>On route change, move focus to the main heading; dialogs trap and restore focus; don\'t remove focus outlines without a replacement.</p>' },
    { h: 'ARIA correctly', html: '<p>Roles, states (aria-expanded, aria-selected, aria-invalid) and relationships (aria-controls, aria-describedby) for custom widgets — following WAI-ARIA patterns, or using headless accessible libraries.</p>' },
    { h: 'Inclusive UX', html: '<p>Don\'t rely on colour alone; respect prefers-reduced-motion; large touch targets; clear errors; works at 200% zoom.</p>' },
  ],
  use: [
    'Native elements for every interactive control',
    'Headless accessible primitives (Radix, React Aria) for complex widgets',
    'Automated axe checks + manual keyboard/screen-reader passes',
  ],
  avoid: [
    'div/span click handlers',
    'outline: none without a visible alternative',
    'ARIA sprinkled on wrong elements (bad ARIA is worse than none)',
  ],
  failures: [
    { w: 'Keyboard users can\'t reach controls', why: 'Non-semantic clickable elements.', fix: 'Use button/a; or role + tabIndex + key handlers.' },
    { w: 'Focus lost after closing modal', why: 'No focus restoration.', fix: '<dialog> or focus-trap library restoring focus.' },
    { w: 'Screen reader says "button" only', why: 'Icon button without a name.', fix: 'aria-label or visually hidden text.' },
    { w: 'Status changes silent', why: 'Visual-only toasts.', fix: 'aria-live regions.' },
  ],
  qa: [
    { q: 'How do you make a custom modal accessible?', a: '<p>Use the native dialog element (showModal) or an accessible library. Ensure role="dialog"/aria-modal with a labelled title, move focus into it on open, trap Tab inside, close on Escape, make background inert, and return focus to the trigger on close.</p>' },
    { q: 'What is ARIA and when should you use it?', a: '<p>Attributes that add roles, states and relationships to the accessibility tree. Use it only when native HTML can\'t express the widget (tabs, comboboxes, tree views), following WAI-ARIA authoring patterns; ARIA doesn\'t add behaviour — you still implement keyboard handling.</p>' },
    { q: 'How do you test accessibility?', a: '<p>Lint rules (jsx-a11y), automated axe scans in unit/E2E tests, RTL queries by role/label, Lighthouse in CI — plus manual keyboard-only and screen-reader passes, since automation catches only part of the issues.</p>' },
  ],
  pitch: `Accessibility starts with semantic HTML. Native buttons, links, labels and headings give the accessibility tree correct roles, names and keyboard support for free. For complex widgets I use headless accessible primitives that follow WAI-ARIA patterns rather than hand-rolling them. In SPAs I manage focus on route changes and in dialogs, announce async results with live regions, and never rely on colour alone. I check it with jsx-a11y, axe in tests and real keyboard and screen-reader passes, targeting WCAG 2.2 AA.`,
  related: ['patterns', 'testing', 'forms', 'concurrent'],
  connects: [
    { s: 'testing', dir: 'both', how: 'getByRole queries, axe checks', why: 'Accessibility verified in CI.' },
    { s: 'forms', dir: 'in', how: 'Labels, errors, focus', why: 'Forms are where users get stuck.' },
    { s: 'patterns', dir: 'in', how: 'Design-system primitives', why: 'Accessible once, used everywhere.' },
    { s: 'concurrent', dir: 'in', how: 'Animations & reduced motion', why: 'Motion must be optional.' },
    { s: 'perf', dir: 'out', how: 'Responsive input = usable for everyone', why: 'INP is UX.' },
  ],
};
