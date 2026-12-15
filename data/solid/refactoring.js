export default {
  title: 'Code smells & refactoring',
  brain: `Refactoring is <b>renovating a house while people live in it</b>. You don't knock down every wall at once. You put up <b>scaffolding</b> (tests), change <b>one room at a time</b> (small steps), and check after each step that the water still runs (tests stay green). <b>Code smells</b> are the creaks and damp patches that tell you where to look: long functions, giant classes, duplicated rules, endless parameters, and switch statements on type. The behaviour stays the same. Only the structure improves.`,
  resume: `Legacy Node/Express services, migrating pollers to Lambda+SQS, and growing React dashboards are all places where you refactored incrementally. A common interview format hands you a messy function and says "refactor this and talk me through it". The method matters more than the end result.`,
  scene: {
    nodes: [
      { id: 'legacy', text: 'processOrder()\n320 lines · 9 params\nswitch on type · copy-paste', tone: 'red', w: 2.5, pos: [-4.6, 0], size: 1.1, mpos: [0, -7.4] },
      { id: 'tests', text: 'characterization tests\n(pin current behaviour)', tone: 'amber', w: 2.2, pos: [-1, -2.4], size: 0.95, mpos: [0, -4.6] },
      { id: 'steps', text: 'small steps\nextract · rename · move', tone: 'blue', w: 1.9, pos: [-1, 2.4], size: 0.95, mpos: [0, -2.2] },
      { id: 'clean', text: 'PlaceOrder + strategies\n+ value objects', tone: 'green', w: 2.2, pos: [2.8, 0], size: 1.05, mpos: [0, 0.6] },
      { id: 'ci', icon: 'codepipeline', label: 'CI green after each step', pos: [5.8, 0], mpos: [0, 3.4] },
    ],
    links: [['legacy', 'tests'], ['tests', 'steps'], ['steps', 'clean'], ['clean', 'ci']],
    scenarios: [
      {
        name: 'Safe refactor',
        steps: [
          { text: 'Before changing anything, write <b>characterization tests</b> that capture what the code does today (even odd behaviour).', flows: [{ from: 'legacy', to: 'tests', kind: 'data' }] },
          { text: 'Refactor in <b>tiny, behaviour-preserving steps</b>: rename variables, extract functions, introduce a parameter object, replace the switch with a strategy map.', flows: [{ from: 'tests', to: 'steps', kind: 'res' }] },
          { text: 'Run tests (and commit) after each step. If one fails, the last step is small enough to see why — or revert.', flows: [{ from: 'steps', to: 'clean', kind: 'res' }, { from: 'clean', to: 'ci', kind: 'res', label: 'green', at: 0.8 }] },
          { text: 'Separate refactoring commits from behaviour changes — reviewers can verify each kind easily.', badges: { ci: 'reviewable' }, focus: ['ci'] },
        ],
      },
      {
        name: 'Big-bang rewrite',
        steps: [
          { text: 'Alternative: rewrite the module from scratch over 3 months on a branch.', flows: [{ from: 'legacy', to: 'clean', kind: 'fail', label: 'rewrite', bend: 1.2 }] },
          { text: 'Meanwhile the old code keeps changing; hidden behaviours are lost; the merge is painful and risky.', badges: { clean: '!drift & regressions' }, focus: ['clean'] },
          { text: 'Prefer the <b>strangler fig</b>: route new paths to new code behind a flag/router, migrate piece by piece, delete the old code last.', flows: [{ from: 'legacy', to: 'tests', kind: 'res', label: 'incremental' }] },
        ],
      },
    ],
  },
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
  viz: [
    { nodes: [['l', null, 'long function', 0, 0, { tone: 'red' }], ['s', null, 'switch on type', 0, 1.1, { tone: 'red' }], ['p', null, '9 params', 0, 2.2, { tone: 'red' }], ['e', null, 'extract fn', 3.2, 0, { tone: 'green' }], ['st', null, 'strategy map', 3.2, 1.1, { tone: 'green' }], ['po', null, 'parameter object', 3.2, 2.2, { tone: 'green' }]], edges: [['l', 'e', 'res'], ['s', 'st', 'res'], ['p', 'po', 'res']] },
    { nodes: [['a', null, 'quote(5 primitives)', 0, 0.8, { tone: 'red' }], ['b', null, 'quote(DeliveryRequest)', 3.4, 0.8, { tone: 'green' }]], edges: [['a', 'b', 'res']] },
    { nodes: [['l', null, 'legacy code', 0, 0.8, { tone: 'grey' }], ['t', null, 'pin outputs', 3, 0.8, { tone: 'amber' }]], edges: [['l', 't', 'data', 'record']] },
    { nodes: [['t', null, 'touch file', 0, 0.8, { tone: 'blue' }], ['b', null, 'leave it better', 3, 0.8, { tone: 'green' }]], edges: [['t', 'b', 'res']] },
    { nodes: [['r', null, 'router / flag', 0, 0.8, { tone: 'amber' }], ['o', null, 'old system', 3, 0, { tone: 'grey' }], ['n', null, 'new system', 3, 1.6, { tone: 'green' }]], edges: [['r', 'o', 'req', '90%'], ['r', 'n', 'req', '10% → 100%']] },
  ],
};
