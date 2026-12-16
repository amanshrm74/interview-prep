// DRY, KISS, YAGNI & composition: one master recipe, and wrappers instead of a subclass explosion.
export default {
  engine: 'types',
  card: {
    emoji: '🍳',
    hook: 'Four kitchen rules: one master recipe (DRY), a recipe anyone can follow (KISS), don\'t cook for guests who never come (YAGNI), and assemble dishes from parts (composition).',
    facts: [
      '<b>DRY</b> is about <i>knowledge</i>: one rule in one place. Two similar-looking functions that change for different reasons aren\'t duplication.',
      '<b>KISS / YAGNI</b>: build the simplest thing for today\'s requirement; add abstraction at the second or third real case ("rule of three").',
      '<b>Composition over inheritance</b>: wrap and combine small objects instead of deep class trees.',
    ],
    trap: 'Premature abstraction: a "generic engine" with five config flags for a feature used once.',
  },
  scenarios: [
    {
      name: 'DRY (knowledge)',
      outLabel: 'result',
      code: `// ❌ the same business rule in three places
invoice.ts:  const gst = amount * 0.18;
report.ts:   const gst = amount * 0.18;
checkout.ts: const gst = amount * 0.12;   // updated here only

// ✅ one source of truth
export const gstFor = (amount, category) => amount * GST_RATES[category];`,
      steps: [
        { text: 'The GST rate is hard-coded in three files.', line: '2-4', cards: [{ id: 'i', name: 'invoice.ts', props: ['amount * 0.18'], tone: 'amber' }, { id: 'r', name: 'report.ts', props: ['amount * 0.18'], tone: 'amber' }, { id: 'c', name: 'checkout.ts', props: ['amount * 0.18'], tone: 'amber' }] },
        { text: 'The rate changes. Checkout is updated, the other two are missed, so invoices and reports <b>disagree</b> with what customers paid.', cards: [{ id: 'i', name: 'invoice.ts', props: ['amount * 0.18'], tone: 'red', tag: '!stale' }, { id: 'r', name: 'report.ts', props: ['amount * 0.18'], tone: 'red', tag: '!stale' }, { id: 'c', name: 'checkout.ts', props: ['amount * 0.12'], tone: 'green' }], tsc: ['!invoice ≠ payment'] },
        { text: 'One <code>tax</code> module owns the rule, and every caller imports it.', line: 7, cards: [{ id: 't', name: 'tax.ts', props: ['gstFor(amount, category)'], tone: 'green' }, { id: 'u', name: 'invoice · report · checkout', props: ['import { gstFor }'], tone: 'blue', via: 'used by' }], tsc: ['+1 place to change'] },
      ],
    },
    {
      name: 'Composition',
      outLabel: 'classes needed',
      code: `// ❌ inheritance explosion
class RetryingLoggingEmailNotifier extends LoggingEmailNotifier { … }

// ✅ compose small wrappers around one interface
const notifier = withLogging(withRetry(new SmsNotifier(sns), { tries: 3 }));`,
      steps: [
        { text: 'Inheritance for every combination: Email, Sms, RetryingEmail, LoggingSms, RetryingLoggingEmail… The tree <b>explodes</b>.', line: 2, cards: [{ id: 'n', name: 'Notifier', props: [], tone: 'grey' }, { id: 'e', name: 'EmailNotifier', props: [], tone: 'amber', via: 'extends' }, { id: 're', name: 'RetryingEmailNotifier', props: [], tone: 'amber', via: 'extends' }, { id: 'rle', name: 'RetryingLoggingEmailNotifier', props: [], tone: 'red', via: 'extends', tag: '!×2 for SMS' }], tsc: ['!channels × features = 8+ classes'] },
        { text: 'Compose instead: small <b>wrappers</b> around one interface, combined at runtime.', line: 5, cards: [{ id: 's', name: 'SmsNotifier', props: ['send()'], tone: 'blue' }, { id: 'r', name: 'withRetry(…)', props: ['send() → retry 3×'], tone: 'purple', via: 'wrapped by' }, { id: 'l', name: 'withLogging(…)', props: ['send() → log + call'], tone: 'purple', via: 'wrapped by' }], tsc: ['+channels + features = 4 classes'], note: '+Each wrapper does one thing and works with every channel.' },
      ],
    },
  ],
};
