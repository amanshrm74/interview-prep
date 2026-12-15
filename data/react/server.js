export default {
  title: 'Server Components & SSR',
  brain: `Think of <b>where the meal is cooked</b>.<br><b>CSR</b> (client-side rendering) ships a box of raw ingredients plus a recipe, and the guest cooks: slow first meal, then fast.<br><b>SSR</b> cooks it fresh in the restaurant kitchen for every order. <b>SSG</b> pre-cooks it in the morning and keeps it warm (static).<br><b>Hydration</b> is the waiter "switching on" the served dish so it becomes interactive.<br><b>Server Components</b> say that some dishes never need to be interactive, so you never send their recipe to the guest at all. They're cooked in the kitchen, right next to the database.`,
  resume: `Your stack (React + Node + AWS) is exactly where this choice comes up. An internal dashboard (EPAM, Pivot Smartflow) is usually a CSR SPA on S3 + CloudFront. Public, SEO-sensitive pages lean to Next.js with SSR, SSG or RSC. Expect "CSR vs SSR vs SSG?", "what is hydration?" and "what are React Server Components?"`,
  scene: {
    nodes: [
      { id: 'br', icon: 'r-mobileclient', label: 'Browser', pos: [-6.2, 0], mpos: [0, -8] },
      { id: 'cdn', icon: 'cloudfront', label: 'CDN', pos: [-3.2, 0], mpos: [0, -5.4] },
      { id: 'srv', text: 'Next.js server\nServer Components', tone: 'purple', w: 1.9, pos: [0.4, 0], size: 1.1, mpos: [0, -2.6] },
      { id: 'db', icon: 'r-postgres', label: 'DB / internal APIs', pos: [3.8, -2], mpos: [-1.9, 0.4] },
      { id: 'cc', text: '"use client"\ninteractive islands', tone: 'amber', w: 1.8, pos: [3.8, 2], size: 0.95, mpos: [1.9, 0.4] },
      { id: 'hyd', text: 'hydrate\nattach handlers', tone: 'green', w: 1.5, pos: [-3.2, 2.8], size: 0.95, mpos: [0, 3.2] },
    ],
    links: [['br', 'cdn'], ['cdn', 'srv'], ['srv', 'db'], ['srv', 'cc'], ['br', 'hyd', { dashed: true }]],
    scenarios: [
      {
        name: 'Streaming SSR + RSC',
        steps: [
          { text: 'The browser requests <code>/orders/57</code>. The CDN serves static assets; the page itself is rendered on the server.', flows: [{ from: 'br', to: 'cdn', label: 'GET /orders/57' }, { from: 'cdn', to: 'srv', at: 0.8 }] },
          { text: '<b>Server Components</b> run only on the server: they query the DB directly (no public API needed) and their code is <b>never shipped</b> to the browser.', flows: [{ from: 'srv', to: 'db', kind: 'data', label: 'SELECT …' }, { from: 'db', to: 'srv', kind: 'res', at: 0.9 }] },
          { text: 'HTML <b>streams</b>: the shell arrives first, slow sections follow as their Suspense boundaries resolve — fast first paint (LCP).', flows: [{ from: 'srv', to: 'br', kind: 'data', count: 3, gap: 0.35, label: 'stream', bend: -0.5 }] },
          { text: 'Only the <code>"use client"</code> components (the "Cancel order" button, a chart) send JS. The browser <b>hydrates</b> them — attaching event handlers to the existing HTML.', flows: [{ from: 'srv', to: 'cc', kind: 'res' }, { from: 'br', to: 'hyd', kind: 'event', at: 0.8 }] },
        ],
      },
      {
        name: 'Hydration mismatch',
        steps: [
          { text: 'A component renders <code>new Date().toLocaleTimeString()</code> or reads <code>window</code> during render.', focus: ['srv'] },
          { text: 'Server HTML says "10:01", the client\'s first render says "10:02" → <b>hydration mismatch</b>: React warns and re-renders that subtree on the client (flicker, wasted work).', flows: [{ from: 'br', to: 'hyd', kind: 'fail', label: 'mismatch' }], badges: { hyd: '!mismatch' } },
          { text: 'Fix: render identical output on both sides; move browser-only values into an effect, or opt that part out of SSR (<code>use(browser())</code> in 19.3, dynamic import with ssr: false).', flows: [{ from: 'br', to: 'hyd', kind: 'res', label: 'match' }] },
        ],
      },
    ],
  },
  limits: [
    ['CSR', 'Static HTML shell + JS bundle; simple hosting (S3 + CloudFront); slower first load, weaker SEO'],
    ['SSR', 'HTML per request; fresh data, good SEO; needs a server, TTFB matters'],
    ['SSG / ISR', 'HTML at build time (or revalidated periodically); fastest, CDN-cacheable'],
    ['RSC', 'Components rendered on the server, zero client JS for them; "use client" marks the boundary'],
    ['Next.js (Dec 2026)', 'Next.js 16 line (16.0 Oct 2025; 16.x minors through 2026): Turbopack default, Cache Components, React Compiler support'],
    ['Server Functions', '"use server" functions callable from client components / forms (Actions)'],
  ],
  concepts: [
    { h: 'Choosing a rendering mode', html: '<p>Authenticated internal dashboard → CSR SPA is fine. Public content, SEO, fast LCP → SSG/ISR or SSR. Mixed → per-route choice in a framework.</p>' },
    { h: 'Hydration', html: '<p>Client React attaches to server HTML, reusing the DOM. Output must match exactly; until hydration finishes, the page is visible but not interactive (selective hydration prioritises what the user interacts with).</p>' },
    { h: 'Server vs Client Components', html: '<p>Server Components: async, can access DB/secrets, no state or effects, no JS shipped. Client Components: state, effects, event handlers, browser APIs. Pass serialisable props across the boundary; keep client islands small.</p>' },
    { h: 'Streaming', html: '<p>Suspense boundaries let the server flush HTML progressively, so slow data doesn\'t block the whole page.</p>' },
    { h: 'Security', html: '<p>Server Functions are public endpoints: validate input and check authorisation inside each. Keep secrets in server-only modules. Keep frameworks patched — 2025–2026 saw critical RSC/Next.js advisories.</p>' },
  ],
  use: [
    'SSR/SSG/RSC for public, SEO and content-heavy pages',
    'Server Components to cut client JS and fetch near the data',
    'CSR SPAs for internal, authenticated tools',
  ],
  avoid: [
    'Marking whole trees "use client" by default',
    'Browser-only APIs during render in SSR apps',
    'Trusting Server Function inputs without validation/auth',
  ],
  failures: [
    { w: 'Hydration mismatch warnings/flicker', why: 'Non-deterministic or browser-only output during render.', fix: 'Same output both sides; client-only parts after mount.' },
    { w: 'Huge client bundle in Next.js app', why: '"use client" high in the tree.', fix: 'Push the boundary down to leaf islands.' },
    { w: 'Slow TTFB', why: 'Blocking data fetches before any HTML.', fix: 'Streaming with Suspense; cache; parallel fetches.' },
    { w: 'Data leak via Server Function', why: 'No auth check in the function.', fix: 'Authorise every server action.' },
  ],
  qa: [
    { q: 'CSR vs SSR vs SSG?', a: '<p>CSR renders in the browser from a JS bundle — simple hosting, slower first paint, weaker SEO. SSR renders HTML per request on the server — fresh and SEO-friendly, needs servers. SSG renders at build time — fastest, CDN-cached, but data is as fresh as the last build (ISR revalidates). Choose per route.</p>' },
    { q: 'What is hydration?', a: '<p>Making server-rendered HTML interactive: the client loads React and component code, renders the same tree, and attaches event handlers to the existing DOM instead of recreating it. The client render must match the server HTML.</p>' },
    { q: 'What are React Server Components?', a: '<p>Components that render only on the server (at build or request time). They can be async and access data sources directly, and their code isn\'t sent to the browser — only their rendered output. Interactive parts are Client Components marked with "use client", which hydrate as usual.</p>' },
  ],
  pitch: `I choose rendering per route. Internal authenticated dashboards like the ones I built work well as a CSR SPA on S3 and CloudFront. Public, SEO-sensitive or content-heavy pages benefit from SSR, SSG or ISR in a framework like Next.js. With Server Components, data fetching and heavy rendering stay on the server next to the database, and only small "use client" islands ship JavaScript and hydrate. Suspense lets HTML stream. I avoid hydration mismatches by keeping render deterministic, and I treat every Server Function as a public endpoint that needs validation and auth.`,
  related: ['concurrent', 'data', 'build', 'forms'],
  connects: [
    { s: 'concurrent', dir: 'in', how: 'Suspense boundaries → streaming', why: 'Progressive HTML.' },
    { s: 'forms', dir: 'out', how: 'Server Functions as form actions', why: 'Mutations without hand-written APIs.' },
    { s: 'build', dir: 'out', how: 'SPA on S3 + CloudFront vs server runtime', why: 'Deployment differs per mode.' },
    { s: 'aws/cloudfront', dir: 'in', how: 'Cache static assets & SSG pages', why: 'Fast global delivery.' },
    { s: 'aws/lambda', dir: 'out', how: 'SSR on Lambda / containers', why: 'Serverless rendering.' },
    { s: 'node/eventloop', dir: 'in', how: 'SSR runs on Node', why: 'Rendering is CPU work on the server loop.' },
  ],
  viz: [
    { nodes: [['c', null, 'CSR\nbrowser renders', 0, 0.8, { tone: 'blue' }], ['s', null, 'SSR\nper request', 1.9, 0.8, { tone: 'purple' }], ['g', null, 'SSG / ISR\nat build', 3.8, 0.8, { tone: 'green' }], ['r', null, 'RSC\nserver-only parts', 5.7, 0.8, { tone: 'amber' }]] },
    { nodes: [['h', null, 'server HTML\n(visible)', 0, 0.8, { tone: 'grey' }], ['j', null, 'JS loads', 2.4, 0.8, { tone: 'amber' }], ['i', null, 'hydrated\n(interactive)', 4.8, 0.8, { tone: 'green' }]], edges: [['h', 'j', 'res'], ['j', 'i', 'res']], seq: true },
    { nodes: [['s', null, 'Server Component\nawait db.orders()', 0, 0.8, { tone: 'purple' }], ['c', null, '"use client"\n<CancelButton/>', 3.4, 0.8, { tone: 'amber' }]], edges: [['s', 'c', 'data', 'serialisable props']] },
    { nodes: [['srv', null, 'server', 0, 0.8, { tone: 'purple' }], ['b', 'r-mobileclient', 'browser', 3.2, 0.8]], edges: [['srv', 'b', 'data', 'shell → chunks']] },
    { nodes: [['f', null, '"use server" fn', 0, 0.8, { tone: 'red' }], ['v', null, 'validate + authorise', 3.2, 0.8, { tone: 'green' }]], edges: [['f', 'v', 'res', 'always']] },
  ],
};
