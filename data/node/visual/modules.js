// Modules & packaging: two plug standards, and a bundler that only packs what's reachable.
export default {
  card: {
    emoji: '🔌',
    hook: 'Two plug standards: CommonJS (old, sync <code>require</code>) and ES Modules (new, static <code>import</code>). A bundler packs only what you actually plug in.',
    facts: [
      'ESM is <b>static</b>: imports are known before running, which enables tree-shaking and top-level await. CJS resolves at runtime, anywhere in the code.',
      'ESM can import CJS. <code>require()</code> of ESM works in Node 20.19+/22.12+ (if there\'s no top-level await), and threw <code>ERR_REQUIRE_ESM</code> before that.',
      'For Lambda: bundle with esbuild into one small file, keep <code>tsc --noEmit</code> for type checks, and import only the AWS SDK v3 clients you use.',
    ],
    trap: '<code>"type": "module"</code> in package.json changes how every <code>.js</code> file is loaded. <code>__dirname</code> and <code>require</code> don\'t exist in ESM (use <code>import.meta.dirname</code>).',
  },
  scenarios: [
    {
      name: 'Bundle a Lambda',
      engine: 'pipe',
      cfg: { stages: [{ id: 'src', label: 'src/*.ts', sub: 'ESM imports', tone: 'blue' }, { id: 'tsc', label: 'tsc --noEmit', sub: 'type check only', tone: 'purple' }, { id: 'esb', label: 'esbuild', sub: 'bundle · tree-shake · minify', tone: 'amber' }, { id: 'out', label: 'index.mjs', sub: '+ sourcemap', tone: 'green' }, { id: 'fn', label: 'Lambda', sub: 'CDK NodejsFunction', tone: 'pink' }] },
      code: `// cdk
new NodejsFunction(this, 'Orders', {
  entry: 'src/orders/handler.ts',
  runtime: Runtime.NODEJS_22_X,
  bundling: { format: OutputFormat.ESM, minify: true, sourceMap: true,
              externalModules: [] },   // bundle SDK v3 clients too
});`,
      steps: [
        { text: 'Zipping <code>node_modules</code> as-is means 180 MB to upload, and a slow cold start, because more files have to be read and parsed.', token: 'src', mem: { v: 0.95, t: '180 MB', label: 'Deploy size', tone: 'red' } },
        { text: 'Type-check separately with <code>tsc --noEmit</code>. Bundlers strip types but <b>never check</b> them.', token: 'tsc', status: { src: 'ok', tsc: 'done' } },
        { text: 'esbuild starts at the handler entry, follows the imports, and keeps only <b>reachable</b> code (tree-shaking works best with ESM).', line: '3-5', token: 'esb', status: { src: 'ok', tsc: 'done', esb: 'busy' }, flow: ['tsc>esb'] },
        { text: 'The output is one ~420 KB file. Upload is faster, and cold starts are faster (less to read and parse).', token: 'out', status: { src: 'ok', tsc: 'done', esb: 'ok', out: 'done' }, flow: ['esb>out'], mem: { v: 0.03, t: '420 KB', label: 'Deploy size', tone: 'green' } },
        { text: 'CDK\'s <code>NodejsFunction</code> runs esbuild for you and deploys. Import only the clients you use, e.g. <code>@aws-sdk/client-dynamodb</code>.', line: '2-7', token: 'fn', status: { src: 'ok', tsc: 'done', esb: 'ok', out: 'done', fn: 'done' }, flow: ['out>fn'] },
      ],
    },
    {
      name: 'Tree-shaking',
      engine: 'types',
      code: `// utils.ts
export const formatPrice = …;
export const parseCsv = …;     // pulls in a 300 KB CSV lib
export const renderPdf = …;    // pulls in a 2 MB PDF lib

// handler.ts
import { formatPrice } from './utils';`,
      steps: [
        { text: '<code>utils.ts</code> exports three functions, two of which pull in heavy libraries.', line: '1-4', cards: [{ id: 'u', name: 'utils.ts exports', props: ['formatPrice', 'parseCsv  (+300 KB)', 'renderPdf (+2 MB)'], tone: 'blue' }] },
        { text: 'The handler imports only <code>formatPrice</code>. With static ESM imports, the bundler can <b>prove</b> what is used.', line: 7, '+cards': [{ id: 'h', name: 'handler.ts', props: ['import { formatPrice }'], tone: 'purple' }], hl: { u: ['formatPrice'], h: ['import'] } },
        { text: 'Unused exports and their dependencies are <b>shaken out</b> of the bundle.', cards: [{ id: 'u', name: 'utils.ts exports', props: ['formatPrice', 'parseCsv  (+300 KB)', 'renderPdf (+2 MB)'], tone: 'blue' }, { id: 'b', name: 'index.mjs', props: ['formatPrice', 'handler'], tone: 'green', via: 'esbuild', tag: '+12 KB' }], hl: { u: ['formatPrice'], b: ['formatPrice', 'handler'] }, bad: { u: ['parseCsv', 'renderPdf'] } },
        { text: 'With CommonJS, <code>require(\'./utils\')</code> returns a runtime object, so the bundler usually keeps <b>everything</b>. Side-effectful modules (and a missing <code>"sideEffects": false</code>) also block shaking.', cards: [{ id: 'u', name: "require('./utils')", props: ['formatPrice', 'parseCsv  (+300 KB)', 'renderPdf (+2 MB)'], tone: 'amber' }, { id: 'b', name: 'index.js', props: ['formatPrice', 'parseCsv', 'renderPdf', 'handler'], tone: 'red', via: 'bundler', tag: '!2.3 MB' }], hl: {}, bad: {} },
      ],
    },
    {
      name: 'CJS ↔ ESM',
      engine: 'types',
      code: `// ESM importing CJS: fine
import express from 'express';          // module.exports → default export

// CJS requiring ESM
const { nanoid } = require('nanoid');   // ❌ ERR_REQUIRE_ESM on old Node
                                        // ✅ Node 20.19+ / 22.12+ (no top-level await)
// package.json of a library
"exports": { ".": { "import": "./dist/index.mjs", "require": "./dist/index.cjs", "types": "./dist/index.d.ts" } }`,
      steps: [
        { text: 'Two module systems side by side.', cards: [{ id: 'c', name: 'CommonJS', props: ['require() — sync, anywhere', 'module.exports = …', '__dirname, __filename', 'resolved at runtime'], tone: 'amber' }, { id: 'e', name: 'ES Modules', props: ['import — static, top of file', 'export …', 'import.meta.dirname', 'top-level await', 'tree-shakeable'], tone: 'blue' }] },
        { text: 'ESM can import a CJS package: <code>module.exports</code> becomes the default export.', line: 2, cards: [{ id: 'e', name: 'ES Modules', props: ['import express from "express"'], tone: 'blue' }, { id: 'c', name: 'CommonJS package', props: ['module.exports = express'], tone: 'amber', via: 'import ✓', tag: '+works' }] },
        { text: 'The reverse used to throw <b>ERR_REQUIRE_ESM</b>. Modern Node supports <code>require(esm)</code> for modules without top-level await.', line: '5-6', cards: [{ id: 'c', name: 'CommonJS', props: ["require('nanoid')"], tone: 'amber' }, { id: 'e', name: 'ESM-only package', props: ['export const nanoid'], tone: 'blue', via: 'require()', tag: '~22.12+ only' }] },
        { text: 'Libraries ship both, chosen through the <code>"exports"</code> map (import / require / types conditions), which also hides internal files.', line: 8, cards: [{ id: 'p', name: 'package.json "exports"', props: ['import → dist/index.mjs', 'require → dist/index.cjs', 'types → dist/index.d.ts'], tone: 'purple' }], note: '^New code: ESM everywhere, "type": "module", "module": "nodenext".' },
      ],
    },
  ],
};
