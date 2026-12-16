// Schema design: well-labelled drawers that point at each other. Watch keys connect rows, and constraints reject bad ones.
const T = {
  cu: { id: 'cu', name: 'customers', cols: ['id PK', 'name', 'email UNIQUE'], tone: 'blue' },
  di: { id: 'di', name: 'dishes', cols: ['id PK', 'name', 'price'], tone: 'green' },
  or: { id: 'or', name: 'orders', cols: ['id PK', 'customer_id FK', 'status'], tone: 'amber' },
  oi: { id: 'oi', name: 'order_items (junction)', cols: ['order_id FK', 'dish_id FK', 'qty', 'unit_price'], tone: 'purple' },
};
const R = {
  cu: [{ c: ['7', 'Aman', 'aman@x.com'], id: 'c7' }, { c: ['9', 'Riya', 'riya@x.com'], id: 'c9' }],
  di: [{ c: ['42', 'Biryani', '280'], id: 'd42' }, { c: ['17', 'Dosa', '120'], id: 'd17' }],
  or: [{ c: ['501', '7', 'PAID'], id: 'o501' }],
  oi: [{ c: ['501', '42', '2', '280'], id: 'i1' }, { c: ['501', '17', '1', '120'], id: 'i2' }],
};
export default {
  engine: 'table',
  cfg: { tables: [T.cu, T.or, T.oi, T.di] },
  card: {
    emoji: '🗄️',
    hook: 'Well-labelled drawers that point at each other: each fact lives in one drawer, and references are checked by the database itself.',
    facts: [
      '<b>Normalise</b> (each fact once) by default; many-to-many goes through a <b>junction table</b>.',
      'Constraints are your last line of defence: <b>PK, FK, UNIQUE, NOT NULL, CHECK</b>. Index FK columns yourself, because Postgres doesn\'t.',
      '<b>Denormalise deliberately</b> for reads (derived totals, snapshots like unit_price). Use <b>JSONB</b> for flexible, rarely-filtered attributes.',
    ],
    trap: 'Enforcing uniqueness only in app code: two concurrent sign-ups both pass the "does it exist?" check. A UNIQUE index can\'t be raced.',
  },
  scenarios: [
    {
      name: 'Relations',
      code: `SELECT o.id, c.name, d.name, oi.qty, oi.unit_price
FROM orders o
JOIN customers c   ON c.id = o.customer_id
JOIN order_items oi ON oi.order_id = o.id
JOIN dishes d      ON d.id = oi.dish_id
WHERE o.id = 501;`,
      steps: [
        { text: 'Each entity has its own table and a <b>primary key</b>. The customer\'s details live in <i>one</i> place.', rows: R, on: ['cu', 'di'] },
        { text: 'Orders point to customers by <b>foreign key</b>: <code>customer_id = 7</code> is a reference card, not a copy of Aman\'s details.', line: 3, rows: { ...R, cu: [{ ...R.cu[0], hl: true }, R.cu[1]], or: [{ ...R.or[0], hl: true }] }, on: ['cu', 'or'] },
        { text: 'An order has many dishes, and a dish is in many orders: a <b>junction table</b>, which also stores qty and the <b>price at order time</b>.', line: '4-5', rows: { ...R, oi: R.oi.map((r) => ({ ...r, hl: true })), di: R.di.map((r) => ({ ...r, hl: true })) }, on: ['oi', 'di'] },
        { text: 'One JOIN assembles the order view. Index the FK columns (<code>order_items(order_id)</code>) yourself, because Postgres only indexes PKs and UNIQUEs.', line: '1-6', rows: { ...R, res: [{ c: ['501', 'Aman', 'Biryani', '2', '280'], id: 'r1', tone: 'pink' }, { c: ['501', 'Aman', 'Dosa', '1', '120'], id: 'r2', tone: 'pink' }] }, on: ['res'], tables: [T.cu, T.or, T.oi, T.di, { id: 'res', name: 'JOIN result', cols: ['order', 'customer', 'dish', 'qty', 'price'], tone: 'pink' }], note: '^Normalised: change Aman\'s email once, and every order shows it.' },
      ],
    },
    {
      name: 'Constraints guard data',
      code: `CREATE TABLE order_items (
  order_id  bigint NOT NULL REFERENCES orders(id),
  dish_id   bigint NOT NULL REFERENCES dishes(id),
  qty       int    NOT NULL CHECK (qty > 0),
  unit_price numeric(10,2) NOT NULL
);
CREATE UNIQUE INDEX ON customers (lower(email));`,
      steps: [
        { text: 'A buggy script inserts an item for <b>dish 999</b>, which doesn\'t exist.', line: 3, rows: { ...R, oi: [...R.oi, { c: ['501', '999', '1', '0'], id: 'bad1', tone: 'red', tag: '!dish 999?' }] }, on: ['oi'] },
        { text: 'The <b>foreign key</b> rejects it: <code>violates foreign key constraint</code>. Bad data never lands, whichever service wrote it.', rows: R, ttag: { oi: '!ERROR 23503 FK violation' } },
        { text: '<code>CHECK (qty &gt; 0)</code> stops negative quantities, and <code>NOT NULL</code> stops missing prices.', line: 4, rows: { ...R, oi: [...R.oi, { c: ['501', '42', '-2', '280'], id: 'bad2', tone: 'red', tag: '!CHECK' }] }, ttag: { oi: '!ERROR 23514 check violation' } },
        { text: 'Two sign-ups with the same email arrive at the same millisecond. App-level "does it exist?" checks both pass, but the <b>UNIQUE index</b> lets only one through.', line: 7, rows: { ...R, cu: [...R.cu, { c: ['12', 'Aman 2', 'AMAN@x.com'], id: 'dup', tone: 'red', tag: '!duplicate' }] }, ttag: { cu: '!ERROR 23505 unique violation' }, note: '+Constraints are race-proof. App checks are not.' },
      ],
    },
    {
      name: 'Denormalise for reads',
      steps: [
        { text: 'The order list needs totals. Summing order_items for every row on every request gets expensive at scale.', rows: R, on: ['oi'] },
        { text: 'Store a <b>derived column</b> <code>orders.total</code>, written in the same transaction as the items (or by a trigger). This is deliberate, controlled duplication.', tables: [T.cu, { ...T.or, cols: ['id PK', 'customer_id FK', 'status', 'total'] }, T.oi, T.di], rows: { ...R, or: [{ c: ['501', '7', 'PAID', '680'], id: 'o501t', tone: 'green', tag: '+derived' }] }, on: ['or'] },
        { text: '<code>unit_price</code> in order_items is also intentional: it\'s a <b>snapshot</b>, so a later price change doesn\'t rewrite history.', tables: [T.cu, { ...T.or, cols: ['id PK', 'customer_id FK', 'status', 'total'] }, T.oi, T.di], rows: { ...R, or: [{ c: ['501', '7', 'PAID', '680'], id: 'o501t' }], di: [{ c: ['42', 'Biryani', '320'], id: 'd42n', tone: 'amber', tag: '~price ↑' }, R.di[1]], oi: [{ ...R.oi[0], hl: true, tag: '+still 280' }, R.oi[1]] }, on: ['oi', 'di'] },
        { text: 'Flexible, rarely-filtered attributes (spice level, allergens) go in <b>JSONB</b>, with a GIN index if you filter on them. Core fields stay real columns.', tables: [{ ...T.di, cols: ['id PK', 'name', 'price', 'attrs JSONB'] }], rows: { di: [{ c: ['42', 'Biryani', '320', '{"spice":3,"veg":false}'], id: 'j1' }, { c: ['17', 'Dosa', '120', '{"spice":1,"veg":true,"gf":true}'], id: 'j2' }] }, on: ['di'], note: '^Rule: if you filter, join or constrain on it often, it should be a column.' },
      ],
    },
  ],
};
