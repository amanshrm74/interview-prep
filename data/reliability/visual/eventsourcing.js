// Event sourcing & CQRS: an append-only log is the truth; read models are projections of it.
export default {
  engine: 'table',
  card: {
    emoji: '🧾',
    hook: 'A bank statement doesn\'t store your balance. It stores every deposit and withdrawal; the balance is just the sum.',
    facts: [
      'The <b>event log</b> (append-only, versioned per aggregate) is the source of truth; state = replay of events (plus snapshots for speed).',
      '<b>CQRS</b>: commands go to the write model; queries hit <b>projections</b> (read models) built from events, eventually consistent.',
      'New question? Build a new projection and replay history. Free audit trail; optimistic concurrency via expected version.',
    ],
    trap: 'Using event sourcing for simple CRUD: event versioning, replays and eventual consistency are real costs.',
  },
  scenarios: [
    {
      name: 'Write side',
      cfg: { tables: [{ id: 'ev', name: 'event store · stream order-501', cols: ['ver', 'event', 'data'], tone: 'purple' }, { id: 'st', name: 'current state (replayed)', cols: ['field', 'value'], tone: 'blue' }] },
      init: { rows: { ev: [['1', 'OrderPlaced', 'customer 7'], ['2', 'ItemAdded', 'biryani ×1'], ['3', 'ItemAdded', 'dosa ×2'], ['4', 'ItemRemoved', 'dosa ×1'], ['5', 'AddressSet', 'Sector 21'], ['6', 'CouponApplied', 'FIRST20']].map((c) => ({ c, id: c[0] })) } },
      steps: [
        { text: 'A command arrives: "add paneer tikka". The order <b>replays its 6 events</b> to rebuild current state.', rows: { st: [{ c: ['items', 'biryani ×1, dosa ×1'], id: 'i' }, { c: ['coupon', 'FIRST20'], id: 'c' }, { c: ['version', '6'], id: 'v' }] } },
        { text: 'It checks the rules (order still open, item available) and <b>appends</b> <code>ItemAdded</code> at version 7, expecting version 6.', '+rows': { ev: [{ c: ['7', 'ItemAdded', 'paneer tikka ×1'], id: '7', tone: 'green', tag: '+appended' }] }, rows: { st: [{ c: ['items', 'biryani, dosa, paneer tikka'], id: 'i2', tone: 'green' }, { c: ['coupon', 'FIRST20'], id: 'c' }, { c: ['version', '7'], id: 'v2' }] } },
        { text: 'If someone else appended version 7 first, the expected-version check fails: <b>optimistic concurrency</b>, so retry.', note: '^Events are facts in the past tense, and they\'re never updated or deleted.' },
      ],
    },
    {
      name: 'Read side (CQRS)',
      cfg: { tables: [{ id: 'ev', name: 'new events', cols: ['ver', 'event'], tone: 'purple' }, { id: 'v1', name: 'order_details view (Postgres)', cols: ['order', 'items', 'total'], tone: 'blue' }, { id: 'v2', name: 'restaurant_sales view (new!)', cols: ['restaurant', 'today'], tone: 'green' }] },
      steps: [
        { text: 'A <b>projector</b> consumes events and updates read models built for queries.', rows: { ev: [{ c: ['7', 'ItemAdded'], id: '7' }], v1: [{ c: ['501', '3 items', '₹780'], id: 'a', tone: 'green', tag: '+updated' }] } },
        { text: 'Queries hit those views directly: fast, shaped for the screen, and slightly behind the writes.', rows: { ev: [{ c: ['7', 'ItemAdded'], id: '7' }], v1: [{ c: ['501', '3 items', '₹780'], id: 'a', hl: true }] } },
        { text: 'Need a new report? Create a new projection and <b>replay all past events</b> into it. History was never lost.', rows: { ev: [{ c: ['1…7', 'replaying all history'], id: 'r', tone: 'amber' }], v1: [{ c: ['501', '3 items', '₹780'], id: 'a' }], v2: [{ c: ['r9', '₹48,200'], id: 's', tone: 'green', tag: '+built from replay' }] } },
      ],
    },
  ],
};
