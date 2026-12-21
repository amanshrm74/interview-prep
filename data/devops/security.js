export default {
  title: 'DevSecOps & supply chain',
  brain: `Your app is a <b>restaurant</b>, and most of its ingredients come from <b>suppliers</b>: hundreds of npm packages, base images and GitHub Actions. DevSecOps means checking ingredients at the <b>delivery door</b> (dependency and image scanning), keeping an <b>ingredients list</b> (SBOM), giving each cook <b>only the keys they need</b> (least privilege), never leaving the safe code on a sticky note (secret scanning), and doing it on <b>every delivery</b>, automatically in the pipeline, not once a year.`,
  limits: [
    ['SAST', 'Static analysis of source (CodeQL, Semgrep)'],
    ['SCA', 'Dependency vulnerabilities & licences (npm audit, Dependabot, Snyk)'],
    ['DAST', 'Testing the running app (OWASP ZAP)'],
    ['Supply chain', 'SBOM (SPDX/CycloneDX), signing (Sigstore/cosign), SLSA provenance, pinned dependencies & actions'],
    ['AWS', 'IAM least privilege, OIDC for CI, KMS, Secrets Manager, WAF, Inspector, GuardDuty, CloudTrail, Security Hub'],
  ],
  concepts: [
    { h: 'Shift left, automate', html: '<p>Security checks run on every PR and build, fail fast with clear fixes, and don\'t depend on a yearly audit.</p>' },
    { h: 'Dependency hygiene', html: '<p>Lockfiles + npm ci, automated update PRs with tests, remove unused deps, review new dependencies, delay adopting brand-new releases, and pin GitHub Actions to commit SHAs.</p>' },
    { h: 'Least privilege', html: '<p>One role per function/service with only needed actions on specific resources (CDK grant methods), separate accounts per environment, no wildcard admin roles in CI.</p>' },
    { h: 'Application security', html: '<p>Input validation, parameterised queries, authz on every endpoint, rate limiting, secure headers, dependency on OWASP Top 10 awareness — plus OWASP LLM Top 10 for AI features.</p>' },
    { h: 'Detect & respond', html: '<p>CloudTrail for audit, GuardDuty for threats, Inspector for vulnerable images/Lambdas, alerts routed like any incident, and a key-rotation runbook.</p>' },
  ],
  use: [
    'Every repository and pipeline',
    'OIDC for all CI → cloud access',
    'SBOMs and signing for shipped images',
  ],
  avoid: [
    'Long-lived access keys in CI',
    'Wildcard IAM policies',
    'Ignoring scanner output until it\'s thousands of findings',
  ],
  failures: [
    { w: 'Leaked AWS keys abused', why: 'Static keys in CI or repo.', fix: 'OIDC, secret scanning, rotate.' },
    { w: 'Compromised dependency executed', why: 'Floating versions, install scripts.', fix: 'Lockfile, cooldowns, script controls, pinned actions.' },
    { w: 'Public S3 bucket', why: 'Manual config / no policy checks.', fix: 'IaC + Block Public Access + policy checks.' },
    { w: 'Alert fatigue from scanners', why: 'Untriaged findings.', fix: 'Prioritise exploitable/critical; SLAs to fix.' },
  ],
  qa: [
    { q: 'How do you secure a CI/CD pipeline?', a: '<p>OIDC short-lived roles instead of stored keys, least-privilege permissions per job, pinned actions and dependencies, secret scanning, SAST/SCA/IaC/image scans as required checks, protected branches and environments with approvals, signed artifacts with SBOMs, and audit logs.</p>' },
    { q: 'SAST vs DAST vs SCA?', a: '<p>SAST analyses source code for vulnerabilities without running it; DAST probes the running application from outside; SCA inventories third-party dependencies for known vulnerabilities and licence risks.</p>' },
    { q: 'What is a software supply-chain attack?', a: '<p>Compromising something you depend on — an npm package, a base image, a CI action, a build system — so malicious code reaches you through trusted channels. Defend with lockfiles, pinning, scanning, SBOMs, signing/provenance, minimal CI permissions and short-lived credentials.</p>' },
  ],
  pitch: `Security runs on every PR. Secret scanning, CodeQL, dependency scanning and IaC policy checks are required checks. Images get scanned, an SBOM and a signature. CI reaches AWS only through OIDC roles scoped to the deploy, so no long-lived keys exist to leak. For the npm supply chain I rely on lockfiles with npm ci, automated update PRs that run the tests, pinned GitHub Actions and caution with brand-new releases. At runtime every Lambda or task has its own least-privilege role, data is encrypted with KMS, and Inspector, GuardDuty and CloudTrail feed alerts into the same on-call process as everything else.`,
  related: ['cicd', 'config', 'iac', 'docker'],
  connects: [
    { s: 'cicd', dir: 'in', how: 'Scans as required pipeline steps', why: 'Shift left.' },
    { s: 'config', dir: 'in', how: 'Secrets management & no static keys', why: 'Credentials hygiene.' },
    { s: 'iac', dir: 'in', how: 'Policy-as-code checks', why: 'Secure infra by default.' },
    { s: 'docker', dir: 'in', how: 'Image scanning, non-root, SBOM', why: 'Container security.' },
    { s: 'ai/guardrails', dir: 'out', how: 'OWASP LLM Top 10', why: 'Security for AI features.' },
    { icon: 'waf', name: 'AWS WAF / Shield', dir: 'out', how: 'Edge protection', why: 'Block common attacks.' },
  ],
};
