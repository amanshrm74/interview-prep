// LSP: a subtype that breaks the parent's promise, and the honest split.
export default {
  engine: 'types',
  card: {
    emoji: '🥛',
    hook: '"Use any milk": oat, cow or almond must all work without the cook checking the carton.',
    facts: [
      'A subtype must keep the parent\'s promises: accept the same inputs, return what callers expect, throw no new surprises.',
      'Smells: <code>throw new Error("not supported")</code> in an override, <code>instanceof</code> checks in callers.',
      'Fix: split the contract (<code>Chargeable</code>, <code>Refundable</code>) so each type only promises what it can do.',
    ],
    trap: 'The classic Square-extends-Rectangle: setting width breaks the height promise.',
  },
  scenarios: [
    {
      name: 'Broken substitution',
      code: `interface PaymentProvider { charge(o): Promise<Id>; refund(id): Promise<void> }

class CardProvider implements PaymentProvider { refund(id) { /* ok */ } }
class UpiProvider  implements PaymentProvider { refund(id) { /* ok */ } }
class CodProvider  implements PaymentProvider {
  refund(id) { throw new Error('COD cannot be refunded online'); }   // ❌ breaks the promise
}
// caller: if (p instanceof CodProvider) …   ❌ knowledge leaks everywhere`,
      outLabel: 'runtime',
      steps: [
        { text: 'The refund service trusts the <code>PaymentProvider</code> contract.', line: 1, cards: [{ id: 'i', name: 'PaymentProvider', props: ['charge(order)', 'refund(id)'], tone: 'purple' }, { id: 'c', name: 'CardProvider', props: ['refund ✓'], tone: 'green', via: 'implements' }, { id: 'u', name: 'UpiProvider', props: ['refund ✓'], tone: 'green' }] },
        { text: 'Cash on delivery "implements" refund by <b>throwing</b>. Substituting it crashes the refund job.', line: '5-7', '+cards': [{ id: 'd', name: 'CodProvider', props: ['refund → throws'], tone: 'red', tag: '!broken promise' }], bad: { d: ['refund'] }, tsc: ['!Error: COD cannot be refunded online'] },
        { text: 'Someone patches the caller with <code>instanceof CodProvider</code>. Now every caller must know every subtype: the abstraction is gone.', line: 8, tsc: ['!Error', '~instanceof checks in 4 services'] },
      ],
    },
    {
      name: 'Honest contracts',
      code: `interface Chargeable { charge(o): Promise<Id> }
interface Refundable { refund(id): Promise<void> }

class CardProvider implements Chargeable, Refundable { … }
class UpiProvider  implements Chargeable, Refundable { … }
class CodProvider  implements Chargeable { … }          // promises only what it can do

class RefundService { constructor(private p: Refundable) {} }`,
      outLabel: 'tsc',
      steps: [
        { text: 'Split the contract: <code>Chargeable</code> and <code>Refundable</code>.', line: '1-2', cards: [{ id: 'ch', name: 'Chargeable', props: ['charge(order)'], tone: 'purple' }, { id: 'rf', name: 'Refundable', props: ['refund(id)'], tone: 'purple' }] },
        { text: 'Each provider implements only what it truly supports. COD is just <code>Chargeable</code>.', line: '4-6', '+cards': [{ id: 'c', name: 'Card / UPI', props: ['charge ✓', 'refund ✓'], tone: 'green', via: 'implement both' }, { id: 'd', name: 'CodProvider', props: ['charge ✓'], tone: 'amber', via: 'Chargeable only' }] },
        { text: 'The refund service asks for <code>Refundable</code>, so passing COD is a <b>compile error</b> instead of a production crash.', line: 8, on: ['rf'], tsc: ['!TS2345: CodProvider is not assignable to Refundable'], note: '+Move the failure from runtime to compile time.' },
      ],
    },
  ],
};
