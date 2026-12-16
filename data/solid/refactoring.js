export default {
  title: 'Code smells & refactoring',
  brain: `Refactoring is <b>renovating a house while people live in it</b>. You don't knock down every wall at once. You put up <b>scaffolding</b> (tests), change <b>one room at a time</b> (small steps), and check after each step that the water still runs (tests stay green). <b>Code smells</b> are the creaks and damp patches that tell you where to look: long functions, giant classes, duplicated rules, endless parameters, and switch statements on type. The behaviour stays the same. Only the structure improves.`,
  resume: `Legacy Node/Express services, migrating pollers to Lambda+SQS, and growing React dashboards are all places where you refactored incrementally. A common interview format hands you a messy function and says "refactor this and talk me through it". The method matters more than the end result.`,
  limits: [
    ['Common smells', 'Long function, large class, long parameter list, duplicated logic, switch on type, feature envy, shotgun surgery, primitive obsession, dead code'],
    ['Core refactorings', 'Extract Function/Class, Rename, Move, Introduce Parameter Object, Replace Conditional with Polymorphism, Inline'],
    ['Safety net', 'Tests first (characterization tests for legacy), type checker, small commits'],
    ['Large-scale', 'Strangler fig, branch by abstraction, feature flags, parallel run/shadow traffic'],
    ['Reference', 'Martin Fowler, "Refactoring" (2nd ed., JavaScript examples)'],
  ],
  concepts: [
    { h: 'Smell → refactoring', html: '<ul><li>Long function → Extract Function</li><li>Large class → Extract Class (SRP)</li><li>Switch on type → Strategy / polymorphism (OCP)</li><li>Long parameter list → Parameter Object</li><li>Primitive obsession (string ids, raw money) → Value Objects / branded types</li><li>Shotgun surgery → Move related logic together</li></ul>' },
    { h: 'Example: parameter object + value object', html: `<pre><code>// before
quote(amount: number, currency: string, city: string, express: boolean, …)
// after
quote(req: DeliveryRequest)        // one typed object
class Money { constructor(readonly paise: bigint, readonly ccy: 'INR') {} }</code></pre>` },
    { h: 'Characterization tests', html: '<p>For untested legacy code, record current outputs for representative inputs (snapshot or golden files) before changing anything.</p>' },
    { h: 'Boy-scout rule', html: '<p>Leave code a little better each time you touch it — small continuous refactors beat rare big cleanups.</p>' },
    { h: 'Strangler fig', html: '<p>Put a router/facade in front, send selected routes or tenants to the new implementation, expand gradually, retire the old system — the same path as your poller → Lambda+SQS migration.</p>' },
  ],
  use: [
    'Before adding a feature to messy code (make the change easy, then make the easy change)',
    'When reviews keep finding the same smells',
    'Migrating legacy systems incrementally',
  ],
  avoid: [
    'Refactoring without tests',
    'Mixing refactors with behaviour changes in one commit',
    'Big-bang rewrites of working systems',
  ],
  failures: [
    { w: 'Refactor introduced subtle bugs', why: 'No tests / steps too large.', fix: 'Characterization tests, tiny steps, CI each step.' },
    { w: 'Review impossible', why: 'Refactor + feature in one PR.', fix: 'Separate PRs/commits.' },
    { w: 'Rewrite never ships', why: 'Big bang on a moving target.', fix: 'Strangler fig with flags.' },
  ],
  qa: [
    { q: 'How do you refactor legacy code safely?', a: '<p>Add characterization tests to pin current behaviour, then make small behaviour-preserving changes (rename, extract, move, replace conditional with polymorphism), running tests and committing after each. Keep refactors separate from feature changes, and for large changes use the strangler fig pattern with feature flags.</p>' },
    { q: 'Name some code smells and how you\'d fix them.', a: '<p>Long functions (extract function), god classes (extract class by responsibility), switch on type (strategy/polymorphism), long parameter lists (parameter object), duplicated business rules (single source of truth), primitive obsession (value objects or branded types).</p>' },
    { q: 'Refactor or rewrite?', a: '<p>Almost always refactor incrementally — rewrites lose hidden behaviour and chase a moving target. If replacement is needed, do it as a strangler: route traffic gradually to the new implementation and delete the old code at the end.</p>' },
  ],
  pitch: `I refactor like renovating an occupied house. First I put up scaffolding with characterization tests that pin today's behaviour. Then I make tiny, behaviour-preserving steps, like extracting functions, introducing parameter and value objects, and replacing a type switch with a strategy map, keeping CI green and committing after each step. Refactors stay in separate commits from feature changes. For big changes I use the strangler fig instead of a rewrite, routing traffic gradually to new code behind flags, which is how I approached the poller-to-Lambda-and-SQS migration.`,
  related: ['srp', 'ocp', 'basics', 'architecture'],
  connects: [
    { s: 'srp', dir: 'out', how: 'Extract Class', why: 'Split god classes.' },
    { s: 'ocp', dir: 'out', how: 'Replace Conditional with Polymorphism', why: 'Kill type switches.' },
    { s: 'basics', dir: 'in', how: 'Rule of three, wrong abstractions', why: 'When to (not) abstract.' },
    { s: 'react/testing', dir: 'in', how: 'Behaviour tests survive refactors', why: 'Safety net.' },
    { s: 'node/tstypes', dir: 'in', how: 'Compiler-guided refactors, branded types', why: 'Types make renames safe.' },
    { s: 'reliability/chaos', dir: 'out', how: 'Shadow traffic / parallel runs', why: 'Verify replacements in production.' },
  ],
};
