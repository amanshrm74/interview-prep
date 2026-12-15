export default {
  title: 'Open/Closed Principle',
  brain: `A <b>power strip</b> is closed for modification (you don't rewire it) but open for extension (you plug in a new device). OCP says the same about code. Adding a new payment method, notification channel or document type should mean <b>plugging in a new class</b>, not editing a growing <code>switch</code> statement that every other feature depends on. The trick is to find the <b>socket</b>, the stable abstraction, where variation will happen.`,
  resume: `Notification engines are the textbook case: email today, SMS and push tomorrow, WhatsApp next quarter. Your loan pipeline also kept adding new document types. Interviewers show a <code>switch(type)</code> that keeps growing and ask how to apply OCP.`,
  scene: {
    nodes: [
      { id: 'svc', text: 'NotificationService\nsend(user, event)', tone: 'purple', w: 2, pos: [-4.4, 0], size: 1.1, mpos: [0, -7.4] },
      { id: 'sw', text: 'switch (channel) {\n email … sms … push …\n}', tone: 'red', w: 2.1, pos: [-4.4, 2.8], size: 0.95, mpos: [0, -4.6] },
      { id: 'port', text: 'interface Channel\nsend(msg): Promise<void>', tone: 'amber', w: 2.3, pos: [-0.6, 0], size: 1.05, mpos: [0, -1.8] },
      { id: 'email', icon: 'ses', label: 'EmailChannel', pos: [2.6, -2.8], mpos: [-2.3, 1.2] },
      { id: 'sms', icon: 'sns', label: 'SmsChannel', pos: [4.4, 0], mpos: [0, 1.6] },
      { id: 'wa', icon: 'r-mobileclient', label: 'WhatsAppChannel (new)', pos: [2.6, 2.8], mpos: [2.3, 1.2] },
    ],
    links: [['svc', 'sw', { dashed: true }], ['svc', 'port'], ['port', 'email'], ['port', 'sms'], ['port', 'wa']],
    scenarios: [
      {
        name: 'Growing switch',
        steps: [
          { text: 'Each channel is a <code>case</code> inside NotificationService.', flows: [{ from: 'svc', to: 'sw' }] },
          { text: 'Adding WhatsApp means editing this core class (and the retry logic, the logging, the tests) — risking email and SMS, which already work.', flows: [{ from: 'sw', to: 'svc', kind: 'fail', label: 'edit core' }], badges: { sw: '!touched every time' } },
          { text: 'The same switch appears in three other places (preferences, templates, billing) — shotgun surgery.', badges: { svc: '!5 files per channel' }, focus: ['sw'] },
        ],
      },
      {
        name: 'Plug in',
        steps: [
          { text: 'Define a stable <b>Channel</b> interface. The service depends only on it, and gets channels from a registry.', flows: [{ from: 'svc', to: 'port', kind: 'req' }] },
          { text: 'Email and SMS are classes implementing Channel.', flows: [{ from: 'port', to: 'email', kind: 'req' }, { from: 'port', to: 'sms', kind: 'req' }] },
          { text: 'WhatsApp = <b>one new class + one registration line</b>. NotificationService isn\'t touched; existing tests keep passing.', flows: [{ from: 'port', to: 'wa', kind: 'res', label: 'new class' }], badges: { wa: 'extension' } },
        ],
      },
    ],
  },
  limits: [
    ['Definition', 'Open for extension, closed for modification (Meyer; popularised by Martin)'],
    ['Mechanisms', 'Interfaces + polymorphism, strategy maps, plugins, events, configuration'],
    ['Related patterns', 'Strategy, Decorator, Template Method, Observer, Chain of Responsibility'],
    ['Balance', 'Add the abstraction when variation is real (second or third case), not speculatively'],
  ],
  concepts: [
    { h: 'Find the axis of change', html: '<p>OCP only helps where things actually vary: channels, payment providers, document types, pricing rules. Put an abstraction exactly there.</p>' },
    { h: 'Before', html: `<pre><code>async send(ch: string, msg: Msg) {
  switch (ch) {
    case 'email': await ses.send(…); break
    case 'sms':   await sns.publish(…); break
    // every new channel edits this method
  }
}</code></pre>` },
    { h: 'After', html: `<pre><code>interface Channel { name: string; send(m: Msg): Promise&lt;void&gt; }

class NotificationService {
  constructor(private channels: Map&lt;string, Channel&gt;) {}
  send(ch: string, m: Msg) {
    const c = this.channels.get(ch)
    if (!c) throw new UnknownChannel(ch)
    return c.send(m)
  }
}
// new channel: class WhatsAppChannel implements Channel {…}</code></pre>` },
    { h: 'Not just classes', html: '<p>In TypeScript a map of functions, a plugin array, or Express middleware achieve the same: extend by adding, not editing.</p>' },
    { h: 'Closed ≠ frozen', html: '<p>You still fix bugs and refactor. OCP is about not modifying stable, tested core code to add new variants.</p>' },
  ],
  use: [
    'Channels, providers, document types, pricing rules',
    'Plugin-style systems and middleware chains',
    'Libraries used by many teams',
  ],
  avoid: [
    'Abstracting before you have a second variant',
    'Deep inheritance trees as the extension mechanism',
  ],
  failures: [
    { w: 'Every feature edits the same switch', why: 'Variation not abstracted.', fix: 'Interface + registry (Strategy).' },
    { w: 'Indirection everywhere, little benefit', why: 'Speculative abstractions.', fix: 'YAGNI — wait for real variation.' },
    { w: 'New variant breaks old ones', why: 'Shared mutable logic.', fix: 'Isolate per-variant behaviour in its own class.' },
  ],
  qa: [
    { q: 'Explain the Open/Closed Principle.', a: '<p>Software entities should be open for extension but closed for modification: you add behaviour by adding new code (a new class implementing an interface, a new plugin) rather than editing stable, tested code like a growing switch statement.</p>' },
    { q: 'How would you refactor a growing switch on payment type?', a: '<p>Introduce a PaymentProvider interface, move each case into its own class, register implementations in a map (or DI container), and have the service look up by type. New providers become new classes; the service stays untouched. That\'s the Strategy pattern applied for OCP.</p>' },
    { q: "Doesn't OCP lead to over-engineering?", a: '<p>It can if applied speculatively. Apply it where variation is real or clearly coming — usually when the second or third variant appears — and keep the extension point simple (a map of strategies, an interface), not a plugin framework.</p>' },
  ],
  pitch: `Open/Closed means I add behaviour by adding code, not by editing stable code. A notification service with a growing switch over email, SMS and push forces every new channel through the core class and its tests. Instead I define a Channel interface, implement each channel as its own class and register them in a map, so WhatsApp becomes one new class plus one registration line. I only introduce the abstraction where variation is real, usually by the second or third case.`,
  related: ['srp', 'behavioral', 'lsp', 'basics'],
  connects: [
    { s: 'behavioral', dir: 'out', how: 'Strategy pattern', why: 'The usual way to achieve OCP.' },
    { s: 'structural', dir: 'out', how: 'Decorator adds behaviour without edits', why: 'Wrap instead of modify.' },
    { s: 'lsp', dir: 'out', how: 'New implementations must honour the contract', why: 'Otherwise extension breaks callers.' },
    { s: 'node/express', dir: 'in', how: 'Middleware = extension by adding', why: 'OCP in a framework you use daily.' },
    { s: 'aws/eventbridge', dir: 'out', how: 'New consumers subscribe to events', why: 'OCP across services.' },
  ],
  viz: [
    { nodes: [['s', null, 'switch(type)\n+1 case per feature', 0, 0.8, { tone: 'red' }], ['i', null, 'interface +\nnew class per feature', 3.4, 0.8, { tone: 'green' }]], edges: [['s', 'i', 'res', 'refactor']] },
    { nodes: [['svc', null, 'Service', 0, 0.8, { tone: 'purple' }], ['p', null, 'Channel', 2.6, 0.8, { tone: 'amber' }], ['e', null, 'Email', 5, 0, { tone: 'blue' }], ['w', null, 'WhatsApp (new)', 5, 1.6, { tone: 'green' }]], edges: [['svc', 'p', 'req'], ['p', 'e', 'req'], ['p', 'w', 'req']] },
    { nodes: [['m', null, 'Map<string, Channel>', 0, 0.8, { tone: 'amber' }], ['r', null, 'register("wa", new WhatsApp())', 3.6, 0.8, { tone: 'green' }]], edges: [['r', 'm', 'data']] },
    { nodes: [['a', null, 'mw1', 0, 0.8, { tone: 'grey' }], ['b', null, 'mw2', 1.8, 0.8, { tone: 'grey' }], ['c', null, 'new mw', 3.6, 0.8, { tone: 'green' }]], edges: [['a', 'b', 'req'], ['b', 'c', 'req']] },
    { nodes: [['f', null, 'fix bugs ✓\nrefactor ✓', 0, 0.8, { tone: 'green' }], ['x', null, 'edit core per variant ✗', 3.4, 0.8, { tone: 'red' }]] },
  ],
};
