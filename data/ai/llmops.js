export default {
  title: 'LLMOps: cost, latency, observability',
  brain: `Every LLM call is a <b>taxi ride paid by the kilometre</b>. Kilometres are tokens, in and out, and bigger models charge more per kilometre. To keep the bill sane you <b>share rides</b> (cache repeated prompt prefixes and answers), take the <b>auto-rickshaw for short trips</b> (route easy requests to small models), avoid detours (trim context, cap output length), and keep a <b>trip log</b> (tracing) so you know who spent what, how long it took and whether the passenger arrived happy.`,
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
  pitch: `Every LLM call goes through a gateway that enforces budgets and rate limits and emits a trace: model, prompt version, tokens, cost, time to first token and whether the cache was hit. To control cost I trim context, cap output, cache stable prompt prefixes and repeated answers, route easy tasks to small models with escalation, and run bulk re-processing through batch APIs. For latency, I stream, parallelise and keep prompts cache-friendly. Cost always sits next to quality metrics, so I can show a cheaper setup didn't hurt outcomes, for example by tracking cost and accuracy per document.`,
  related: ['apis', 'evals', 'llm', 'aws/cloudwatch'],
  connects: [
    { s: 'apis', dir: 'in', how: 'Gateway in front of providers', why: 'Central control point.' },
    { s: 'data/caching', dir: 'out', how: 'Response & semantic caches in Redis', why: 'Skip repeated calls.' },
    { s: 'aws/cloudwatch', dir: 'out', how: 'Metrics, dashboards, anomaly alarms', why: 'Visibility on spend & latency.' },
    { s: 'aws/sqs', dir: 'out', how: 'Queue batch workloads', why: 'Cheaper, smoother throughput.' },
    { s: 'evals', dir: 'in', how: 'Quality beside cost', why: 'Prove optimisations are safe.' },
    { s: 'reliability/ratelimit', dir: 'in', how: 'Per-tenant token budgets', why: 'Protect spend and quotas.' },
  ],
};
