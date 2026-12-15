export default {
  title: 'LLMOps: cost, latency, observability',
  brain: `Every LLM call is a <b>taxi ride paid by the kilometre</b>. Kilometres are tokens, in and out, and bigger models charge more per kilometre. To keep the bill sane you <b>share rides</b> (cache repeated prompt prefixes and answers), take the <b>auto-rickshaw for short trips</b> (route easy requests to small models), avoid detours (trim context, cap output length), and keep a <b>trip log</b> (tracing) so you know who spent what, how long it took and whether the passenger arrived happy.`,
  resume: `Cost per processed loan document and latency per page were real constraints in your pipeline. Your Datadog/CloudWatch background maps onto LLM observability. Expect "how do you control LLM costs?", "how do you reduce latency?" and "what do you monitor for an LLM feature in production?"`,
  scene: {
    nodes: [
      { id: 'req', icon: 'r-users', label: 'Requests', pos: [-6.4, 0], mpos: [0, -8.8] },
      { id: 'gw', text: 'LLM gateway\nbudgets · rate limits · routing', tone: 'amber', w: 2.2, pos: [-3, 0], size: 1.05, mpos: [0, -5.6] },
      { id: 'cache', icon: 'r-redis', label: 'Response / semantic cache', pos: [-1.2, -3.2], mpos: [-2.2, -3] },
      { id: 'small', icon: 'bedrock', label: 'Small fast model (80%)', pos: [1.8, -1.6], mpos: [0, -2.4] },
      { id: 'big', icon: 'bedrock', label: 'Large model (hard 20%)', pos: [1.8, 2.2], mpos: [2.2, -0.2] },
      { id: 'batch', icon: 'sqs', label: 'Batch queue (non-urgent)', pos: [-1.2, 3.2], mpos: [-2.2, 0.6] },
      { id: 'obs', icon: 'cloudwatch', label: 'Traces: tokens · ₹ · latency · quality', pos: [4.6, 0], mpos: [0, 3.6] },
    ],
    links: [['req', 'gw'], ['gw', 'cache'], ['gw', 'small'], ['gw', 'big'], ['gw', 'batch'], ['small', 'obs'], ['big', 'obs']],
    scenarios: [
      {
        name: 'Cut cost & latency',
        steps: [
          { text: 'Every call goes through a gateway that enforces per-user/tenant budgets and rate limits.', flows: [{ from: 'req', to: 'gw', count: 4, gap: 0.15 }] },
          { text: 'Repeated questions hit a <b>cache</b>; long stable prefixes (system prompt, examples, docs) use provider <b>prompt caching</b> — cheaper and faster input tokens.', flows: [{ from: 'gw', to: 'cache', kind: 'req' }, { from: 'cache', to: 'gw', kind: 'res', label: 'hit', at: 0.7 }] },
          { text: 'A router sends easy requests (classification, short answers) to a <b>small model</b> and only hard ones to the large model.', flows: [{ from: 'gw', to: 'small', count: 3, gap: 0.2 }, { from: 'gw', to: 'big', at: 0.4 }] },
          { text: 'Non-urgent bulk work (re-processing 50k documents) goes to a <b>batch</b> queue/API at lower price and off-peak.', flows: [{ from: 'gw', to: 'batch', kind: 'msg', count: 2, gap: 0.3 }] },
        ],
      },
      {
        name: 'Observe',
        steps: [
          { text: 'Each call emits a trace: model, prompt version, input/output tokens, cost, latency (time-to-first-token and total), cache hit, user/tenant.', flows: [{ from: 'small', to: 'obs', kind: 'log' }, { from: 'big', to: 'obs', kind: 'log' }] },
          { text: 'Dashboards show cost per feature/tenant and p95 latency; alerts fire on spend anomalies or error/429 spikes.', badges: { obs: '!spend +300% tenant 17' }, focus: ['obs'] },
          { text: 'Quality signals (eval scores, feedback, review rate) sit next to cost — so you can prove a cheaper model didn\'t hurt outcomes.', focus: ['obs', 'small'] },
        ],
      },
    ],
  },
  limits: [
    ['Cost drivers', 'Input tokens × price + output tokens × (usually higher) price; reasoning tokens billed as output'],
    ['Prompt caching', 'Discounted, faster reuse of identical prompt prefixes (OpenAI, Bedrock, others)'],
    ['Batch APIs', 'Asynchronous batch processing at reduced price for non-urgent jobs'],
    ['Latency metrics', 'Time to first token (TTFT), tokens/second, total latency, p95/p99'],
    ['Bedrock options', 'On-demand, provisioned throughput, cross-region inference profiles, batch inference, intelligent prompt routing'],
  ],
  concepts: [
    { h: 'Know your unit economics', html: '<p>Cost per request, per document, per resolved ticket. Multiply by volume before launch; set budgets and alerts.</p>' },
    { h: 'Reduce tokens', html: '<p>Trim context (better retrieval, fewer chunks), shorter system prompts, cap output length, structured outputs instead of prose, summarise long histories.</p>' },
    { h: 'Model routing & cascades', html: '<p>Small model first, escalate on low confidence; or route by task type. Validate with evals that quality holds.</p>' },
    { h: 'Latency', html: '<p>Stream for perceived speed, parallelise independent calls, cache, use smaller/faster models, keep prompts cacheable, place inference close to users.</p>' },
    { h: 'Observability', html: '<p>Trace every call with prompt version and tokens (OpenTelemetry GenAI conventions, Langfuse/LangSmith, Datadog LLM observability, CloudWatch). Log carefully around PII.</p>' },
  ],
  use: [
    'An LLM gateway layer for every production integration',
    'Caching + routing + batch for cost',
    'Cost and quality dashboards per feature',
  ],
  avoid: [
    'Largest model for every call by default',
    'Unbounded output lengths and context stuffing',
    'Launching without a cost estimate and budget alerts',
  ],
  failures: [
    { w: 'Surprise bill', why: 'No budgets; runaway loop or abuse.', fix: 'Per-tenant budgets, rate limits, anomaly alerts.' },
    { w: 'Slow responses', why: 'Huge prompts, no streaming, sequential calls.', fix: 'Trim, stream, parallelise, cache.' },
    { w: 'Cheaper model hurt quality unnoticed', why: 'No quality metrics beside cost.', fix: 'Evals + feedback in the same dashboards.' },
    { w: 'Can\'t explain a bad answer', why: 'No trace of prompt/context/version.', fix: 'Full request tracing with versions.' },
  ],
  qa: [
    { q: 'How do you control LLM costs?', a: '<p>Measure unit cost, then: trim input (better retrieval, shorter prompts), cap output, prompt caching for stable prefixes, response caching, route easy tasks to smaller models with escalation, batch APIs for non-urgent work, and per-tenant budgets and alerts — validating with evals that quality holds.</p>' },
    { q: 'How do you reduce latency of LLM features?', a: '<p>Stream output, reduce prompt size, use faster/smaller models where possible, run independent calls in parallel, cache, keep prefixes cache-friendly, and move heavy work to async jobs with notifications.</p>' },
    { q: 'What do you monitor for an LLM feature?', a: '<p>Per call: model, prompt version, tokens, cost, TTFT and total latency, errors/429s, cache hits, guardrail interventions. Per feature: cost per unit, p95 latency, eval scores on sampled traffic, user feedback and business outcomes.</p>' },
  ],
  pitch: `Every LLM call goes through a gateway that enforces budgets and rate limits and emits a trace: model, prompt version, tokens, cost, time to first token and whether the cache was hit. To control cost I trim context, cap output, cache stable prompt prefixes and repeated answers, route easy tasks to small models with escalation, and run bulk re-processing through batch APIs. For latency, I stream, parallelise and keep prompts cache-friendly. Cost always sits next to quality metrics, so I can show a cheaper setup didn't hurt outcomes, the way we tracked cost and accuracy per loan document.`,
  related: ['apis', 'evals', 'llm', 'aws/cloudwatch'],
  connects: [
    { s: 'apis', dir: 'in', how: 'Gateway in front of providers', why: 'Central control point.' },
    { s: 'data/caching', dir: 'out', how: 'Response & semantic caches in Redis', why: 'Skip repeated calls.' },
    { s: 'aws/cloudwatch', dir: 'out', how: 'Metrics, dashboards, anomaly alarms', why: 'Visibility on spend & latency.' },
    { s: 'aws/sqs', dir: 'out', how: 'Queue batch workloads', why: 'Cheaper, smoother throughput.' },
    { s: 'evals', dir: 'in', how: 'Quality beside cost', why: 'Prove optimisations are safe.' },
    { s: 'reliability/ratelimit', dir: 'in', how: 'Per-tenant token budgets', why: 'Protect spend and quotas.' },
  ],
  viz: [
    { nodes: [['i', null, 'input tokens × ₹', 0, 0, { tone: 'blue' }], ['o', null, 'output tokens × ₹₹', 0, 1.6, { tone: 'purple' }], ['c', null, 'cost / request', 3.2, 0.8, { tone: 'amber' }]], edges: [['i', 'c', 'data'], ['o', 'c', 'data']] },
    { nodes: [['b', null, '20 chunks, 3k-word answer', 0, 0.8, { tone: 'red' }], ['g', null, '5 chunks, JSON answer', 3.4, 0.8, { tone: 'green' }]], edges: [['b', 'g', 'res', 'trim']] },
    { nodes: [['r', null, 'request', 0, 0.8, { tone: 'grey' }], ['s', 'bedrock', 'small model', 2.6, 0, ], ['l', 'bedrock', 'large model', 2.6, 1.6]], edges: [['r', 's', 'req', 'easy'], ['s', 'l', 'req', 'low confidence']] },
    { nodes: [['s', null, 'stream', 0, 0.8, { tone: 'green' }], ['p', null, 'parallel calls', 2, 0.8, { tone: 'blue' }], ['c', null, 'cache', 4, 0.8, { tone: 'purple' }]] },
    { nodes: [['t', null, 'trace: model · prompt v ·\ntokens · ₹ · TTFT', 0, 0.8, { tone: 'amber' }], ['d', 'cloudwatch', 'dashboards & alerts', 3.6, 0.8]], edges: [['t', 'd', 'log']] },
  ],
};
