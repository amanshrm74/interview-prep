// Build & deploy a SPA: hashed files cached forever, index.html never cached, SPA routing on CloudFront.
export default {
  card: {
    emoji: '📦',
    hook: 'A packing line: your code goes in, small fingerprinted files (app.3f9c2.js) come out. They can be cached forever, because any change gives a new name.',
    facts: [
      'Hashed assets: <code>Cache-Control: max-age=31536000, immutable</code>. <code>index.html</code>: <code>no-cache</code>, so users pick up new releases.',
      '<b>Code splitting</b> (<code>lazy()</code> per route) keeps the first load small.',
      'SPA on S3 + CloudFront: return <code>index.html</code> for unknown paths so deep links work; config via env at build time or a runtime <code>config.json</code>.',
    ],
    trap: 'Caching index.html: users keep the old app pointing at deleted chunk files ("ChunkLoadError").',
  },
  scenarios: [
    {
      name: 'Build & ship',
      engine: 'pipe',
      cfg: { stages: [{ id: 'push', label: 'git push', sub: 'main', tone: 'grey' }, { id: 'ci', label: 'CI', sub: 'lint · test · tsc', tone: 'purple' }, { id: 'vite', label: 'vite build', sub: 'hashed chunks', tone: 'amber' }, { id: 's3', label: 'S3', sub: 'assets: 1 year · index: no-cache', tone: 'green' }, { id: 'cf', label: 'CloudFront', sub: 'CDN + invalidate /index.html', tone: 'blue' }] },
      steps: [
        { text: 'A push to main triggers CI: lint, tests, type check.', token: 'ci', status: { push: 'ok', ci: 'busy' }, flow: ['push>ci'] },
        { text: 'Vite builds <b>hashed chunks</b> (one per route with <code>lazy()</code>).', token: 'vite', status: { push: 'ok', ci: 'ok', vite: 'done' }, flow: ['ci>vite'], labels: { vite: 'index-3f9c2.js · orders-a1b7.js' } },
        { text: 'Assets go to S3 with <b>long caching</b>; <code>index.html</code> with <b>no-cache</b>.', token: 's3', status: { push: 'ok', ci: 'ok', vite: 'done', s3: 'done' }, flow: ['vite>s3'] },
        { text: 'CloudFront serves users from the edge. Only <code>index.html</code> needs invalidating.', token: 'cf', status: { push: 'ok', ci: 'ok', vite: 'done', s3: 'done', cf: 'done' }, flow: ['s3>cf'], note: '+New release = new file names; old tabs keep working until reload.' },
      ],
    },
    {
      name: 'SPA routing',
      engine: 'seq',
      cfg: { actors: [{ id: 'b', label: 'Browser', tone: 'grey' }, { id: 'cf', label: 'CloudFront', tone: 'blue' }, { id: 's3', label: 'S3', tone: 'green' }] },
      steps: [
        { text: 'A user opens a deep link <code>/orders/42</code>. There\'s no such file in S3.', msgs: [['b', 'cf', 'GET /orders/42'], ['cf', 's3', 'GET /orders/42'], ['s3', 'cf', '403 / 404', 'fail']] },
        { text: 'CloudFront\'s custom error response (or a function) returns <code>index.html</code> with 200, and the <b>client router</b> renders the order page.', '+msgs': [['cf', 's3', 'GET /index.html'], ['s3', 'cf', 'index.html', 'res'], ['cf', 'b', '200 index.html', 'res'], ['b', 'b', 'router → /orders/42', 'event']] },
      ],
    },
  ],
};
