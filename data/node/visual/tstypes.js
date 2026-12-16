// TypeScript type system as shapes: a union is a sealed envelope; narrowing opens it.
const SC = { id: 'sc', name: 'Scanned', props: ['type: "scanned"', 'trayId: string', 'station: string'], tone: 'blue', in: 'u' };
const ST = { id: 'st', name: 'Sterilized', props: ['type: "sterilized"', 'trayId: string', 'cycleId: string'], tone: 'green', in: 'u' };
const FL = { id: 'fl', name: 'Flagged', props: ['type: "flagged"', 'trayId: string', 'reason: string'], tone: 'red', in: 'u' };
export default {
  engine: 'types',
  card: {
    emoji: '✉️',
    hook: 'Types are shapes, not name tags. A union is a sealed envelope: check what\'s inside before you use it.',
    facts: [
      '<b>Structural typing</b>: anything with the right shape fits, whatever its name.',
      'A <b>discriminated union</b> + <code>switch</code> on the literal field narrows to one member. <code>never</code> in the default branch forces exhaustiveness.',
      'Prefer <code>unknown</code> over <code>any</code>, and narrow with <code>typeof</code>, <code>in</code>, <code>instanceof</code> or type guards.',
    ],
    trap: '<code>type UserId = string</code> and <code>type OrderId = string</code> are interchangeable. Use branded types when mixing them up matters.',
  },
  scenarios: [
    {
      name: 'Narrowing a union',
      code: `type TrayEvent = Scanned | Sterilized | Flagged;

function handle(e: TrayEvent) {
  e.reason;                 // ❌ not on every member
  switch (e.type) {
    case 'flagged':
      notify(e.reason);     // ✅ e: Flagged
      break;
    case 'scanned': …  case 'sterilized': …
    default:
      assertNever(e);       // e: never, unless a case is missing
  }
}`,
      steps: [
        { text: '<code>TrayEvent</code> is a union of three shapes. Each has a literal <code>type</code> field: the <b>discriminant</b>.', line: 1, groups: [{ id: 'u', label: 'TrayEvent = Scanned | Sterilized | Flagged' }], cards: [SC, ST, FL], on: ['u'], value: 'e: TrayEvent' },
        { text: 'Before checking, you can only use what <b>every</b> member has: <code>type</code> and <code>trayId</code>. <code>e.reason</code> is a compile error.', line: 4, hl: { sc: ['type', 'trayId'], st: ['type', 'trayId'], fl: ['type', 'trayId'] }, bad: { fl: ['reason'] }, tsc: ['!TS2339: Property \'reason\' does not exist on type \'TrayEvent\''] },
        { text: 'Inside <code>case \'flagged\'</code>, TypeScript <b>narrows</b> the envelope to <code>Flagged</code>. The other members drop away and <code>e.reason</code> is typed.', line: '6-7', cards: [{ ...SC, dim: true }, { ...ST, dim: true }, FL], on: ['fl'], hl: { fl: ['type', 'trayId', 'reason'] }, bad: {}, value: 'e: Flagged', tsc: ['+✓ no errors'] },
        { text: 'Someone adds a <code>Dispatched</code> event. The <code>default</code> branch now receives it, so <code>assertNever(e)</code> fails to compile at every switch that forgot it.', line: '10-11', cards: [SC, ST, FL, { id: 'di', name: 'Dispatched', props: ['type: "dispatched"', 'trayId: string', 'courier: string'], tone: 'amber', in: 'u', tag: '!new' }], groups: [{ id: 'u', label: 'TrayEvent = … | Dispatched' }], on: ['di'], hl: {}, value: 'e: Dispatched (in default)', tsc: ['!TS2345: \'Dispatched\' is not assignable to \'never\''], note: '+Exhaustive switches turn "we forgot a case" into a compile error.' },
      ],
    },
    {
      name: 'Structural typing',
      code: `function track(t: { trayId: string }) { … }

track({ trayId: 'T1', station: 'wash' });  // object literal: excess check ❌
track(dbRow);          // ✅ has trayId (extra fields are fine)
track(new Tray('T9')); // ✅ class instance with trayId

type UserId = string & { readonly __brand: 'UserId' };
type OrderId = string & { readonly __brand: 'OrderId' };
getOrder(userId);      // ❌ with brands; ✅ (silently wrong) without`,
      steps: [
        { text: '<code>track</code> asks for a <b>shape</b>: "something with a string <code>trayId</code>". It doesn\'t care about names.', line: 1, cards: [{ id: 'need', name: 'parameter shape', props: ['trayId: string'], tone: 'purple' }] },
        { text: 'A DB row and a class instance both have <code>trayId</code>, so both fit. Extra fields are fine, because the shape is a <i>minimum</i>.', line: '4-5', cards: [{ id: 'need', name: 'parameter shape', props: ['trayId: string'], tone: 'purple' }, { id: 'row', name: 'dbRow', props: ['trayId: string', 'station: string', 'createdAt: Date'], tone: 'green', via: 'fits', tag: '+✓' }, { id: 'cls', name: 'new Tray()', props: ['trayId: string', 'scan(): void'], tone: 'green', tag: '+✓' }], hl: { row: ['trayId'], cls: ['trayId'] } },
        { text: 'Gotcha: a <b>fresh object literal</b> gets an <i>excess property check</i>. <code>station</code> isn\'t expected, so TS flags it as a likely typo.', line: 3, cards: [{ id: 'need', name: 'parameter shape', props: ['trayId: string'], tone: 'purple' }, { id: 'lit', name: "{ trayId, station } literal", props: ['trayId: string', 'station: string'], tone: 'red', via: 'literal', tag: '!excess' }], bad: { lit: ['station'] }, hl: {}, tsc: ['!TS2353: Object literal may only specify known properties'] },
        { text: 'The flip side: <code>UserId</code> and <code>OrderId</code> are both just <code>string</code>, so passing one for the other compiles. A <b>brand</b> gives them different shapes.', line: '7-9', cards: [{ id: 'u', name: 'UserId', props: ['string', '__brand: "UserId"'], tone: 'blue' }, { id: 'o', name: 'OrderId', props: ['string', '__brand: "OrderId"'], tone: 'amber', via: '≠' }], bad: {}, hl: { u: ['__brand'], o: ['__brand'] }, tsc: ['!TS2345: UserId is not assignable to OrderId'], note: '^Structural typing is why mocks and plain objects "just work" in tests.' },
      ],
    },
  ],
};
