export default {
  title: 'Advanced TypeScript',
  brain: `Advanced types are <b>functions that run on types</b>. You feed in a type and get a new type out. A <b>mapped type</b> is a loop over keys ("for every field, make it optional"). A <b>conditional type</b> is an if/else ("if T is an array, give me its element"). <code>infer</code> lets you <b>pull a piece out</b> of a type, like the resolved value of a Promise. You write the shape <b>once</b> and derive the variations (create DTO, update DTO, API response) so they can never drift apart.`,
  resume: `Shared types between your React dashboards and Node APIs, typed API clients, and typed event payloads for SQS/EventBridge consumers all use these patterns. Interviewers ask "implement Partial or Pick yourself", "what does infer do?" and "how do you type a generic repository?"`,
  scene: {
    nodes: [
      { id: 'base', text: 'interface Order\n{ id, userId, items, total, status }', tone: 'blue', w: 2.6, pos: [-4.6, 0], size: 1.15, mpos: [0, -5] },
      { id: 'create', text: 'Omit<Order, "id" | "status">\n→ CreateOrderDto', tone: 'green', w: 2.4, pos: [1.6, -2.8], size: 0.95, mpos: [-1.2, -2.4] },
      { id: 'patch', text: 'Partial<Pick<Order, "items" | "status">>\n→ UpdateOrderDto', tone: 'green', w: 2.6, pos: [1.6, -0.9], size: 0.95, mpos: [1.2, -0.6] },
      { id: 'ro', text: 'Readonly<Order>\n→ OrderView', tone: 'green', w: 2, pos: [1.6, 1], size: 0.95, mpos: [-1.2, 1.2] },
      { id: 'ev', text: '{ [K in Status as `order.${K}`] … }\n→ event names', tone: 'purple', w: 2.6, pos: [1.6, 2.9], size: 0.95, mpos: [1.2, 3] },
    ],
    links: [['base', 'create'], ['base', 'patch'], ['base', 'ro'], ['base', 'ev']],
    scenarios: [
      {
        name: 'Derive, don\'t duplicate',
        steps: [
          { text: 'One source of truth: the <code>Order</code> type (often itself inferred from a zod schema or DB schema).', focus: ['base'] },
          { text: 'Utility types derive the variations: <code>Omit</code> for create DTOs, <code>Partial&lt;Pick&lt;…&gt;&gt;</code> for updates, <code>Readonly</code> for views.', flows: [{ from: 'base', to: 'create', kind: 'data' }, { from: 'base', to: 'patch', kind: 'data', at: 0.4 }, { from: 'base', to: 'ro', kind: 'data', at: 0.8 }] },
          { text: '<b>Key remapping + template literal types</b> generate names: <code>"order.created" | "order.paid" | …</code> for typed event handlers.', flows: [{ from: 'base', to: 'ev', kind: 'event' }] },
          { text: 'Add a field to <code>Order</code> → every derived type updates automatically, and the compiler shows every place that must change.', flows: [{ from: 'base', to: 'create', kind: 'res' }, { from: 'base', to: 'patch', kind: 'res' }, { from: 'base', to: 'ro', kind: 'res' }, { from: 'base', to: 'ev', kind: 'res' }] },
        ],
      },
    ],
  },
  limits: [
    ['Built-in utilities', 'Partial, Required, Readonly, Pick, Omit, Record, Exclude, Extract, NonNullable, ReturnType, Parameters, Awaited, NoInfer'],
    ['Mapped type', '<code>{ [K in keyof T]?: T[K] }</code>; modifiers <code>+/-readonly</code>, <code>+/-?</code>; remap with <code>as</code>'],
    ['Conditional type', '<code>T extends U ? X : Y</code>; distributes over unions when T is a naked type parameter'],
    ['infer', 'Captures part of a matched type: <code>T extends Promise&lt;infer R&gt; ? R : T</code>'],
    ['Cost', 'Very deep recursive types slow the compiler & editor (TS 7 helps, but keep types readable)'],
  ],
  concepts: [
    { h: 'keyof & indexed access', html: '<p><code>keyof Order</code> = union of keys; <code>Order["status"]</code> = that property\'s type; <code>typeof x</code> lifts a value into a type.</p>' },
    { h: 'Mapped types', html: '<p>Loop over keys: <code>type Partial&lt;T&gt; = { [K in keyof T]?: T[K] }</code>. With <code>as</code> you can rename or filter keys.</p>' },
    { h: 'Conditional types & infer', html: '<p><code>type ElementOf&lt;T&gt; = T extends (infer E)[] ? E : never</code>. Distribution over unions powers Exclude/Extract.</p>' },
    { h: 'Template literal types', html: '<p><code>`${Entity}.${Action}`</code> builds string unions — great for event names, routes, i18n keys.</p>' },
    { h: 'Generic constraints', html: '<p><code>function get&lt;T, K extends keyof T&gt;(o: T, k: K): T[K]</code> — the return type follows the key you pass.</p>' },
    { h: 'Variance & function types', html: '<p>Parameters are checked contravariantly under strictFunctionTypes; overloads vs generics; prefer one generic signature when it reads clearly.</p>' },
  ],
  use: [
    'Deriving DTOs and API types from one model',
    'Typed event buses, repositories, API clients',
    'Library code that must adapt to callers\' types',
  ],
  avoid: [
    'Type gymnastics nobody on the team can read',
    'Deep recursion that slows the editor',
    'Advanced types instead of a simple explicit interface',
  ],
  failures: [
    { w: 'DTOs drift from the model', why: 'Types copied by hand.', fix: 'Derive with Pick/Omit/Partial from one source.' },
    { w: 'Editor freezes', why: 'Huge recursive conditional types.', fix: 'Simplify, cache intermediate aliases, upgrade to TS 7.' },
    { w: 'Surprising union results', why: 'Distributive conditional types.', fix: 'Wrap in a tuple: <code>[T] extends [U]</code>.' },
  ],
  qa: [
    { q: 'Implement Partial and Pick.', a: '<p><code>type MyPartial&lt;T&gt; = { [K in keyof T]?: T[K] }</code> and <code>type MyPick&lt;T, K extends keyof T&gt; = { [P in K]: T[P] }</code>.</p>' },
    { q: 'What does infer do?', a: '<p>Inside a conditional type it declares a type variable captured from the matched structure. <code>type Unwrap&lt;T&gt; = T extends Promise&lt;infer R&gt; ? R : T</code> extracts what a promise resolves to (built in as Awaited).</p>' },
    { q: 'How would you type a generic repository?', a: '<p><code>interface Repo&lt;T extends { id: string }&gt; { get(id: T["id"]): Promise&lt;T | null&gt;; create(dto: Omit&lt;T, "id"&gt;): Promise&lt;T&gt;; update(id: T["id"], patch: Partial&lt;Omit&lt;T, "id"&gt;&gt;): Promise&lt;T&gt; }</code> — one implementation, typed per entity.</p>' },
  ],
  pitch: `I use advanced types mainly so there is one source of truth. A single model type derives everything else: create and update DTOs with Omit, Pick and Partial; event names with key remapping and template literal types; resolved values with Awaited, or infer in conditional types. Generic constraints like K extends keyof T keep APIs precise. When a field changes, the compiler points at every affected place. I keep it readable, though, because a clear interface beats a clever type nobody can maintain.`,
  related: ['tstypes', 'tsruntime', 'express'],
  connects: [
    { s: 'tstypes', dir: 'in', how: 'Builds on unions & generics', why: 'Foundation for type-level code.' },
    { s: 'tsruntime', dir: 'in', how: 'z.infer<typeof Schema> as the source', why: 'Runtime schema drives compile-time types.' },
    { s: 'aws/eventbridge', dir: 'out', how: 'Typed event detail per detail-type', why: 'Producers and consumers agree on payloads.' },
    { s: 'data/schema', dir: 'in', how: 'Generated row types (Prisma/Kysely/Drizzle)', why: 'Derive DTOs from the DB model.' },
    { icon: 'r-genericapplication', name: 'Shared API types', dir: 'both', how: 'Monorepo package used by React and Node', why: 'Front end breaks at compile time when the API changes.' },
  ],
  viz: [
    { nodes: [['t', null, 'Order', 0, 0.8, { tone: 'blue' }], ['k', null, 'keyof Order\n"id" | "total" | …', 3, 0, { tone: 'purple' }], ['i', null, 'Order["status"]', 3, 1.6, { tone: 'purple' }]], edges: [['t', 'k', 'res'], ['t', 'i', 'res']] },
    { nodes: [['t', null, 'T', 0, 0.8, { tone: 'blue' }], ['m', null, '{ [K in keyof T]?: T[K] }', 3.2, 0.8, { tone: 'green' }]], edges: [['t', 'm', 'data', 'for each key']] },
    { nodes: [['p', null, 'Promise<User>', 0, 0.8, { tone: 'blue' }], ['c', null, 'T extends Promise<infer R>\n? R : T', 3.2, 0.8, { tone: 'purple' }], ['u', null, 'User', 6, 0.8, { tone: 'green' }]], edges: [['p', 'c', 'data'], ['c', 'u', 'res']] },
    { nodes: [['e', null, '"order" | "user"', 0, 0, { tone: 'blue' }], ['a', null, '"created" | "deleted"', 0, 1.6, { tone: 'blue' }], ['r', null, '`${E}.${A}`', 3.4, 0.8, { tone: 'purple' }]], edges: [['e', 'r', 'data'], ['a', 'r', 'data']] },
    { nodes: [['g', null, 'get<T, K extends keyof T>', 0, 0.8, { tone: 'purple' }], ['r', null, 'returns T[K]', 3.6, 0.8, { tone: 'green' }]], edges: [['g', 'r', 'res']] },
    { nodes: [['a', null, '(x: Animal) => void', 0, 0.8, { tone: 'green' }], ['d', null, '(x: Dog) => void', 3.6, 0.8, { tone: 'blue' }]], edges: [['a', 'd', 'res', 'assignable ✓']], notes: [[1.8, 2, 'params are contravariant']] },
  ],
};
