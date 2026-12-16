export default {
  title: 'Docker & images',
  brain: `A container image is a <b>shipping container for your app</b>. Your code, the Node runtime, OS libraries and config defaults are packed once, so it runs the same on your laptop, in CI and on ECS. Images are built in <b>stacked layers</b>, like a cake. Unchanged layers are cached, so you put rarely changing things (OS, dependencies) at the bottom and your fast-changing code on top. A <b>multi-stage build</b> bakes in a full kitchen, then ships only the cake, not the oven.`,
  resume: `Containerised Node services on ECS/Fargate, local dev with docker compose (Postgres, Redis, LocalStack), and Lambda container images for heavy dependencies like PDF/OCR tooling. Expect "write a production Dockerfile for a Node app", "how do you make images small and secure?" and "container vs VM?"`,
  limits: [
    ['Containers vs VMs', 'Containers share the host kernel (process isolation, fast start); VMs virtualise hardware with their own OS'],
    ['Layers', 'Each instruction = a cached layer; order from least to most frequently changing'],
    ['Base images', 'node:24-slim, Alpine (musl caveats), distroless (no shell), Lambda base images'],
    ['Lambda images', 'Up to 10 GB container images for functions'],
    ['Local dev', 'docker compose for Postgres, Redis, LocalStack; same images as CI'],
  ],
  concepts: [
    { h: 'Production Dockerfile', html: `<pre><code>FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build &amp;&amp; npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]</code></pre>` },
    { h: 'Signals & PID 1', html: '<p>Use the exec form of CMD so Node receives SIGTERM directly (or an init like tini); handle it for graceful shutdown.</p>' },
    { h: 'Security', html: '<p>Non-root user, minimal base, pinned digests, no secrets in layers or build args, regular rebuilds for base-image patches, image scanning (ECR/Inspector, Trivy).</p>' },
    { h: 'Reproducibility', html: '<p>Lockfile + npm ci, pinned base image, tag by commit SHA (immutable), never deploy :latest.</p>' },
    { h: 'Config at runtime', html: '<p>Same image everywhere; environment variables and secrets injected by the orchestrator (12-factor).</p>' },
  ],
  use: [
    'Long-running services on ECS/EKS',
    'Lambda functions with heavy native dependencies',
    'Consistent local dev environments',
  ],
  avoid: [
    'Baking secrets or .env files into images',
    'Running as root',
    'Deploying :latest tags',
  ],
  failures: [
    { w: 'Slow builds', why: 'COPY . . before npm ci busts the cache.', fix: 'Copy lockfile first; .dockerignore.' },
    { w: 'Huge images, slow cold starts/pulls', why: 'Dev deps & full base.', fix: 'Multi-stage, slim/distroless.' },
    { w: 'Leaked credentials', why: 'Secrets in layers.', fix: 'Runtime injection; build secrets mounts.' },
    { w: 'Container ignores stop, killed after 30 s', why: 'Shell form CMD; SIGTERM not handled.', fix: 'Exec form, signal handling.' },
  ],
  qa: [
    { q: 'How do you write a production Dockerfile for Node?', a: '<p>Multi-stage: build stage installs from the lockfile and compiles; runtime stage on a slim base copies only production node_modules and dist, sets NODE_ENV=production, runs as a non-root user, uses exec-form CMD for signals. Plus .dockerignore, pinned base image, SHA tags, image scanning.</p>' },
    { q: 'Container vs virtual machine?', a: '<p>Containers isolate processes on a shared host kernel — lightweight, fast to start, dense. VMs run full guest OSes on a hypervisor — stronger isolation, heavier. Fargate and Lambda use micro-VMs (Firecracker) to combine container convenience with VM isolation.</p>' },
  ],
  pitch: `I build images with multi-stage Dockerfiles. Copying the lockfile first keeps the npm ci layer cached, the build stage compiles TypeScript, and the runtime stage on a slim or distroless base gets only production dependencies and dist, running as a non-root user with exec-form CMD so SIGTERM reaches Node. CI scans the image, generates an SBOM and pushes it to ECR tagged with the commit SHA. The same image runs in every environment with config and secrets injected at runtime, and docker compose mirrors it locally with Postgres, Redis and LocalStack.`,
  related: ['orchestration', 'cicd', 'security', 'config'],
  connects: [
    { s: 'orchestration', dir: 'out', how: 'Images run as ECS tasks / K8s pods', why: 'Runtime platform.' },
    { s: 'cicd', dir: 'in', how: 'Build once, tag SHA, push to ECR', why: 'Promotable artifacts.' },
    { s: 'security', dir: 'out', how: 'Image scanning, SBOM, signing', why: 'Supply-chain safety.' },
    { s: 'aws/lambda', dir: 'out', how: 'Container image functions', why: 'Heavy native deps.' },
    { s: 'node/errors', dir: 'in', how: 'SIGTERM graceful shutdown', why: 'Clean stops.' },
    { s: 'node/modules', dir: 'in', how: 'Bundled output = smaller images', why: 'Less to ship.' },
  ],
};
