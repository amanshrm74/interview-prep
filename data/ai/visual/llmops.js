// LLMOps: a gateway that caches, routes and budgets; traces that explain cost and latency.
export default {
  card: {
    emoji: '🚕',
    hook: 'Every LLM call is a taxi ride paid by the kilometre (tokens). Share rides (cache), take the auto for short trips (small model), book the bus for bulk (batch).',
    facts: [
      'Levers: <b>prompt caching</b> of long shared prefixes, response caching, <b>model routing</b> (small → large), <b>batch</b> APIs (~50% off), shorter outputs.',
      'Latency: stream, parallelise independent calls, trim context, pick the smallest model that passes evals.',
      'Observe every call: tokens, cost, latency, model, prompt version, tenant, eval score (OpenTelemetry GenAI conventions).',
    ],
    trap: 'No per-tenant budgets or alerts: one runaway loop or abusive tenant triples the monthly bill overnight.',
  },
  scenarios: [
    {
      name: 'Cut cost & latency',
      engine: 'pipe',
      cfg: { stages: [{ id: 'req', label: 'request', tone: 'grey' }, { id: 'gw', label: 'LLM gateway', sub: 'budgets · keys · logging', tone: 'purple' }, { id: 'cache', label: 'cache', sub: 'prompt prefix + answers', tone: 'green' }, { id: 'route', label: 'router', sub: 'small vs large model', tone: 'amber' }, { id: 'model', label: 'model / batch queue', tone: 'blue' }] },
      steps: [
        { text: 'Every call goes through a <b>gateway</b> that enforces per-tenant budgets and logs usage.', token: 'gw', status: { req: 'ok', gw: 'ok' }, flow: ['req>gw'] },
        { text: 'A repeated FAQ question <b>hits the cache</b>: no model call, a few ms.', token: 'cache', status: { req: 'ok', gw: 'ok', cache: 'done' }, flow: ['gw>cache'], labels: { cache: 'hit · ₹0' } },
        { text: 'Easy requests are <b>routed</b> to a small model; hard ones (long documents, reasoning) to a large one.', token: 'route', status: { req: 'ok', gw: 'ok', cache: 'ok', route: 'ok' }, flow: ['cache>route'], labels: { cache: 'miss', route: '80% → small model' } },
        { text: 'Bulk reprocessing goes to a <b>batch</b> queue at about half price. Long shared system prompts use <b>prompt caching</b>.', token: 'model', status: { req: 'ok', gw: 'ok', cache: 'ok', route: 'ok', model: 'done' }, flow: ['route>model'], labels: { model: 'batch: −50%' }, note: '+Cheapest token is the one you don\'t send.' },
      ],
    },
    {
      name: 'Observe',
      engine: 'lanes',
      cfg: { max: 7, unit: 'd', tick: 1, lanes: [{ id: 'a', label: 'tenant A spend', tone: 'blue' }, { id: 'b', label: 'tenant B spend', tone: 'red' }] },
      steps: [
        { text: 'Each call emits a trace: tokens, cost, latency, model, prompt version, tenant.', bars: [{ lane: 'a', from: 0, to: 7, t: 'steady ₹2k/day', tone: 'blue' }, { lane: 'b', from: 0, to: 4, t: '₹1k/day', tone: 'green' }] },
        { text: 'A dashboard shows tenant B\'s spend jumping <b>300%</b> on day 4. An alert fires.', '+bars': [{ lane: 'b', from: 4, to: 7, t: '₹4k/day ↑300%', tone: 'red' }], marks: [{ at: 4, t: '!alert' }] },
        { text: 'The trace shows why: a new prompt version re-sends the whole chat history on every call. Trim it and add a budget cap.', note: '^Cost per feature, per tenant, per prompt version: otherwise you\'re flying blind.' },
      ],
    },
  ],
};
