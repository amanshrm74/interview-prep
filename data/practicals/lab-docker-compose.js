export default {
  ticket: 'Lab · local, ~2 h',
  brief: `Containerise a small Node/TypeScript API (<code>GET /health</code>, <code>POST /notes</code>, <code>GET /notes</code>) with <b>Postgres</b> and <b>Redis</b> so a new teammate can run everything with one command, and the image is production-grade.`,
  choices: [{ h: 'Framework', options: ['Express', 'Fastify', 'NestJS'] }, { h: 'DB access', options: ['pg (raw SQL)', 'Prisma', 'Drizzle', 'Knex'] }],
  milestones: [
    { h: 'The app', goal: 'API with /health (checks the DB and Redis), POST and GET /notes stored in Postgres, GET cached in Redis for 30 s.', hints: ['Read config only from env vars (DATABASE_URL, REDIS_URL, PORT).', 'Health = liveness (process up) + readiness (dependencies reachable): consider two endpoints.'], check: '<code>curl localhost:3000/health</code> → <code>{"db":"ok","redis":"ok"}</code>' },
    { h: 'Multi-stage Dockerfile', goal: 'Build stage compiles TS; runtime stage has only prod deps + dist, runs as non-root, on a slim/distroless base.', hints: ['<code>npm ci</code> with lockfile; copy package*.json first so the layer caches.', 'Add a .dockerignore (node_modules, .git, .env).', '<code>USER node</code>; <code>CMD ["node","dist/server.js"]</code> (exec form, so signals reach Node).'], check: '<code>docker image ls</code> shows the image under ~200 MB; <code>docker run --rm app id</code> is not root.' },
    { h: 'docker-compose with health checks', goal: 'api, postgres, redis; api starts only when the DB is healthy; data in a named volume.', hints: ['<code>depends_on: { db: { condition: service_healthy } }</code>', 'Postgres healthcheck: <code>pg_isready -U postgres</code>.'], check: '<code>docker compose up</code> from a clean clone works; <code>docker compose down &amp;&amp; up</code> keeps the notes.' },
    { h: 'Migrations', goal: 'Schema created by a migration step, not by the app at boot in every replica.', hints: ['A one-off <code>migrate</code> service in compose, or an init container / release step in production.'], check: 'Dropping the DB volume and running up recreates the schema automatically.' },
    { h: 'Graceful shutdown', goal: 'On SIGTERM: stop accepting connections, finish in-flight requests, close the pool and Redis, exit within 10 s.', hints: ['<code>server.close()</code> then <code>pool.end()</code>; set a forced-exit timer.', 'Test with a slow endpoint and <code>docker compose stop api</code>.'], check: 'A request that is in flight when you stop the container still completes with 200.' },
    { h: 'Stretch', goal: 'Hot reload in dev via a compose override file; image scan with <code>docker scout</code>/Trivy; a pinned base image digest.', hints: [], check: 'No critical CVEs reported.' },
  ],
  files: [{ name: 'Dockerfile (skeleton)', body: `# --- build ---
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# --- runtime ---
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]` }],
  pitfalls: ['<code>CMD npm start</code>: npm doesn\'t forward SIGTERM, so you get no graceful shutdown (use exec-form node, or tini).', 'Copying node_modules from the host (wrong OS binaries).', 'Secrets baked into the image via <code>COPY .env</code>.', '<code>depends_on</code> without a health condition: the app starts before Postgres accepts connections.'],
  followups: [
    { q: 'Why multi-stage builds?', a: 'The runtime image has no compilers, dev deps or source, so it is smaller, faster to pull and has less attack surface.' },
    { q: 'How do you pass secrets to containers in production?', a: 'From a secrets manager at runtime (ECS secrets from Secrets Manager / SSM, K8s secrets via CSI), never in the image or the compose file in git.' },
    { q: 'Liveness vs readiness?', a: 'Liveness: should I be restarted? Readiness: should I get traffic? A DB outage should fail readiness, not liveness, or you get restart storms.' },
  ],
};
