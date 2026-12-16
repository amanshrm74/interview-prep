// Advanced TypeScript as type transforms: one source type flows through utility "functions" into derived types.
const ORDER = { id: 'o', name: 'Order', props: ['id: string', 'userId: string', 'items: Item[]', 'total: number', 'status: Status'], tone: 'blue' };
export default {
  engine: 'types',
  card: {
    emoji: '🏭',
    hook: 'Advanced types are functions that run on types: feed a type in, get a new type out.',
    facts: [
      '<b>Mapped</b> = loop over keys (<code>{ [K in keyof T]?: T[K] }</code>). <b>Conditional</b> = if/else (<code>T extends U ? X : Y</code>). <b>infer</b> = pull a part out.',
      'Know the built-ins: <code>Partial, Required, Readonly, Pick, Omit, Record, ReturnType, Awaited, NonNullable</code>.',
      'Derive types from <b>one source of truth</b> (a schema or a const), so adding a field updates everything.',
    ],
    trap: 'Writing parallel hand-made DTO interfaces that drift apart from the real model.',
  },
  scenarios: [
    {
      name: 'Derive, don\'t duplicate',
      code: `interface Order { id: string; userId: string; items: Item[]; total: number; status: Status }

type CreateOrderDto = Omit<Order, 'id' | 'status'>;
type UpdateOrderDto = Partial<Pick<Order, 'items' | 'status'>>;
type OrderView      = Readonly<Order>;

// how Partial works: a mapped type
type MyPartial<T> = { [K in keyof T]?: T[K] };`,
      steps: [
        { text: 'One source of truth: the <code>Order</code> type.', line: 1, cards: [ORDER], on: ['o'] },
        { text: '<code>Omit</code> removes keys, which gives the create DTO: the client may not send <code>id</code> or <code>status</code>.', line: 3, cards: [ORDER, { id: 'c', name: 'CreateOrderDto', props: ['userId: string', 'items: Item[]', 'total: number'], tone: 'green', via: "Omit<Order, 'id' | 'status'>" }], on: ['c'], hl: { o: ['userId', 'items', 'total'] } },
        { text: '<code>Pick</code> keeps some keys, and <code>Partial</code> makes them optional. That\'s the PATCH body.', line: 4, '+cards': [{ id: 'u', name: 'UpdateOrderDto', props: ['items?: Item[]', 'status?: Status'], tone: 'green', via: "Partial<Pick<Order, …>>" }], on: ['u'], hl: { o: ['items', 'status'] } },
        { text: 'Under the hood, <code>Partial</code> is just a <b>mapped type</b>: a loop over <code>keyof T</code> that adds <code>?</code> to each key.', line: 8, cards: [ORDER, { id: 'm', name: 'MyPartial<Order>', props: ['id?: string', 'userId?: string', 'items?: Item[]', 'total?: number', 'status?: Status'], tone: 'purple', via: '[K in keyof T]?: T[K]' }], on: ['m'], hl: { m: ['id', 'userId', 'items', 'total', 'status'] } },
        { text: 'Add <code>currency</code> to <code>Order</code>, and every derived type updates by itself. The compiler then points at every place that must handle it.', line: 1, cards: [{ ...ORDER, props: [...ORDER.props, 'currency: "INR" | "USD"'], tag: '+added' }, { id: 'c', name: 'CreateOrderDto', props: ['userId: string', 'items: Item[]', 'total: number', 'currency: "INR" | "USD"'], tone: 'green', via: 'Omit<…>' }], on: [], hl: { o: ['currency'], c: ['currency'] }, note: '+No drift: change one type, the rest follow.' },
      ],
    },
    {
      name: 'Conditional & infer',
      code: `type ElementOf<T> = T extends (infer E)[] ? E : never;
type A = ElementOf<Order[]>;            // Order

type Resolved<T> = T extends Promise<infer R> ? R : T;   // ≈ Awaited
type Row = Resolved<ReturnType<typeof getOrder>>;       // Order | null

type Status = 'created' | 'paid' | 'shipped';
type EventName = \`order.\${Status}\`;     // 'order.created' | 'order.paid' | …`,
      steps: [
        { text: 'A <b>conditional type</b> is an if/else on types, and <code>infer E</code> captures a piece of the matched type: here, the array\'s element.', line: '1-2', cards: [{ id: 'in', name: 'Order[]', props: ['(infer E)[]  → E = Order'], tone: 'blue' }, { id: 'out', name: 'ElementOf<Order[]>', props: ['= Order'], tone: 'green', via: 'T extends (infer E)[] ? E : never' }], on: ['out'] },
        { text: 'Same trick to unwrap a promise from a function\'s return type, so you never retype what a function already tells you.', line: '4-5', cards: [{ id: 'fn', name: 'typeof getOrder', props: ['(id: string) => Promise<Order | null>'], tone: 'blue' }, { id: 'rt', name: 'ReturnType<…>', props: ['Promise<Order | null>'], tone: 'purple', via: 'ReturnType' }, { id: 'rs', name: 'Row', props: ['Order | null'], tone: 'green', via: 'Resolved / Awaited' }], on: ['rs'] },
        { text: '<b>Template literal types</b> build string unions, giving typed event names, route keys and i18n keys.', line: '7-8', cards: [{ id: 's', name: 'Status', props: ["'created'", "'paid'", "'shipped'"], tone: 'blue' }, { id: 'e', name: 'EventName', props: ["'order.created'", "'order.paid'", "'order.shipped'"], tone: 'green', via: '`order.${Status}`' }], on: ['e'], note: '^Conditional types distribute over unions: each member is checked on its own.' },
      ],
    },
  ],
};
