export default {
  title: 'Forms & Actions',
  brain: `A form is a <b>conversation with a clerk</b>. You fill in fields (input state). The clerk checks them as you go (client validation, for <b>convenience</b>). You hand the form in (submit). The back office checks it <b>again</b> (server validation, for <b>security</b>), and you get a receipt or a list of corrections. React 19 <b>Actions</b> handle the hand-in for you: the "submitting…" state, the error list, and even a <b>stamped copy</b> showing your change immediately (optimistic UI) before the back office confirms.`,
  resume: `Admin and dashboard forms (instrument registration, filters, settings) are everyday work. Validation with zod on both client and Node server matches the "Types at runtime" story. Expect "controlled vs uncontrolled?", "how do you handle validation and submission state?" and "what are React 19 Actions?"`,
  limits: [
    ['Controlled', 'value + onChange in React state — full control, re-render per keystroke'],
    ['Uncontrolled', 'DOM holds the value (defaultValue, refs, FormData) — less re-rendering'],
    ['React 19 Actions', '&lt;form action={fn}&gt;, useActionState, useFormStatus, useOptimistic; forms reset after successful action'],
    ['Libraries', 'React Hook Form (uncontrolled, fast), TanStack Form; zod/valibot schemas shared with the server'],
    ['Validation', 'Client = UX; server = security and integrity'],
  ],
  concepts: [
    { h: 'Controlled vs uncontrolled', html: '<p>Controlled inputs are driven by state (live formatting, dependent fields). Uncontrolled inputs read values on submit (simple forms, big forms with React Hook Form). Don\'t switch an input between the two.</p>' },
    { h: 'Actions', html: '<p>Async functions handling a submission. React tracks pending state, errors and optimistic updates around them; with Server Functions the action can run on the server.</p>' },
    { h: 'Validation strategy', html: '<p>One schema (zod) used on client for immediate feedback and on server for enforcement. Show errors inline, linked with aria-describedby; validate on blur/submit rather than every keystroke.</p>' },
    { h: 'Submission UX', html: '<p>Disable/indicate pending, prevent double submit, keep user input on error, move focus to the first error, confirm success, idempotency for retries.</p>' },
    { h: 'Optimistic UI', html: '<p>Show the expected result immediately, reconcile with the server response, roll back on failure — great for likes, toggles, adding list items.</p>' },
  ],
  use: [
    'Actions + useActionState for submissions',
    'Shared zod schemas for client & server validation',
    'React Hook Form for large/complex forms',
  ],
  avoid: [
    'Client-only validation',
    'Losing user input after a failed submit',
    'Global state for per-keystroke form values',
  ],
  failures: [
    { w: 'Duplicate records', why: 'Double-click submit.', fix: 'Pending state disables submit; idempotency key on server.' },
    { w: 'Invalid data in DB', why: 'Trusted client validation.', fix: 'Server-side schema validation.' },
    { w: 'Laggy large form', why: 'Controlled inputs in a big parent re-render.', fix: 'Uncontrolled/React Hook Form, colocated state.' },
    { w: 'Screen reader users can\'t find errors', why: 'Errors only in red text.', fix: 'aria-invalid, aria-describedby, focus management.' },
  ],
  qa: [
    { q: 'Controlled vs uncontrolled components?', a: '<p>Controlled: React state is the source of truth via value/onChange — easy to validate and transform live, more re-renders. Uncontrolled: the DOM keeps the value and you read it via refs or FormData on submit — simpler and faster for large forms.</p>' },
    { q: 'What are Actions in React 19?', a: '<p>Functions (sync or async) passed to a form\'s action or used with transitions. React manages pending state (useActionState/useFormStatus), errors, form reset and optimistic updates (useOptimistic) around them; with frameworks they can be Server Functions.</p>' },
    { q: 'How do you validate forms?', a: '<p>One schema shared by client and server: client validation on blur/submit for fast, accessible feedback; server validation as the real gate, returning field errors that the form displays. Plus uniqueness and permission checks only the server can do.</p>' },
  ],
  pitch: `For forms, I keep input state local, using uncontrolled inputs or React Hook Form for big forms so typing stays fast. Submissions go through React 19 Actions: useActionState gives pending state and returned errors, and useOptimistic shows the result immediately with automatic rollback. One zod schema runs on both sides. The client copy is for quick, accessible feedback, and the server copy is the real gate, along with authorisation and uniqueness checks. Errors render inline with aria attributes and focus moves to the first one.`,
  related: ['server', 'a11y', 'state', 'node/tsruntime'],
  connects: [
    { s: 'node/tsruntime', dir: 'both', how: 'Shared zod schema', why: 'Same validation on client and server.' },
    { s: 'server', dir: 'out', how: 'Server Functions as actions', why: 'Submit without a hand-written API.' },
    { s: 'a11y', dir: 'out', how: 'Labels, error association, focus', why: 'Forms are the top accessibility failure.' },
    { s: 'reliability/idempotency', dir: 'out', how: 'Idempotency key on submit', why: 'Retries and double clicks are safe.' },
    { s: 'data', dir: 'out', how: 'Invalidate queries after save', why: 'Lists reflect the change.' },
  ],
};
