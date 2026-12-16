// Accessibility: the page as a screen reader and a keyboard experience it.
export default {
  engine: 'table',
  card: {
    emoji: '⌨️',
    hook: 'Use your app with your eyes closed and only the Tab key. The screen reader reads the page as a table of contents built from semantics.',
    facts: [
      '<b>Native elements first</b>: <code>&lt;button&gt;</code>, <code>&lt;a&gt;</code>, <code>&lt;label&gt;</code>, headings, landmarks. They come with keyboard support and names.',
      'Manage <b>focus</b>: move it into dialogs, trap it while open, return it on close; visible focus styles.',
      'ARIA only fills gaps (<code>aria-live</code>, <code>aria-describedby</code>, <code>aria-invalid</code>). No ARIA is better than wrong ARIA.',
    ],
    trap: 'A clickable <code>&lt;div&gt;</code>: no focus, no Enter/Space, no role, invisible to keyboard and screen-reader users.',
  },
  scenarios: [
    {
      name: 'Keyboard journey',
      cfg: { tables: [{ id: 'k', name: 'Tab order · what the screen reader says', cols: ['Tab', 'element', 'announced as'], tone: 'blue' }] },
      code: `<button onClick={openConfirm}>Cancel order 42</button>      {/* ✅ */}
<div className="btn" onClick={refund}>Refund</div>          {/* ❌ */}
<dialog aria-labelledby="t"> … </dialog>                    {/* focus moves in, trapped */}
<div aria-live="polite">{message}</div>                     {/* announces results */}`,
      steps: [
        { text: 'A keyboard user presses Tab. The native button is reached and <b>announced with its name</b>.', line: 1, rows: { k: [{ c: ['1', '<button>', '"Cancel order 42, button"'], id: '1', tone: 'green' }] } },
        { text: 'The clickable <code>&lt;div&gt;</code> is <b>skipped entirely</b>: no focus, no role, no keyboard activation.', line: 2, '+rows': { k: [{ c: ['–', '<div onClick>', '(never reached)'], id: '2', tone: 'red', tag: '!unusable' }] } },
        { text: 'Enter opens a dialog: focus moves inside and is <b>trapped</b> there; Escape closes and returns focus to the button.', line: 3, '+rows': { k: [{ c: ['2', '<dialog>', '"Cancel this order? dialog"'], id: '3', tone: 'green' }] } },
        { text: 'After confirming, a <b>live region</b> announces "Order 42 cancelled", so the change isn\'t silent.', line: 4, '+rows': { k: [{ c: ['–', 'aria-live', '"Order 42 cancelled"'], id: '4', tone: 'green' }] } },
      ],
    },
    {
      name: 'Silent failures',
      cfg: { tables: [{ id: 'f', name: 'form error', cols: ['version', 'what a screen reader hears'], tone: 'amber' }] },
      code: `// ❌ red border only
<input className={err ? 'red' : ''} />
// ✅ programmatic error
<label htmlFor="gst">GSTIN</label>
<input id="gst" aria-invalid={!!err} aria-describedby="gst-err" />
<p id="gst-err">{err}</p>`,
      steps: [
        { text: 'An error shown only as a <b>red border</b>: colour-blind and screen-reader users never learn what\'s wrong.', line: 2, rows: { f: [{ c: ['red border', '"edit text" (nothing about the error)'], id: 'a', tone: 'red' }] } },
        { text: 'Link the message to the field with <code>aria-describedby</code> and mark it <code>aria-invalid</code>. Now it\'s announced.', line: '4-6', '+rows': { f: [{ c: ['described error', '"GSTIN, invalid entry, must be 15 characters"'], id: 'b', tone: 'green' }] }, note: '^Never rely on colour alone (WCAG 1.4.1).' },
      ],
    },
  ],
};
