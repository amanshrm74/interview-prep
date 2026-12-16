// Docker images: layers, multi-stage builds, and what a bad image looks like.
export default {
  card: {
    emoji: '📦',
    hook: 'A shipping container for your app, built in stacked layers like a cake: change the top layer and only that one is rebuilt.',
    facts: [
      'Order the Dockerfile from <b>least to most often changed</b>: base → <code>package*.json</code> + <code>npm ci</code> → source. Cached layers make builds fast.',
      '<b>Multi-stage</b>: build in a full image, copy only the output into a slim runtime image. Run as <b>non-root</b>, pin base versions.',
      'Scan images, generate an SBOM, never bake secrets or <code>.env</code> into layers (they stay in history).',
    ],
    trap: '<code>COPY . .</code> before <code>npm ci</code>: every code change reinstalls all dependencies, and <code>.env</code> may get copied in.',
  },
  scenarios: [
    {
      name: 'Multi-stage build',
      engine: 'table',
      cfg: { tables: [{ id: 'b', name: 'stage 1: build (node:22)', cols: ['layer', 'cached?'], tone: 'grey' }, { id: 'r', name: 'stage 2: runtime (node:22-slim)', cols: ['layer', 'size'], tone: 'green' }] },
      code: `FROM node:22 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci                      # cached unless dependencies change
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
USER node                       # non-root
CMD ["node", "dist/server.js"]`,
      steps: [
        { text: 'The build stage installs dependencies <b>before</b> copying source, so that layer is cached when only code changes.', line: '1-4', rows: { b: [{ c: ['node:22 base', '✓'], id: '1' }, { c: ['COPY package*.json + npm ci', '✓ cached'], id: '2', tone: 'green' }] } },
        { text: 'Source is copied and compiled. Dev dependencies are pruned.', line: '5-6', '+rows': { b: [{ c: ['COPY . . + build', 'rebuilt'], id: '3', tone: 'amber' }] } },
        { text: 'Only the <b>output</b> goes into a slim runtime image, which runs as a non-root user.', line: '8-13', rows: { b: [{ c: ['node:22 base', '✓'], id: '1' }, { c: ['COPY package*.json + npm ci', '✓ cached'], id: '2' }, { c: ['COPY . . + build', 'rebuilt'], id: '3' }], r: [{ c: ['node:22-slim', '75 MB'], id: 'a' }, { c: ['dist/', '2 MB'], id: 'b2' }, { c: ['node_modules (prod)', '60 MB'], id: 'c' }, { c: ['USER node', '—'], id: 'd', tone: 'green' }] }, ttag: { r: '+~140 MB · non-root' } },
      ],
    },
    {
      name: 'Bad image',
      engine: 'table',
      cfg: { tables: [{ id: 'x', name: 'FROM node:22 · COPY . . · npm install · runs as root', cols: ['problem', 'impact'], tone: 'red' }] },
      steps: [
        { text: 'A naive Dockerfile produces a <b>1.3 GB</b> image running as root.', rows: { x: [{ c: ['1.3 GB image', 'slow pulls, slow scaling, more CVEs'], id: '1', tone: 'red' }, { c: ['USER root', 'container escape = root on the node'], id: '2', tone: 'red' }] } },
        { text: 'Worse: <code>.env</code> was copied into a layer. Even if deleted later, it stays in the <b>image history</b>.', '+rows': { x: [{ c: ['.env in a layer', 'secrets readable by anyone who pulls'], id: '3', tone: 'red', tag: '!leak' }] } },
        { text: 'The scanner finds 40 CVEs from the full base image. Fix: <code>.dockerignore</code>, multi-stage, slim/distroless base, non-root.', '+rows': { x: [{ c: ['40 CVEs (base image)', 'blocked by the scan gate'], id: '4', tone: 'amber' }] }, note: '+Small, non-root, scanned, no secrets: four rules for every image.' },
      ],
    },
  ],
};
