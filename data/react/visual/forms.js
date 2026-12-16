// Forms & Actions: client checks for convenience, server checks for truth, optimistic UI with rollback.
const A = [{ id: 'u', label: 'User', tone: 'grey' }, { id: 'f', label: '<AddTrayForm>', tone: 'blue' }, { id: 'act', label: 'Server Action', tone: 'purple' }, { id: 'db', label: 'Database', tone: 'amber' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '🧾',
    hook: 'A form is a conversation with a clerk: you get hints while filling it in, but the back office decides.',
    facts: [
      '<b>Client validation</b> = convenience (instant feedback). <b>Server validation + authorisation</b> = the truth, always.',
      'React 19 <b>Actions</b>: <code>&lt;form action={fn}&gt;</code>, <code>useActionState</code> for result/errors, <code>useFormStatus</code> for pending, <code>useOptimistic</code> for instant UI.',
      'Show <b>field-level errors</b> from the server next to the field, and keep the user\'s input.',
    ],
    trap: 'Trusting client validation: anyone can call your endpoint directly. Duplicate checks must also exist as DB constraints.',
  },
  scenarios: [
    {
      name: 'Submit with Actions',
      code: `const [state, formAction, pending] = useActionState(addTray, { errors: {} });
const [optimistic, addOptimistic] = useOptimistic(trays, (ts, t) => [...ts, { ...t, pending: true }]);

<form action={(fd) => { addOptimistic(Object.fromEntries(fd)); formAction(fd); }}>
  <input name="serial" required pattern="TR-\\d{4}" />
  <button disabled={pending}>Add tray</button>
</form>`,
      steps: [
        { text: 'The user types. <b>Client checks</b> (required, pattern) give instant hints.', line: 5, msgs: [['u', 'f', 'serial: TR-1042'], ['f', 'u', '✓ format ok', 'res']] },
        { text: 'Submit calls the action: the button shows <b>pending</b>, and the new tray appears <b>optimistically</b>.', line: '2,4,6', '+msgs': [['u', 'f', 'submit'], ['f', 'f', 'optimistic row + pending', 'event'], ['f', 'act', 'addTray(formData)']] },
        { text: 'The server <b>validates again, authorises</b>, and saves. The optimistic row becomes the real one.', '+msgs': [['act', 'act', 'zod parse + role check', 'msg'], ['act', 'db', 'INSERT tray'], ['db', 'act', 'ok', 'res'], ['act', 'f', '{ ok: true }', 'res']] },
      ],
    },
    {
      name: 'Server rejects',
      steps: [
        { text: 'The same flow, but serial TR-1042 already exists.', msgs: [['u', 'f', 'submit TR-1042'], ['f', 'f', 'optimistic row', 'event'], ['f', 'act', 'addTray()'], ['act', 'db', 'INSERT'], ['db', 'act', 'unique violation', 'fail']] },
        { text: 'The action returns a <b>field error</b>. The optimistic row is reverted, and the message appears next to the serial field, with the input kept.', '+msgs': [['act', 'f', "{ errors: { serial: 'Already exists' } }", 'res'], ['f', 'f', 'revert optimistic row', 'event'], ['f', 'u', 'error under "serial"', 'fail']], note: '^The DB unique constraint is the real guard; the client check is only a hint.' },
      ],
    },
  ],
};
