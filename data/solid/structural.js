export default {
  title: 'Structural patterns',
  brain: `Structural patterns are <b>plugs and wrappers</b>.<br>An <b>Adapter</b> is a travel plug converter. A vendor's odd API is made to fit your interface.<br>A <b>Facade</b> is a hotel concierge. One simple desk hides ten departments.<br>A <b>Decorator</b> is gift wrapping. Same box, extra behaviour around it (logging, retry, caching), and you can wrap again.<br>A <b>Proxy</b> is a receptionist standing in for the boss. Same interface, but it controls access: caching, auth, lazy loading, rate limits, or a circuit breaker.`,
  resume: `You've wrapped third-party SDKs (payment, OCR, LLM providers) with adapters, built service layers that act as facades over several AWS calls, and added retry/caching/logging around clients, which is decorators and proxies. Interviewers often ask "Adapter vs Facade vs Decorator vs Proxy, what's the difference?"`,
  limits: [
    ['Adapter', 'Converts one interface into another the client expects'],
    ['Facade', 'Simplified interface over a subsystem (new, simpler API)'],
    ['Decorator', 'Same interface, adds behaviour; stackable'],
    ['Proxy', 'Same interface, controls access (cache, auth, lazy, remote, breaker)'],
    ['Composite', 'Tree of objects treated uniformly (menus, org charts, UI trees)'],
  ],
  concepts: [
    { h: 'Adapter (anti-corruption)', html: `<pre><code>class TextractExtractor implements Extractor {
  constructor(private client: TextractClient) {}
  async extract(doc: Doc): Promise&lt;Fields&gt; {
    const out = await this.client.send(new AnalyzeDocumentCommand(…))
    return toFields(out.Blocks)   // vendor shape → our shape
  }
}</code></pre>` },
    { h: 'Decorator', html: `<pre><code>const withCache = (x: Extractor, cache: Cache): Extractor =&gt; ({
  extract: async (d) =&gt; (await cache.get(d.hash))
    ?? cache.set(d.hash, await x.extract(d))
})</code></pre>` },
    { h: 'Proxy vs Decorator', html: '<p>Structurally similar (same interface, wraps an object). Intent differs: decorator adds features; proxy controls access or location (lazy load, remote call, permission check, circuit breaker).</p>' },
    { h: 'Facade', html: '<p>Offers a smaller, task-oriented API over many components (service layer, SDK wrapper). Doesn\'t prevent direct access for advanced cases.</p>' },
    { h: 'Where you already use them', html: '<p>Express middleware wrapping handlers (decorator-like), HTTP clients with interceptors, React higher-order components, API Gateway (proxy/facade), BFF layers (facade).</p>' },
  ],
  use: [
    'Adapter: every third-party SDK/vendor API',
    'Decorator: cross-cutting concerns (retry, cache, metrics, logging)',
    'Proxy: breakers, auth checks, lazy loading, rate limiting',
    'Facade: simplify multi-step subsystems for callers',
  ],
  avoid: [
    'Letting vendor types leak through your domain',
    'God facades that become the whole application',
    'Deep wrapper stacks nobody can debug (keep them few and named)',
  ],
  failures: [
    { w: 'Vendor switch touches 50 files', why: 'No adapter; SDK types everywhere.', fix: 'Adapter + own interface.' },
    { w: 'Retry/log code copy-pasted', why: 'Cross-cutting logic inline.', fix: 'Decorators.' },
    { w: 'Facade with 80 methods', why: 'Everything routed through one class.', fix: 'Several task-focused facades.' },
  ],
  qa: [
    { q: 'Adapter vs Facade vs Decorator vs Proxy?', a: '<p>Adapter changes an interface to match what the client expects. Facade provides a new simpler interface over a complex subsystem. Decorator keeps the same interface and adds behaviour. Proxy keeps the same interface and controls access (caching, auth, laziness, remote calls, circuit breaking).</p>' },
    { q: 'Where have you used the Adapter pattern?', a: '<p>Wrapping vendor SDKs — OCR, LLM and payment providers — behind our own interfaces, translating their data shapes into domain types, so switching providers or faking them in tests doesn\'t touch business logic.</p>' },
    { q: 'When would you use a Facade?', a: '<p>When callers need a simple, task-oriented entry point into a complex subsystem — e.g. a DocumentService.upload() that hides S3, workflow start, DB writes and events — so controllers stay thin and the subsystem can change behind it.</p>' },
  ],
  pitch: `Structural patterns are plugs and wrappers. Every vendor SDK, whether OCR, LLM or payments, sits behind an adapter that implements our interface and translates shapes, so vendor types never leak into business code. Cross-cutting concerns like retry, caching and metrics are decorators with the same interface, stacked at the composition root. Access control, like a circuit breaker or an auth check, is a proxy. Multi-step subsystems such as "upload a document" get a facade with a small task-focused API.`,
  related: ['dip', 'basics', 'behavioral', 'architecture'],
  connects: [
    { s: 'dip', dir: 'in', how: 'Adapters implement business-owned ports', why: 'Inversion in practice.' },
    { s: 'basics', dir: 'in', how: 'Composition over inheritance', why: 'Decorators instead of subclasses.' },
    { s: 'reliability/resilience', dir: 'out', how: 'Circuit breaker as a proxy', why: 'Pattern behind resilience.' },
    { s: 'node/express', dir: 'out', how: 'Middleware wraps handlers', why: 'Decorator/chain in your daily stack.' },
    { s: 'aws/apigateway', dir: 'out', how: 'Gateway as proxy/facade', why: 'Same ideas at infrastructure level.' },
    { s: 'ai/apis', dir: 'out', how: 'LLM gateway = proxy + adapters', why: 'Routing, budgets, provider shapes.' },
  ],
};
