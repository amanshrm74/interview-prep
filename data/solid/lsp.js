export default {
  title: 'Liskov Substitution Principle',
  brain: `If a recipe says "use any <b>milk</b>", then oat milk, cow's milk or almond milk should all work without the cook checking the carton. LSP says a <b>subtype must keep the promises of its parent</b>: it accepts the same inputs, returns what callers expect and doesn't throw surprises. If callers start writing <code>if (x instanceof Special)</code>, the substitution is broken. The classic trap is <b>"is-a" in English but not in behaviour</b>, like a Square extending Rectangle.`,
  resume: `Payment providers that "implement" refund but throw "not supported", and read-only repositories inheriting a save method, are real-world LSP breaks in Node/TS codebases. Expect the Rectangle/Square question, or "a subclass throws NotImplemented. What principle is violated?"`,
  limits: [
    ['Definition', 'Objects of a subtype must be usable wherever the base type is expected without altering correctness (Barbara Liskov, 1987)'],
    ['Rules', 'Preconditions no stronger; postconditions no weaker; invariants preserved; no new unexpected exceptions'],
    ['TypeScript', 'Structural typing checks shapes, not behaviour — LSP is about behaviour'],
    ['Smells', 'NotImplemented/UnsupportedOperation, instanceof checks in callers, overridden methods that do nothing'],
  ],
  concepts: [
    { h: 'Contracts, not shapes', html: '<p>A type checker confirms the methods exist; LSP asks whether they behave as callers expect: same accepted inputs, compatible outputs, same side-effect guarantees.</p>' },
    { h: 'Rectangle / Square', html: `<pre><code>class Rectangle { setWidth(w) {…}; setHeight(h) {…}; area() }
class Square extends Rectangle {
  setWidth(w) { this.w = this.h = w }   // breaks callers that
}                                         // set width then height
// fix: no inheritance — separate shapes with area()</code></pre>` },
    { h: 'Throwing is breaking', html: '<p>A subtype that throws for an operation the base promises is not substitutable. Split the interface so the capability is explicit.</p>' },
    { h: 'Prefer composition', html: '<p>Many LSP problems come from inheritance used for code reuse. Composition and small interfaces avoid fake "is-a" relationships.</p>' },
    { h: 'Test it', html: '<p>Write one contract test suite for the interface and run it against every implementation — failures reveal LSP breaks.</p>' },
  ],
  use: [
    'Designing interfaces with multiple implementations',
    'Contract tests shared across implementations',
    'Reviewing inheritance hierarchies',
  ],
  avoid: [
    'Inheritance purely for code reuse',
    'Subclasses that weaken guarantees or throw for base operations',
  ],
  failures: [
    { w: 'Crashes for one variant only', why: 'Subtype doesn\'t honour the contract.', fix: 'Split interfaces; contract tests.' },
    { w: 'instanceof checks spreading', why: 'Callers compensate for bad subtypes.', fix: 'Fix the hierarchy, not the callers.' },
    { w: 'Overrides that silently do nothing', why: 'Fake implementation.', fix: 'Don\'t implement capabilities you don\'t have.' },
  ],
  qa: [
    { q: 'Explain the Liskov Substitution Principle.', a: '<p>Subtypes must be substitutable for their base types without breaking the program: they accept at least the same inputs, give compatible outputs, preserve invariants and don\'t introduce unexpected exceptions. If callers need instanceof checks or a subclass throws "not supported", LSP is violated.</p>' },
    { q: 'Why is Square extends Rectangle a problem?', a: '<p>Rectangle promises width and height can be set independently. Square must keep them equal, so code that sets width then height gets a wrong area — Square isn\'t behaviourally substitutable. Model them as separate shapes implementing a common area() instead.</p>' },
    { q: 'How do you catch LSP violations?', a: '<p>Contract tests run against every implementation, reviewing for NotImplemented methods, empty overrides and instanceof checks in callers.</p>' },
  ],
  pitch: `Liskov means a subtype must keep its parent's promises, meaning the same accepted inputs, compatible outputs and no surprise exceptions, so callers never need to know which implementation they have. TypeScript only checks shapes, so LSP is about behaviour. A classic break is a cash-on-delivery provider implementing refund() and throwing "not supported". I fix it by splitting the contract into Chargeable and Refundable rather than adding instanceof checks to callers, and I run one contract test suite against every implementation.`,
  related: ['isp', 'ocp', 'basics', 'dip'],
  connects: [
    { s: 'isp', dir: 'out', how: 'Smaller interfaces avoid fake implementations', why: 'Honest capabilities.' },
    { s: 'ocp', dir: 'in', how: 'Extensions must be substitutable', why: 'Otherwise plugging in breaks things.' },
    { s: 'basics', dir: 'out', how: 'Composition over inheritance', why: 'Avoid false is-a.' },
    { s: 'node/tstypes', dir: 'in', how: 'Structural typing checks shape only', why: 'Behaviour needs tests.' },
    { s: 'react/testing', dir: 'out', how: 'Shared contract test suites', why: 'Verify every implementation.' },
  ],
};
