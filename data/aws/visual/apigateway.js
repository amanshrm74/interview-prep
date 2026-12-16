// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🚪',
    hook: 'The front door and receptionist for your APIs: checks IDs, enforces limits, and routes each visitor to the right room.',
    facts: [
      '<b>HTTP API</b> (cheaper, faster, JWT auth) vs <b>REST API</b> (usage plans, API keys, request validation, WAF, caching).',
      'Auth: JWT/Cognito authorizers, Lambda authorizers, IAM. Throttling per route/stage and usage plans.',
      'Hard limit: <b>29 s</b> integration timeout by default (raisable for REST regional/private), 10 MB payload; long jobs go async.',
    ],
    trap: 'Doing long work synchronously behind API Gateway: return 202 + a job id and process via a queue instead.',
  },
};
