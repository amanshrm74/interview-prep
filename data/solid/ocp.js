export default {
  title: 'Open/Closed Principle',
  brain: `A <b>power strip</b> is closed for modification (you don't rewire it) but open for extension (you plug in a new device). OCP says the same about code. Adding a new payment method, notification channel or document type should mean <b>plugging in a new class</b>, not editing a growing <code>switch</code> statement that every other feature depends on. The trick is to find the <b>socket</b>, the stable abstraction, where variation will happen.`,
  resume: `Notification engines are the textbook case: email today, SMS and push tomorrow, WhatsApp next quarter. Your loan pipeline also kept adding new document types. Interviewers show a <code>switch(type)</code> that keeps growing and ask how to apply OCP.`,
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
};
