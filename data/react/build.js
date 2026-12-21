export default {
  title: 'Build & deploy',
  brain: `The build is a <b>packing line</b>. Your TypeScript and JSX go in. Out comes a few small, minified, <b>fingerprinted</b> files (<code>app.3f9c2.js</code>) that browsers can cache <b>forever</b>, because any change gives a new name. Only <code>index.html</code> is "never cache, always ask". Then a <b>CDN</b> places copies near every user. Shipping a new version just means uploading the new boxes, swapping the index, and telling the CDN to refresh one file.`,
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
};
