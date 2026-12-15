export default {
  title: 'Build & deploy',
  brain: `The build is a <b>packing line</b>. Your TypeScript and JSX go in. Out comes a few small, minified, <b>fingerprinted</b> files (<code>app.3f9c2.js</code>) that browsers can cache <b>forever</b>, because any change gives a new name. Only <code>index.html</code> is "never cache, always ask". Then a <b>CDN</b> places copies near every user. Shipping a new version just means uploading the new boxes, swapping the index, and telling the CDN to refresh one file.`,
  resume: `A React SPA on S3 + CloudFront with CI/CD fits your AWS background, and it's how this very interview-prep site works (with GitHub Pages and cache-busting). Expect "how do you deploy a React app on AWS?", "how do you handle caching and invalidation?" and "how do you reduce bundle size?"`,
  scene: {
    nodes: [
      { id: 'git', icon: 'r-documents', label: 'git push main', pos: [-6.2, 0], mpos: [0, -8.6] },
      { id: 'ci', icon: 'codepipeline', label: 'CI: lint · test · build', pos: [-3.2, 0], mpos: [0, -5.6] },
      { id: 'vite', text: 'Vite 8 (Rolldown)\nsplit · minify · hash', tone: 'purple', w: 2, pos: [-0.2, 0], size: 1.05, mpos: [0, -2.2] },
      { id: 's3', icon: 's3', label: 'S3: assets + index.html', pos: [3, -1.6], mpos: [-1.9, 0.4] },
      { id: 'cf', icon: 'cloudfront', label: 'CloudFront (OAC)', pos: [3, 1.8], mpos: [1.9, 0.4] },
      { id: 'u', icon: 'r-users', label: 'Users', pos: [6.2, 1.8], mpos: [0, 3.4] },
    ],
    links: [['git', 'ci'], ['ci', 'vite'], ['vite', 's3'], ['s3', 'cf'], ['cf', 'u']],
    scenarios: [
      {
        name: 'Build & ship',
        steps: [
          { text: 'A push triggers CI: install with lockfile, type-check, lint, unit/integration tests.', flows: [{ from: 'git', to: 'ci' }] },
          { text: 'Vite builds: tree-shakes, <b>code-splits</b> per route/lazy import, minifies, and names files by <b>content hash</b>.', flows: [{ from: 'ci', to: 'vite', kind: 'data' }], badges: { vite: 'main 180 KB gz' } },
          { text: 'Upload hashed assets with <code>Cache-Control: max-age=31536000, immutable</code>, then <code>index.html</code> with <code>no-cache</code>.', flows: [{ from: 'vite', to: 's3', kind: 'data', count: 3, gap: 0.25 }] },
          { text: 'Invalidate only <code>/index.html</code> on CloudFront. Users get the new index → new asset names → fresh code; old assets stay for open tabs.', flows: [{ from: 's3', to: 'cf', kind: 'data' }, { from: 'cf', to: 'u', kind: 'res', at: 0.9 }] },
        ],
      },
      {
        name: 'SPA routing & config',
        steps: [
          { text: 'A user opens <code>/orders/57</code> directly. S3 has no such file → 403/404.', flows: [{ from: 'u', to: 'cf', label: '/orders/57' }, { from: 'cf', to: 's3', kind: 'fail', label: 'no object', at: 0.8 }] },
          { text: 'CloudFront custom error response (or a CloudFront Function) returns <code>index.html</code>; the client router renders the page.', flows: [{ from: 'cf', to: 'u', kind: 'res', label: 'index.html' }] },
          { text: 'Environment config (API URL) is baked in at build time (<code>import.meta.env.VITE_*</code>) — never put secrets there; everything in the bundle is public.', focus: ['vite'], badges: { vite: '!no secrets' } },
        ],
      },
    ],
  },
  limits: [
    ['Vite (Dec 2026)', 'Vite 8 (Mar 2026) uses Rolldown, a Rust bundler, for both dev and prod; requires Node 20+'],
    ['React Compiler', 'Babel plugin / framework flag; Vite + plugin-react, Next.js 16 support'],
    ['Caching', 'Hashed assets: 1 year immutable; index.html: no-cache'],
    ['S3 + CloudFront', 'Private bucket with Origin Access Control; HTTPS via ACM; SPA fallback to index.html'],
    ['Budgets', 'Track bundle size per PR (size-limit, bundle analyzer)'],
  ],
  concepts: [
    { h: 'Bundling', html: '<p>Resolve imports, tree-shake unused exports, split into chunks (vendor, routes, lazy widgets), minify, emit source maps (upload to error tracking, don\'t serve publicly if sensitive).</p>' },
    { h: 'Code splitting', html: '<p><code>lazy(() =&gt; import("./Reports"))</code> + Suspense; route-based splitting first; prefetch likely next routes.</p>' },
    { h: 'Cache strategy', html: '<p>Content-hashed filenames make long caching safe. The HTML entry point is the only file that must always be revalidated.</p>' },
    { h: 'Hosting options', html: '<p>Static SPA: S3 + CloudFront, Amplify Hosting, Netlify/Vercel. SSR/RSC frameworks: Vercel, Amplify, containers or Lambda behind CloudFront.</p>' },
    { h: 'Safe releases', html: '<p>Preview deploys per PR, E2E against preview, feature flags, quick rollback by re-pointing to the previous build, error monitoring (Sentry) with release tags.</p>' },
  ],
  use: [
    'Vite for SPAs; a framework (Next.js) when you need SSR/RSC',
    'S3 + CloudFront with hashed assets and index invalidation',
    'Bundle-size budgets and preview deploys in CI',
  ],
  avoid: [
    'Secrets in front-end env variables',
    'Caching index.html for long periods',
    'Invalidating "/*" on every deploy',
  ],
  failures: [
    { w: 'Users stuck on old version', why: 'index.html cached by CDN/browser.', fix: 'no-cache on index; invalidate it.' },
    { w: 'Blank page after deploy ("chunk load error")', why: 'Old tab requests deleted chunks.', fix: 'Keep previous assets for a while; reload on chunk error.' },
    { w: 'Deep links 404', why: 'No SPA fallback.', fix: 'CloudFront error response / function → index.html.' },
    { w: 'Leaked API key', why: 'Secret in VITE_ env.', fix: 'Keep secrets server-side; proxy via backend.' },
  ],
  qa: [
    { q: 'How do you deploy a React SPA on AWS?', a: '<p>CI builds with Vite, uploads hashed assets to a private S3 bucket (long immutable cache) and index.html (no-cache), served through CloudFront with Origin Access Control, ACM certificate, SPA fallback to index.html, and invalidation of index.html on each release. Infrastructure in CDK/CloudFormation; preview environments per PR.</p>' },
    { q: 'How do you reduce bundle size?', a: '<p>Analyse the bundle, route-level code splitting and lazy loading of heavy widgets, tree-shakeable imports, replacing heavy libraries, removing polyfills you don\'t need, compression at the CDN, and size budgets in CI.</p>' },
    { q: 'Why content-hashed filenames?', a: '<p>The filename changes whenever content changes, so browsers and CDNs can cache assets for a year without ever serving stale code; only index.html needs revalidation to point to new names.</p>' },
  ],
  pitch: `CI type-checks, tests and builds with Vite, which uses Rolldown since Vite 8. The build is code-split by route, tree-shaken, minified, and every asset filename carries a content hash. On AWS I upload assets to a private S3 bucket with year-long immutable caching, upload index.html with no-cache, serve through CloudFront with origin access control and an SPA fallback, and invalidate only index.html on release. Nothing secret ever goes into the bundle, PRs get preview deploys with E2E checks, and rollback means re-pointing to the previous build.`,
  related: ['perf', 'server', 'testing', 'aws/cloudfront'],
  connects: [
    { s: 'aws/s3', dir: 'out', how: 'Static asset origin', why: 'Cheap, durable hosting.' },
    { s: 'aws/cloudfront', dir: 'out', how: 'CDN, HTTPS, SPA fallback, invalidation', why: 'Fast global delivery.' },
    { s: 'aws/cloudformation', dir: 'out', how: 'Infra as code for bucket + distribution', why: 'Repeatable environments.' },
    { s: 'node/modules', dir: 'both', how: 'ESM, tree-shaking, bundlers', why: 'Same packaging ideas as Lambda bundles.' },
    { s: 'testing', dir: 'in', how: 'Tests gate the pipeline', why: 'Only green builds ship.' },
    { s: 'perf', dir: 'in', how: 'Bundle size → load time', why: 'Ship less JS.' },
  ],
  viz: [
    { nodes: [['s', null, 'src (TS/JSX)', 0, 0.8, { tone: 'blue' }], ['b', null, 'bundler', 2.4, 0.8, { tone: 'purple' }], ['o', null, 'chunks + hashes', 4.8, 0.8, { tone: 'green' }]], edges: [['s', 'b', 'data'], ['b', 'o', 'data']], seq: true },
    { nodes: [['m', null, 'main.js', 0, 0.8, { tone: 'amber' }], ['r', null, 'reports.[hash].js\nloaded on visit', 3.2, 0.8, { tone: 'blue' }]], edges: [['m', 'r', 'data', 'import()']] },
    { nodes: [['a', null, 'app.3f9c2.js\n1 year immutable', 0, 0.8, { tone: 'green' }], ['i', null, 'index.html\nno-cache', 3.4, 0.8, { tone: 'amber' }]] },
    { nodes: [['b', 's3', 'private S3', 0, 0.8], ['c', 'cloudfront', 'CloudFront + OAC', 2.6, 0.8], ['u', 'r-users', 'users', 5.2, 0.8]], edges: [['b', 'c', 'data'], ['c', 'u', 'res']] },
    { nodes: [['p', null, 'PR → preview', 0, 0.8, { tone: 'blue' }], ['e', null, 'E2E', 2.2, 0.8, { tone: 'purple' }], ['m', null, 'merge → prod', 4.4, 0.8, { tone: 'green' }]], edges: [['p', 'e', 'res'], ['e', 'm', 'res']], seq: true },
  ],
};
