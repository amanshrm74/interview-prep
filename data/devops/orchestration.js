export default {
  title: 'Container orchestration',
  brain: `An orchestrator is a <b>restaurant floor manager</b> for containers. You say "I want 4 healthy waiters for the orders service". The manager <b>places</b> them where there's room, <b>replaces</b> any who collapse (failed health checks), <b>adds more</b> when it gets busy (autoscaling), and <b>introduces new staff gradually</b> during shift changes (rolling deploys). You declare the <b>desired state</b>, and the orchestrator constantly works to make reality match it.`,
  resume: `ECS/Fargate services behind ALBs for long-running Node APIs and Socket.io servers, versus Lambda for event-driven work. Interviewers ask "ECS vs EKS vs Lambda?", "what are pods, deployments and services in Kubernetes?" and "how does autoscaling work?"`,
  scene: {
    nodes: [
      { id: 'want', text: 'desired state\norders-api: 4 tasks · 0.5 vCPU · 1 GB', tone: 'purple', w: 2.7, pos: [-4.6, -2.4], size: 1, mpos: [0, -8] },
      { id: 'ctrl', icon: 'ecs', label: 'Scheduler / control plane', pos: [-4.6, 1.4], mpos: [0, -5] },
      { id: 'alb', icon: 'elb', label: 'ALB target group', pos: [-1, 0], mpos: [0, -2.4] },
      { id: 't1', icon: 'fargate', label: 'task AZ-a', pos: [2.6, -3.6], mpos: [-2.2, 0.4] },
      { id: 't2', icon: 'fargate', label: 'task AZ-b', pos: [2.4, 0], mpos: [0, 0.8] },
      { id: 't3', icon: 'fargate', label: 'task AZ-c', pos: [2.6, 3.6], mpos: [2.2, 0.4] },
      { id: 'as', icon: 'cloudwatch', label: 'Autoscaling: CPU 60%', pos: [5.8, 0], mpos: [0, 3.6] },
    ],
    links: [['want', 'ctrl'], ['ctrl', 't1'], ['ctrl', 't2'], ['ctrl', 't3'], ['alb', 't1'], ['alb', 't2'], ['alb', 't3'], ['as', 'ctrl', { dashed: true, bend: 0.6 }]],
    scenarios: [
      {
        name: 'Self-healing',
        steps: [
          { text: 'You declare the service: image, CPU/memory, desired count, health check, spread across AZs.', flows: [{ from: 'want', to: 'ctrl', kind: 'data' }] },
          { text: 'The scheduler places tasks; the ALB routes only to tasks passing health checks.', flows: [{ from: 'ctrl', to: 't1' }, { from: 'ctrl', to: 't2' }, { from: 'ctrl', to: 't3' }, { from: 'alb', to: 't2', at: 0.9 }] },
          { text: 'A task crashes (OOM). Health check fails → ALB stops routing → scheduler starts a replacement. No human needed.', flows: [{ from: 'alb', to: 't3', kind: 'fail', label: 'unhealthy' }, { from: 'ctrl', to: 't3', kind: 'res', label: 'replace', at: 1 }], badges: { t3: '!OOM → replaced' } },
        ],
      },
      {
        name: 'Autoscaling',
        steps: [
          { text: 'Lunchtime traffic: average CPU rises above the 60% target.', flows: [{ from: 'alb', to: 't1', count: 3, gap: 0.15 }, { from: 'alb', to: 't2', count: 3, gap: 0.15 }], badges: { as: 'CPU 85%' } },
          { text: 'Target tracking increases desired count; new tasks start, pass health checks and join the target group.', flows: [{ from: 'as', to: 'ctrl', kind: 'event', label: '4 → 7', bend: 0.6 }] },
          { text: 'After lunch it scales in gradually (cooldowns) — with graceful shutdown so in-flight requests finish.', flows: [{ from: 'ctrl', to: 't3', kind: 'res', label: 'drain & stop' }] },
        ],
      },
    ],
  },
  limits: [
    ['ECS', 'AWS-native orchestration; task definitions, services, capacity on Fargate or EC2'],
    ['EKS / Kubernetes', 'Pods, Deployments, Services, Ingress, ConfigMaps/Secrets, HPA; huge ecosystem; more to operate'],
    ['Kubernetes versions', 'Minor releases roughly 3× a year, ~14 months of patch support each; 1.37 (Aug 2026) is the newest, 1.38 planned for Dec 16, 2026'],
    ['Lambda', 'No servers or containers to manage; per-request scaling; 15-minute limit'],
    ['Health', 'Liveness (restart me) vs readiness (send me traffic) probes'],
  ],
  concepts: [
    { h: 'Desired state & reconciliation', html: '<p>You declare what should run; controllers continuously compare and correct — restarting, rescheduling, scaling.</p>' },
    { h: 'Kubernetes vocabulary', html: '<ul><li><b>Pod</b>: one or more containers scheduled together</li><li><b>Deployment</b>: desired replicas + rolling updates</li><li><b>Service</b>: stable virtual IP/DNS for pods</li><li><b>Ingress / Gateway</b>: HTTP routing in</li><li><b>HPA</b>: horizontal autoscaling</li></ul>' },
    { h: 'ECS vs EKS vs Lambda', html: '<p>Lambda for event-driven and spiky workloads; ECS/Fargate for long-running containers with minimal ops; EKS when you need Kubernetes portability/ecosystem and have platform capacity.</p>' },
    { h: 'Resource sizing', html: '<p>Set CPU/memory requests and limits; Node memory flags below container limits; right-size from metrics.</p>' },
    { h: 'Stateless services', html: '<p>Tasks come and go — sessions, files and caches go to Redis/S3/DBs; WebSocket servers need sticky routing or a pub/sub backplane.</p>' },
  ],
  use: [
    'ECS/Fargate for steady APIs, workers, WebSocket servers',
    'EKS for platform teams standardising on Kubernetes',
    'Autoscaling on CPU, requests or queue depth',
  ],
  avoid: [
    'Kubernetes for a handful of services without a platform team',
    'Local disk or in-memory state in tasks',
    'Missing health checks / resource limits',
  ],
  failures: [
    { w: 'Crash-loop', why: 'Bad config or failing liveness probe.', fix: 'Fix config; separate liveness from readiness; startup probes.' },
    { w: 'OOMKilled tasks', why: 'Heap bigger than container memory.', fix: '--max-old-space-size below limit; fix leaks.' },
    { w: 'Traffic to unready tasks', why: 'No readiness check.', fix: 'Readiness/health checks before routing.' },
    { w: 'Scaling too slow', why: 'Wrong metric (CPU for I/O-bound).', fix: 'Scale on requests/queue depth.' },
  ],
  qa: [
    { q: 'ECS vs EKS vs Lambda — how do you choose?', a: '<p>Lambda for event-driven, spiky or low-traffic workloads with short executions; ECS on Fargate for long-running containers with the least operational overhead on AWS; EKS when Kubernetes portability, tooling or an existing platform team justifies the extra complexity.</p>' },
    { q: 'Explain pods, deployments and services.', a: '<p>A pod is the smallest deployable unit — one or more containers sharing network and storage. A deployment manages a set of identical pods (replicas, rolling updates, rollbacks). A service gives those pods a stable network identity and load-balances across them.</p>' },
    { q: 'Liveness vs readiness probes?', a: '<p>Readiness says whether a container should receive traffic (temporarily not ready during warm-up or overload). Liveness says whether it should be restarted (stuck). Mixing them up causes restart loops or traffic to unready instances.</p>' },
  ],
  pitch: `With orchestration I declare the desired state, such as four tasks with this image, CPU and memory, spread across AZs and passing health checks, and the orchestrator keeps reality matching it. It restarts crashed tasks, routes only to healthy ones, rolls out new versions gradually and autoscales. On AWS I default to ECS on Fargate for long-running Node APIs and Socket.io servers, Lambda for event-driven work, and EKS only when a platform team needs Kubernetes. Services stay stateless, health checks separate readiness from liveness, and scaling uses the metric that matters, which is often requests or queue depth rather than CPU.`,
  related: ['docker', 'deploy', 'config', 'node/workers'],
  connects: [
    { s: 'docker', dir: 'in', how: 'Runs the images', why: 'Containers as the unit.' },
    { s: 'deploy', dir: 'out', how: 'Rolling / blue-green on ECS', why: 'Safe releases.' },
    { s: 'node/workers', dir: 'in', how: 'Scale processes as tasks', why: 'Horizontal scaling.' },
    { s: 'reliability/ha', dir: 'out', how: 'Spread across AZs, N+1', why: 'Survive AZ loss.' },
    { s: 'aws/vpc', dir: 'in', how: 'Tasks in private subnets', why: 'Network isolation.' },
    { icon: 'eks', name: 'Amazon EKS', dir: 'out', how: 'Managed Kubernetes', why: 'When K8s is the standard.' },
  ],
  viz: [
    { nodes: [['d', null, 'desired: 4', 0, 0.8, { tone: 'purple' }], ['a', null, 'actual: 3', 2.6, 0.8, { tone: 'red' }], ['f', null, 'start 1', 5.2, 0.8, { tone: 'green' }]], edges: [['d', 'a', 'req', 'compare'], ['a', 'f', 'res', 'reconcile']] },
    { nodes: [['dep', null, 'Deployment', 0, 0.8, { tone: 'purple' }], ['p1', null, 'Pod', 2.6, 0, { tone: 'blue' }], ['p2', null, 'Pod', 2.6, 1.6, { tone: 'blue' }], ['svc', null, 'Service', 5, 0.8, { tone: 'green' }]], edges: [['dep', 'p1', 'res'], ['dep', 'p2', 'res'], ['svc', 'p1', 'req'], ['svc', 'p2', 'req']] },
    { nodes: [['l', 'lambda', 'Lambda', 0, 0.8], ['e', 'fargate', 'ECS Fargate', 2.4, 0.8], ['k', 'eks', 'EKS', 4.8, 0.8]], notes: [[2.4, 2.1, 'less ops ← → more control']] },
    { nodes: [['r', null, 'requests', 0, 0.8, { tone: 'amber' }], ['m', null, 'mem limit 1 GB\nheap 768 MB', 3.2, 0.8, { tone: 'blue' }]] },
    { nodes: [['t', 'fargate', 'task', 0, 0.8], ['r', 'r-redis', 'sessions', 3, 0], ['s', 's3', 'files', 3, 1.6]], edges: [['t', 'r', 'data'], ['t', 's', 'data']] },
  ],
};
