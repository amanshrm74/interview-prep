export default {
  title: 'Versioning & API evolution',
  brain: `An API is a <b>wall socket</b> that thousands of appliances are already plugged into. You can add a new socket next to it (<b>additive change</b>), but you can't change the shape of the old one without breaking every appliance. When you truly need a new shape, you install a <b>new socket type</b> (v2), keep the old one working, put up a sign saying when it will be removed (<b>deprecation</b>), and watch who is still plugged in before you pull it out.`,
  resume: `Mobile apps can't be force-upgraded, and partner integrations (hospital systems at Digit88, mapping APIs at Sapient) move slowly. Expect "how do you change an API without breaking clients?" and "how do you retire v1?".`,
  limits: [
    ['Safe (additive) changes', 'New endpoints, new optional fields/params, new enum values only if clients tolerate unknowns'],
    ['Breaking changes', 'Removing/renaming fields, changing types or meaning, new required inputs, stricter validation'],
    ['Deprecation headers', '<code>Deprecation</code> (RFC 9745) + <code>Sunset</code> (RFC 8594) + a Link to docs'],
    ['Old mobile app versions', 'Often live for months; plan support windows accordingly'],
  ],
  concepts: [
    { h: 'Evolve first, version last', html: '<p>Most changes can be additive. Clients follow the <b>tolerant reader</b> rule: ignore unknown fields, don\'t fail on new enum values. Versioning is for genuinely breaking changes.</p>' },
    { h: 'Where the version lives', html: '<ul><li>URL: <code>/v2/orders</code>: explicit, easy routing and caching.</li><li>Header / media type: cleaner URLs, harder to test in a browser.</li><li>Date-based (Stripe style): pinned per account, server transforms responses.</li></ul>' },
    { h: 'Expand → migrate → contract', html: '<p>Add the new field alongside the old, ship clients that use it, measure traffic on the old one, then remove it. Same pattern as zero-downtime DB migrations.</p>' },
    { h: 'Contract testing', html: '<p>OpenAPI diff in CI flags breaking changes; consumer-driven contracts (Pact) prove real clients still work before deploy.</p>' },
  ],
  use: ['Public/partner APIs and mobile backends', 'Breaking domain changes (money format, identity model)', 'Long support windows'],
  avoid: ['Versioning internal APIs you deploy together (just change both)', 'A new version for every additive change', 'Running many versions with duplicated code paths'],
  failures: [
    { w: 'Old app versions crash after a deploy', why: 'A field was renamed or an enum value added that old clients can\'t parse.', fix: 'Additive changes, tolerant readers, contract tests against old client versions.' },
    { w: 'v1 can never be turned off', why: 'Nobody knows who still calls it.', fix: 'Per-client usage metrics, Deprecation/Sunset headers, direct outreach, brownouts before removal.' },
    { w: 'Versions diverge into separate codebases', why: 'v1 and v2 were forked.', fix: 'One core implementation; version adapters at the edge transform request/response.' },
  ],
  qa: [
    { q: 'How do you evolve an API without breaking clients?', a: '<p>Prefer additive changes and tolerant readers; never rename or remove fields in place. For a breaking change, expand (add the new shape), migrate clients, measure, then contract. OpenAPI diffs and contract tests in CI catch accidents.</p>' },
    { q: 'URL versioning vs header versioning?', a: '<p>URL versions are explicit and work with caches, gateways and browsers; header/media-type versions keep URLs stable but are harder to debug. For public APIs I default to URL major versions (<code>/v1</code>), with additive evolution within a version.</p>' },
    { q: 'How do you retire v1?', a: '<p>Announce, add Deprecation and Sunset headers, track usage per client key, contact the remaining callers, run short brownouts to surface forgotten integrations, then remove. Keep the old adapter thin so maintenance is cheap meanwhile.</p>' },
  ],
  pitch: `I evolve APIs additively first: new optional fields and endpoints, with clients written as tolerant readers. A breaking change gets a new major version, implemented as a thin adapter over one core, never a fork. I check OpenAPI diffs and consumer contracts in CI, deprecate with Deprecation and Sunset headers, track who still calls the old version, and only remove it once traffic is gone.`,
  related: ['rest', 'data/migrations', 'devops/testing'],
};
