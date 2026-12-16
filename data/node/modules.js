export default {
  title: 'Modules & packaging',
  brain: `Node has <b>two plug standards</b>, like two electrical sockets. <b>CommonJS</b> (<code>require</code>) is the old plug: it loads synchronously, wherever it's called. <b>ES Modules</b> (<code>import</code>) is the new standard plug: static, analysable up front, async, and shared with browsers. A package says which plug it uses (<code>"type"</code> and <code>"exports"</code> in package.json). <b>Bundling</b> is packing a suitcase for a trip (Lambda): take only the clothes you'll wear (tree-shaking), fold them small (minify), and leave the wardrobe (<code>node_modules</code>) at home.`,
  resume: `Serverless Lambdas at EPAM, Algoworks and Digit88 ship as bundles, and their cold start depends on bundle size. Monorepos and shared packages raise CJS/ESM interop issues. Expect "why does my import fail with ERR_REQUIRE_ESM?" and "how do you package a TypeScript Lambda?"`,
  limits: [
    ['Module type', '<code>"type": "module"</code> → .js is ESM; .mjs always ESM; .cjs always CommonJS'],
    ['ESM specifiers', 'Relative imports need file extensions (<code>./db.js</code>); no __dirname — use <code>import.meta.dirname</code> / <code>import.meta.url</code>'],
    ['require(esm)', 'Supported for synchronous ESM graphs in current LTS lines; fails if the module uses top-level await'],
    ['Lambda package', '50 MB zipped direct upload, 250 MB unzipped (incl. layers); container images up to 10 GB'],
    ['TS config', '<code>"module": "nodenext"</code> + <code>"moduleResolution": "nodenext"</code> for Node; <code>"bundler"</code> when a bundler resolves imports'],
  ],
  concepts: [
    { h: 'CommonJS', html: '<p><code>require</code> / <code>module.exports</code>; synchronous, dynamic (can require inside if), cached per resolved path. Still everywhere in older packages.</p>' },
    { h: 'ES Modules', html: '<p><code>import</code> / <code>export</code>; static structure (enables tree-shaking), live bindings, top-level await, async loading, browser-compatible. The default for new code.</p>' },
    { h: 'package.json', html: '<p><code>"type"</code>, <code>"exports"</code> (public entry points + conditions), <code>"engines"</code>, lockfiles for reproducible installs, <code>npm ci</code> in CI.</p>' },
    { h: 'Bundling for serverless', html: '<p>esbuild/rollup: single file, tree-shaken, minified, sourcemaps enabled (<code>--enable-source-maps</code>); mark native modules external; keep SDK clients modular.</p>' },
    { h: 'Monorepos', html: '<p>npm/pnpm workspaces; shared packages built to ESM (+ CJS if needed) with type declarations; project references or tsgo for fast type checks.</p>' },
  ],
  use: [
    'ESM for new services and libraries',
    'Bundling for Lambda and edge functions',
    'Lockfiles + npm ci for reproducible builds',
  ],
  avoid: [
    'Shipping the entire node_modules to Lambda',
    'Dual-package hazards (two copies of a singleton via CJS + ESM)',
    'Deep imports into package internals (break with "exports")',
  ],
  failures: [
    { w: 'ERR_REQUIRE_ESM', why: 'Older Node or async ESM required from CJS.', fix: 'Upgrade Node, use dynamic import(), or migrate to ESM.' },
    { w: 'Cannot find module ./db', why: 'ESM requires file extensions.', fix: 'Import "./db.js"; TS nodenext enforces it.' },
    { w: 'Slow Lambda cold starts', why: 'Huge unbundled package / full SDK.', fix: 'esbuild bundle, modular SDK v3 imports.' },
    { w: 'Stack traces point at bundle lines', why: 'No source maps.', fix: 'Emit sourcemaps + enable them at runtime.' },
  ],
  qa: [
    { q: 'CommonJS vs ES Modules?', a: '<p>CJS: require/module.exports, synchronous and dynamic, Node-specific. ESM: import/export, static (tree-shakable), asynchronous, supports top-level await, standard across browsers and Node. New code should be ESM; interop is handled by Node (ESM can import CJS; modern Node can require synchronous ESM).</p>' },
    { q: 'How do you deploy a TypeScript Lambda?', a: '<p>Type-check in CI, bundle with esbuild (via CDK NodejsFunction or SAM) into a single minified ESM file with sourcemaps, exclude/modularise the AWS SDK, set the Node LTS runtime, and deploy through IaC. Keep init work outside the handler.</p>' },
    { q: 'What does the "exports" field do?', a: '<p>Defines a package\'s public entry points and conditional resolution (import vs require vs types vs default), and blocks deep imports to internal files.</p>' },
  ],
  pitch: `New code is ES modules: static imports enable tree-shaking, and ESM is the standard shared with browsers. Node interop covers most CommonJS cases, and modern LTS lines can even require synchronous ESM. Package boundaries go through the exports map. For Lambda I type-check with tsc in CI and bundle with esbuild through CDK's NodejsFunction. That gives one minified file with source maps and modular AWS SDK v3 clients, which keeps packages tiny and cold starts fast.`,
  related: ['tsruntime', 'performance', 'aws/lambda', 'aws/cloudformation'],
  connects: [
    { s: 'aws/lambda', dir: 'out', how: 'Bundled artifact per function', why: 'Small packages → faster cold starts.' },
    { s: 'aws/cloudformation', dir: 'out', how: 'CDK NodejsFunction / SAM build', why: 'Repeatable builds and deploys.' },
    { s: 'tsruntime', dir: 'both', how: 'tsconfig module settings', why: 'TS output must match Node\'s module system.' },
    { s: 'performance', dir: 'out', how: 'Bundle size → init time', why: 'Less code to load and parse.' },
    { icon: 'codepipeline', name: 'CI pipeline', dir: 'in', how: 'npm ci → lint → test → build → deploy', why: 'Reproducible artifacts.' },
  ],
};
