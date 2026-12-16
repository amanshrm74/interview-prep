// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🗺️',
    hook: 'A visual flowchart that actually runs: each box is a step with its own retries, branches and timeouts, and you can see where every order is.',
    facts: [
      'States: Task, Choice, Parallel, Map, Wait; <b>Retry/Catch per step</b>; direct integrations with 200+ AWS services.',
      '<b>Standard</b> (up to 1 year, exactly-once, audit history) vs <b>Express</b> (high-volume, ≤ 5 min, at-least-once).',
      'Sagas with compensations, human approval with task tokens, Distributed Map for huge batch jobs.',
    ],
    trap: 'Chaining Lambdas that call each other directly: you lose visibility, retries per step and timeouts. Orchestrate instead.',
  },
};
