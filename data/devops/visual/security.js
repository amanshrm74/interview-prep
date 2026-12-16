// DevSecOps: checks at every station of the pipeline, and a malicious package stopped by layers.
export default {
  engine: 'pipe',
  card: {
    emoji: '🧪',
    hook: 'Your restaurant\'s ingredients come from hundreds of suppliers (npm, base images, Actions). Check deliveries at the door, keep a list of what went into each dish, and give staff only the keys they need.',
    facts: [
      'In CI: <b>secret scanning</b>, SAST, dependency (SCA) and IaC scans; image scan, <b>SBOM</b>, signing.',
      'Deploy with <b>OIDC</b> short-lived roles (no long-lived AWS keys in CI); runtime roles with least privilege.',
      'Supply chain: lockfiles + <code>npm ci</code>, pinned Action SHAs, provenance, cooldown before adopting brand-new versions.',
    ],
    trap: 'Long-lived <code>AWS_ACCESS_KEY_ID</code> secrets in CI: one leaked log or compromised Action = full account access.',
  },
  scenarios: [
    {
      name: 'Secure pipeline',
      cfg: { stages: [{ id: 'pr', label: 'pull request', tone: 'grey' }, { id: 'scan', label: 'secrets · SAST · deps · IaC', tone: 'purple' }, { id: 'img', label: 'image scan + SBOM', tone: 'amber' }, { id: 'sign', label: 'sign', sub: 'cosign / provenance', tone: 'pink' }, { id: 'oidc', label: 'deploy via OIDC role', sub: 'short-lived, scoped', tone: 'blue' }, { id: 'run', label: 'least-privilege runtime', tone: 'green' }] },
      steps: [
        { text: 'A PR runs secret scanning, static analysis, dependency and infrastructure checks.', token: 'scan', status: { pr: 'ok', scan: 'ok' }, flow: ['pr>scan'] },
        { text: 'The built image is scanned, gets an <b>SBOM</b> (what\'s inside) and is <b>signed</b>.', token: 'sign', status: { pr: 'ok', scan: 'ok', img: 'ok', sign: 'ok' }, flow: ['scan>img', 'img>sign'] },
        { text: 'CI deploys through a scoped <b>OIDC</b> role: no stored AWS keys. The task role can only touch its own resources.', token: 'run', status: { pr: 'ok', scan: 'ok', img: 'ok', sign: 'ok', oidc: 'ok', run: 'done' }, flow: ['sign>oidc', 'oidc>run'] },
      ],
    },
    {
      name: 'Malicious package',
      cfg: { stages: [{ id: 'npm', label: 'compromised version', sub: 'left-pad@9.9.9 (1 hour old)', tone: 'red' }, { id: 'lock', label: 'lockfile + npm ci', tone: 'blue' }, { id: 'cool', label: 'version cooldown', sub: '7 days', tone: 'purple' }, { id: 'egress', label: 'no secrets / egress', sub: 'CI sandbox', tone: 'amber' }, { id: 'safe', label: 'build unaffected', tone: 'green' }] },
      steps: [
        { text: 'A popular package publishes a <b>malicious version</b> with a post-install script that steals tokens.', token: 'npm', status: { npm: 'err' } },
        { text: 'The <b>lockfile</b> pins the old version; <code>npm ci</code> installs exactly that.', token: 'lock', status: { npm: 'err', lock: 'block' }, labels: { lock: 'pinned 1.3.0' } },
        { text: 'Renovate\'s <b>cooldown</b> waits 7 days before proposing new versions, by which time the bad one is pulled.', token: 'cool', status: { npm: 'err', lock: 'block', cool: 'block' } },
        { text: 'Even if it ran, CI has <b>no long-lived secrets</b> and restricted egress. Layers, not luck.', token: 'safe', status: { npm: 'err', lock: 'block', cool: 'block', egress: 'ok', safe: 'done' }, note: '+Defence in depth for the supply chain.' },
      ],
    },
  ],
};
