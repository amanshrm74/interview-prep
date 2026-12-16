export default {
  card: {
    emoji: '🧑‍💼',
    hook: 'A floor manager for containers: "I want 4 healthy waiters." It places them, replaces any who collapse, and adds more at lunchtime.',
    facts: [
      'Declare <b>desired state</b> (task count, CPU/memory); the scheduler spreads tasks across AZs behind a load balancer.',
      '<b>Health checks</b> (LB + container) replace unhealthy tasks; <b>autoscaling</b> on CPU, request count or queue depth.',
      'ECS + Fargate = no servers to manage; Kubernetes = more control and ecosystem, more to operate.',
    ],
    trap: 'Health checks that test dependencies (DB down → every task "unhealthy" → all replaced → a full outage). Liveness should test the process itself.',
  },
};
