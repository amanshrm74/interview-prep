export default {
  title: 'Interface Segregation Principle',
  brain: `A <b>TV remote with 80 buttons</b> confuses everyone, and if the "record" button's wiring changes, every remote gets recalled. ISP says <b>clients shouldn't depend on methods they don't use</b>. Give each client a <b>small remote</b> with just its buttons. A reporting job needs <code>findByDate</code>, not <code>delete</code>. A notifier needs <code>send</code>, not <code>configureSmtp</code>. Small, role-based interfaces make code easier to fake, test, secure and change.`,
  resume: `Fat repository interfaces and "UserService" classes with 30 methods passed everywhere are common in Node codebases. In React, components receiving a whole store or giant props objects are the same smell. Expect "what's ISP and how does it relate to TypeScript interfaces?"`,
  scene: {
    nodes: [
      { id: 'fat', text: 'interface OrderStore\nfind · findByDate · save · delete\narchive · export · migrate · …', tone: 'red', w: 2.6, pos: [-3.8, 0], size: 1.1, mpos: [0, -7] },
      { id: 'rep', text: 'ReportJob', tone: 'blue', w: 1.3, pos: [1.4, -2.6], size: 0.95, mpos: [-2.2, -3.6] },
      { id: 'chk', text: 'Checkout', tone: 'blue', w: 1.3, pos: [1.4, 0], size: 0.95, mpos: [0, -3.6] },
      { id: 'adm', text: 'AdminTools', tone: 'blue', w: 1.3, pos: [1.4, 2.6], size: 0.95, mpos: [2.2, -3.6] },
      { id: 'r1', text: 'OrderReader\nfindByDate()', tone: 'green', w: 1.5, pos: [5, -2.6], size: 0.9, mpos: [-2.2, 0] },
      { id: 'r2', text: 'OrderWriter\nsave()', tone: 'green', w: 1.4, pos: [5, 0], size: 0.9, mpos: [0, 0.6] },
      { id: 'r3', text: 'OrderAdmin\narchive() · delete()', tone: 'green', w: 1.7, pos: [5, 2.6], size: 0.9, mpos: [2.2, 0] },
    ],
    links: [['fat', 'rep', { dashed: true }], ['fat', 'chk', { dashed: true }], ['fat', 'adm', { dashed: true }], ['rep', 'r1'], ['chk', 'r2'], ['adm', 'r3']],
    scenarios: [
      {
        name: 'Fat interface',
        steps: [
          { text: 'Every client depends on the 14-method <code>OrderStore</code>, even if it uses one method.', flows: [{ from: 'fat', to: 'rep', kind: 'fail' }, { from: 'fat', to: 'chk', kind: 'fail' }, { from: 'fat', to: 'adm', kind: 'fail' }] },
          { text: 'Testing ReportJob means faking 14 methods. A change to <code>migrate()</code>\'s signature forces recompiles and reviews of checkout code. And the report job technically holds a <code>delete()</code>.', badges: { rep: '!14 fakes', fat: '!blast radius' }, focus: ['fat'] },
        ],
      },
      {
        name: 'Role interfaces',
        steps: [
          { text: 'Split by <b>client need</b>: OrderReader, OrderWriter, OrderAdmin. One concrete repository can still implement all three.', flows: [{ from: 'rep', to: 'r1', kind: 'res' }, { from: 'chk', to: 'r2', kind: 'res' }, { from: 'adm', to: 'r3', kind: 'res' }] },
          { text: 'Each client declares exactly what it needs — tests fake one method; the report job can\'t delete anything; changes to admin methods don\'t touch checkout.', badges: { r1: 'least privilege' }, focus: ['r1', 'r2', 'r3'] },
        ],
      },
    ],
  },
  limits: [
    ['Definition', 'No client should be forced to depend on methods it does not use'],
    ['TypeScript tools', 'Small interfaces, Pick&lt;T, K&gt;, intersection types; a class can implement several interfaces'],
    ['Related', 'LSP (no fake implementations), DIP (abstractions owned by the client), least privilege'],
    ['Frontend analogue', 'Pass components the props they need, not whole objects/stores'],
  ],
  concepts: [
    { h: 'Role interfaces', html: '<p>Design interfaces from the caller\'s perspective ("what do I need?"), not the implementer\'s ("what can I do?").</p>' },
    { h: 'In TypeScript', html: `<pre><code>interface OrderReader { findByDate(d: Date): Promise&lt;Order[]&gt; }
interface OrderWriter { save(o: Order): Promise&lt;Order&gt; }

class PgOrderRepository implements OrderReader, OrderWriter { … }

class ReportJob {
  constructor(private orders: OrderReader) {}   // can't save/delete
}</code></pre>` },
    { h: 'Easier testing', html: '<p>A fake with one method is a two-line object literal; no mocking frameworks needed.</p>' },
    { h: 'Security angle', html: '<p>Narrow interfaces mirror least privilege: pair them with narrow IAM roles/DB users per service.</p>' },
    { h: 'Not too far', html: '<p>One method per interface everywhere is fragmentation; group methods that the same clients use together.</p>' },
  ],
  use: [
    'Repositories and service clients used by many callers',
    'Shared libraries and SDK wrappers',
    'Anywhere tests need fakes',
  ],
  avoid: [
    'God interfaces passed around "for convenience"',
    'Hundreds of single-method interfaces with no clear roles',
  ],
  failures: [
    { w: 'Huge mocks in tests', why: 'Clients depend on fat interfaces.', fix: 'Role interfaces per client.' },
    { w: 'Unrelated code recompiled/reviewed on changes', why: 'Shared fat contract.', fix: 'Segregate by client.' },
    { w: 'Implementations throwing NotImplemented', why: 'Forced to implement unused methods.', fix: 'Split; see LSP.' },
  ],
  qa: [
    { q: 'Explain the Interface Segregation Principle.', a: '<p>Clients shouldn\'t be forced to depend on methods they don\'t use. Prefer several small, client-specific interfaces over one large general-purpose one; a single class can implement several of them.</p>' },
    { q: 'How does ISP relate to LSP and testing?', a: '<p>Fat interfaces force implementations to stub methods they can\'t support (LSP breaks) and force tests to fake many irrelevant methods. Small role interfaces make honest implementations and tiny fakes.</p>' },
    { q: 'Give an ISP example from TypeScript.', a: '<p>Instead of passing a full UserService to an email job, declare <code>interface UserEmailLookup { emailOf(id: string): Promise&lt;string&gt; }</code>. The job depends only on that, tests fake it with one line, and changes to user admin methods never affect it.</p>' },
  ],
  pitch: `Interface Segregation means clients depend only on what they use. Rather than passing a fourteen-method OrderStore everywhere, I define role interfaces from the caller's point of view, like OrderReader, OrderWriter and OrderAdmin. One Postgres repository can still implement all three. The report job then can't delete anything, its test fake is a two-line object, and admin changes don't ripple into checkout. It pairs with least privilege in IAM and with honest implementations under Liskov.`,
  related: ['lsp', 'dip', 'srp', 'architecture'],
  connects: [
    { s: 'lsp', dir: 'out', how: 'No forced fake methods', why: 'Substitutable implementations.' },
    { s: 'dip', dir: 'out', how: 'Clients own small abstractions', why: 'Inject exactly what\'s needed.' },
    { s: 'architecture', dir: 'out', how: 'Ports sized per use case', why: 'Clean boundaries.' },
    { s: 'node/tsadvanced', dir: 'in', how: 'Pick, intersections, multiple implements', why: 'TypeScript tools for it.' },
    { s: 'react/patterns', dir: 'out', how: 'Minimal props instead of whole objects', why: 'Same idea in components.' },
  ],
  viz: [
    { nodes: [['f', null, '14-method interface', 0, 0.8, { tone: 'red' }], ['c', null, 'client uses 1', 3.2, 0.8, { tone: 'blue' }]], edges: [['f', 'c', 'fail', 'depends on 14']] },
    { nodes: [['c', null, 'PgOrderRepository', 0, 0.8, { tone: 'purple' }], ['r', null, 'OrderReader', 3, 0, { tone: 'green' }], ['w', null, 'OrderWriter', 3, 1.6, { tone: 'green' }]], edges: [['c', 'r', 'res', 'implements'], ['c', 'w', 'res', 'implements']] },
    { nodes: [['t', null, 'test', 0, 0.8, { tone: 'grey' }], ['f', null, '{ findByDate: async () => [] }', 3.2, 0.8, { tone: 'green' }]], edges: [['t', 'f', 'req']] },
    { nodes: [['j', null, 'ReportJob', 0, 0.8, { tone: 'blue' }], ['i', 'r-iamrole', 'read-only role', 3, 0.8]], edges: [['j', 'i', 'req']] },
    { nodes: [['a', null, 'one method per interface ✗', 0, 0.3, { tone: 'red' }], ['b', null, 'grouped by client role ✓', 0, 1.5, { tone: 'green' }]] },
  ],
};
