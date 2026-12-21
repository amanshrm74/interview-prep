// Example project stories. A visitor's own stories are written from their resume (assets/js/resume.js).
// Everything in [brackets] is a detail only you know: replace it with what really happened, or drop the line.
// The lesson tabs (deep dives, challenges, counter-questions, numbers) and the visual are generated from PROJECTS.

export const PROJECTS = [
  {
    id: 'sqs',
    name: 'Polling service → Lambda + SQS migration',
    where: 'example',
    oneLiner: 'Replaced a polling service behind a business-critical document workflow with an event-driven Lambda + SQS design, without downtime or lost messages.',
    stack: 'Node.js · TypeScript · AWS Lambda · SQS (+DLQ) · CloudWatch / Datadog',
    arch: `BEFORE:  poller ([EC2 / container]) ──every [N s]──► DB / API: "anything new?" ──► process
AFTER:   producer ──► SQS queue ──(batch [10])──► Lambda (idempotent handler) ──► downstream
                         │ maxReceiveCount [3]                │ ReportBatchItemFailures
                         ▼                                     ▼
                        DLQ ──► alarm + redrive        metrics: queue age, DLQ depth, errors`,
    role: 'I owned the migration end to end: [design, implementation, the rollout plan and monitoring]. Team of [N].',
    star: {
      s: 'A critical document workflow ran on a polling service that [lagged under load, wasted compute when idle and occasionally double-processed when scaled out].',
      t: 'Move it to an event-driven design with no downtime and no lost messages.',
      a: 'SQS with a DLQ and Lambda with idempotent handlers; both systems ran in parallel while I compared outputs (shadow mode); the cutover went by [document type] behind a flag with a rollback switch; dashboards and alarms on queue age and DLQ depth.',
      r: '[N] messages a day; [processing lag from minutes to seconds]; [no lost messages]; [lower cost, no idle servers].',
      l: 'Parallel runs and phased cutovers became my default for risky migrations.',
    },
    challenges: [
      { w: 'Duplicate processing', why: 'SQS is at-least-once, and Lambda retries a failed batch.', fix: 'Idempotent handlers keyed on the document/message id (conditional write or a processed table), so a redelivery is a no-op.' },
      { w: 'Lambda overwhelmed the downstream', why: 'Lambda scaled out faster than the [database / third-party API] could take.', fix: 'Reserved concurrency plus batch size tuning, backoff on 429s, and [RDS Proxy] for database connections.' },
      { w: 'One bad message failed the whole batch', why: 'A thrown error retries all messages in the batch.', fix: 'Partial batch responses (ReportBatchItemFailures), a DLQ after [3] receives, an alarm on DLQ depth and a redrive once fixed.' },
      { w: 'Messages reprocessed while still running', why: 'Visibility timeout was shorter than the processing time.', fix: 'Visibility timeout ≥ 6× the function timeout, and long work split into smaller steps.' },
      { w: 'Risky cutover of a critical flow', why: 'Business ran on it daily; a bug would stop document processing.', fix: 'Shadow mode comparing old vs new outputs, then cutover per [document type] behind a flag with a rollback switch.' },
    ],
    numbers: [['SQS migration: volume', '[N] messages/day'], ['SQS migration: lag', '[minutes → seconds]'], ['SQS migration: DLQ after', '[3] receives']],
    qa: [
      { q: 'Why SQS and not EventBridge, SNS or Kinesis?', a: 'It was point-to-point work distribution: one consumer group, retries, a DLQ, and buffering when downstream is slow. That is exactly SQS. EventBridge/SNS are for fan-out to many subscribers; Kinesis for ordered, replayable high-throughput streams. None of those was the need.' },
      { q: 'How did you guarantee no messages were lost during the cutover?', a: 'Shadow mode first (both paths ran and I compared outputs), cutover per [document type] with a flag, idempotent handlers so overlap was harmless, a DLQ for failures, and reconciliation counts between the old and new systems until they matched for [N days].' },
      { q: 'What happens if the Lambda crashes halfway through a document?', a: 'The message isn\'t deleted, so it becomes visible again after the visibility timeout and is retried. Because the handler is idempotent and steps are recorded, the retry finishes the work instead of doubling it. After [3] failures it goes to the DLQ and alerts.' },
      { q: 'How did you choose batch size and concurrency?', a: 'From the downstream limit: max concurrency × batch size × per-item time must stay under what the [DB / API] can handle. I started conservative, load-tested, then raised it while watching queue age and downstream errors.' },
      { q: 'What did you monitor?', a: 'ApproximateAgeOfOldestMessage (lag), DLQ depth > 0, Lambda errors and throttles, duration, and downstream errors, with alarms routed to on-call via [PagerDuty].' },
      { q: 'Was it cheaper?', a: '[Yes/No, with numbers]. No idle pollers; we pay per message. At very high constant volume, a container consumer can be cheaper, and I\'d say that.' },
      { q: 'What would you do differently?', a: '[e.g. "build the reconciliation report before the first cutover, not after", or "add structured tracing across queue hops from day one"].' },
    ],
  },
  {
    id: 'ai',
    name: 'AI document pipeline',
    where: 'example',
    oneLiner: 'Classifies uploaded documents and extracts structured fields with an LLM, validates them, and sends only uncertain cases to human reviewers.',
    stack: 'Node.js · TypeScript · AWS (S3, Lambda/SQS) · OpenAI API · [OCR: Textract / other]',
    arch: `upload ──► S3 ──event──► queue ──► OCR / text extraction ([Textract])
                                        │
                     classify doc type (cheaper model) ──► extract fields (JSON schema / structured output)
                                        │
                     validate (rules: dates, amounts, cross-document checks) + confidence
                          │ confident                      │ uncertain / invalid
                          ▼                                ▼
                   auto-accept → core system        human review queue ──► corrections ──► eval set`,
    role: 'I [designed and built] the pipeline: [the processing stages, prompts and schemas, validation rules and the evaluation set]. Team of [N].',
    star: {
      s: 'Customer applications came with many documents ([pay slips, bank statements, IDs]) that reviewers checked and keyed in by hand, which was slow and error-prone.',
      t: 'Automate classification and extraction safely, so reviewers only touch documents that really need a human.',
      a: 'An event-driven pipeline: OCR, then LLM classification and schema-constrained extraction, then rule validation and confidence scores, with humans in the loop for uncertain cases. A labelled golden set measured field-level accuracy, and every prompt change ran against it.',
      r: '[X%] less manual review effort; [field accuracy X%]; [processing time per application from N to N].',
      l: 'With LLMs, the evaluation set is the product: without it, you can\'t tell if a change helped.',
    },
    challenges: [
      { w: 'Wrong or invented field values', why: 'LLMs hallucinate when text is unclear or a field is missing.', fix: 'Structured output against a JSON schema, "null if not present" instructions, rule validation (date formats, totals, cross-document checks), confidence thresholds, and human review below the threshold.' },
      { w: 'Proving it actually works', why: '"Looks good on 5 samples" isn\'t evidence.', fix: 'A labelled golden set of [N] documents, field-level precision/recall per document type, run on every prompt or model change as a regression gate; reviewer corrections added over time.' },
      { w: 'Cost and latency per document', why: 'Long multi-page documents mean many tokens.', fix: 'Classify with a cheaper model first, send only the relevant pages, cap tokens, cache repeated documents, and batch/parallelise with concurrency limits.' },
      { w: 'Sensitive financial data', why: 'These documents contain PII and financial details.', fix: 'Encryption, redaction in logs, provider settings with no training on our data, access control on the review UI, and retention rules.' },
      { w: 'Poor scans and new document types', why: 'Low OCR quality and formats the prompts never saw.', fix: 'Use OCR confidence as a signal to route to review; an "unknown type" class goes to humans; new types are added via schema + prompt + eval cases.' },
    ],
    numbers: [['AI pipeline: manual review saved', '[X%]'], ['AI pipeline: field accuracy', '[X%] on [N] labelled docs'], ['AI pipeline: cost per document', '[₹/$ X]']],
    qa: [
      { q: 'How did you measure that percentage?', a: '[Explain the real method, e.g. "share of documents auto-accepted without edits × average review time, compared with the month before launch", or "reviewer time logged per application"]. Know the baseline, the period and who reported it.' },
      { q: 'Why an LLM rather than template-based OCR?', a: 'Formats varied too much between [banks/employers] for templates to scale; an LLM handles layout variation and can classify too. Deterministic rules still validate the output, so we got flexibility without trusting it blindly.' },
      { q: 'How do you stop hallucinated values reaching the core system?', a: 'A schema-constrained output, "return null when absent", validation rules and cross-document checks, confidence thresholds, and human review for anything uncertain. Nothing reaches the core system without passing validation.' },
      { q: 'How do you change a prompt safely?', a: 'Prompts are versioned; every change runs against the golden set and must not lower field-level accuracy; then it is rolled out gradually with monitoring of the review-queue rate.' },
      { q: 'What if the LLM provider is down or slow?', a: 'Work is queued, so it waits and retries with backoff; timeouts per call; documents can fall back to the human queue; [a fallback model]. Nothing is lost because the queue is the buffer.' },
      { q: 'How would you add a new document type?', a: 'Add the class to the classifier, a schema and prompt for its fields, validation rules, and labelled examples to the eval set; ship when its accuracy meets the threshold.' },
      { q: 'What did reviewers think, and how did you get adoption?', a: '[Real answer, e.g. "we showed the extracted value next to the highlighted source text so they could verify in one click, and used their corrections to improve the prompts"].' },
    ],
  },
  {
    id: 'ratelimit',
    name: 'Redis token-bucket rate limiter',
    where: 'example',
    oneLiner: 'Per-user / per-key rate limiting shared across all API instances, built as an atomic Redis Lua token bucket.',
    stack: 'Node.js · TypeScript · Redis (Lua) · [API Gateway throttling for coarse limits]',
    arch: `request ──► API Gateway (coarse global throttling)
              ──► Node middleware ──EVALSHA token_bucket(key, rate, burst)──► Redis
                       │ allowed                    │ denied
                       ▼                            ▼
                    handler                429 + Retry-After + RateLimit-* headers
       key = [user id / API key] · TTL on idle keys · limits per [plan] from config`,
    role: 'I [proposed, prototyped and built] the limiter, after a design debate about whether gateway throttling alone was enough.',
    star: {
      s: '[A few clients / noisy tenants] could send bursts that slowed the platform for everyone, and gateway throttling was only global.',
      t: 'Fair per-user limits that are consistent across all instances and add almost no latency.',
      a: 'A token bucket in a Redis Lua script (atomic read-refill-decrement), keys with TTLs, limits per [plan] from config, standard 429 + Retry-After headers. I prototyped it first to show the latency cost was [< 1 ms].',
      r: '[Abuse incidents dropped / noisy-neighbour complaints stopped]; [p99 overhead < 1 ms]; gateway throttling kept for coarse protection.',
      l: 'A small prototype with numbers settles a design debate faster than meetings.',
    },
    challenges: [
      { w: 'Race conditions across instances', why: 'Read-then-write from Node lets two instances both spend the last token.', fix: 'The whole refill + take runs in one Lua script, which Redis executes atomically.' },
      { w: 'Redis outage', why: 'The limiter shouldn\'t become a single point of failure.', fix: '[Fail open with a short timeout plus a local in-memory fallback limiter], with an alarm. Know why you chose open vs closed.' },
      { w: 'Disagreement on the approach', why: 'Teammates preferred API Gateway throttling only.', fix: 'A one-page comparison and a prototype with latency numbers; agreed on gateway for coarse limits plus Redis for per-user fairness.' },
    ],
    numbers: [['Rate limiter: added latency', '[< 1 ms] p99'], ['Rate limiter: default limit', '[N req/s, burst N]']],
    qa: [
      { q: 'Why not just use API Gateway throttling?', a: 'It\'s great for coarse protection, but [usage-plan limits are per API key and approximate, and we needed per-user limits with custom rules]. We kept both: the gateway at the edge, Redis for fairness.' },
      { q: 'What happens when Redis is down?', a: '[Your choice]: fail-open (don\'t block real users because of our outage) with a local fallback limiter and an alarm, or fail-closed for sensitive endpoints like login. The trade-off is availability vs protection.' },
      { q: 'Token bucket vs sliding window?', a: 'Token bucket allows controlled bursts and is O(1) per key; a sliding-window log is exact but stores every timestamp; a sliding-window counter is a cheap approximation. Bursty API clients made the token bucket the right fit.' },
      { q: 'How did you test it?', a: 'Unit tests with a fake clock, an integration test with real Redis and parallel requests checking that no extra request got through, and a load test measuring the added latency.' },
      { q: 'How did you choose the limits?', a: 'From real traffic: [p99 per-user request rates over N weeks], set above normal peaks, per plan, then tuned using the 429 metrics.' },
    ],
  },
  {
    id: 'api',
    name: 'Express API layer & Redis caching',
    where: 'example',
    oneLiner: 'Express APIs with a shared middleware chain (auth, validation, consistent errors) and Redis caching around slow, rate-limited mapping APIs.',
    stack: 'Node.js · Express · Redis · [Jest + Supertest]',
    arch: `request ─► requestId ─► auth ─► validate (schema) ─► rate limit ─► handler ─► error middleware (one format)
                                                              │
                                      cache-aside: Redis GET ─hit─► return
                                                   │ miss
                                                   ▼
                                    mapping API ([provider]) ─► SET with TTL ─► return`,
    role: 'I [built the shared middleware and the caching layer] used by [N] services/teams.',
    star: {
      s: 'Endpoints depended on [third-party mapping APIs] that were slow, rate-limited and charged per call, and every team handled auth, validation and errors differently.',
      t: 'Make responses fast and consistent, and cut calls to the paid API.',
      a: 'A shared middleware chain (request id, auth, schema validation, one error format) and cache-aside in Redis with TTLs per data type, key design based on the request, and fallback to the source when Redis was unavailable.',
      r: '[Cache hit rate X%]; [p95 from N ms to N ms]; [mapping API calls/cost down X%]; one error format across [N] services.',
      l: 'Shared conventions as code (middleware) spread better than documents.',
    },
    challenges: [
      { w: 'Stale data from the cache', why: 'Some mapping data changed, and long TTLs served old values.', fix: 'TTL per data type (static data long, volatile data short), plus explicit invalidation on writes we controlled.' },
      { w: 'Stampede when popular keys expired', why: 'Many requests missed at once and hit the rate-limited API.', fix: '[TTL jitter / request coalescing / stale-while-revalidate]: say which you used.' },
      { w: 'Redis unavailable', why: 'The cache must not become an outage.', fix: 'Short Redis timeouts, fall through to the source on errors, and alarms. The cache is an optimisation, not a dependency.' },
      { w: 'Inconsistent errors across teams', why: 'Every handler formatted errors its own way.', fix: 'A central error middleware with typed errors and one response format, adopted via a shared package and code-review checklist.' },
    ],
    numbers: [['API cache: hit rate', '[X%]'], ['API cache: p95 latency', '[N ms → N ms]']],
    qa: [
      { q: 'What exactly did you cache, and for how long?', a: '[Real list, e.g. "geocoding results for 24 h, route data for N min, never user-specific data without a user-scoped key"]. The TTL follows how often the data changes and how bad staleness is.' },
      { q: 'How did you invalidate?', a: 'Mostly TTL, because the data was external; for data we owned, delete the key after the write commits (not update), to avoid racing writers.' },
      { q: 'What happened when Redis went down?', a: 'Requests fell through to the source with a short Redis timeout; latency rose but nothing failed; alarms fired. [If it ever happened, tell that story.]' },
      { q: 'Why does middleware order matter?', a: 'Request id first (so everything logs it), then auth before validation so unauthenticated calls aren\'t parsed, rate limiting early so abuse is cheap to reject, and the error handler last, with four arguments, so it catches everything.' },
      { q: 'How did you get other teams to adopt the standard?', a: 'A shared package that made the right way the easy way, examples, and a review checklist, instead of a wiki page nobody reads.' },
    ],
  },
];

const tag = (p) => p.name.split(':')[0].split(' (')[0];
const starHtml = (s) => `<p><b>S</b> ${s.s}</p><p><b>T</b> ${s.t}</p><p><b>A</b> ${s.a}</p><p><b>R</b> ${s.r}</p><p><b>L</b> ${s.l}</p>`;

export default {
  title: 'Project deep dives',
  brain: `Each project is a <b>building you designed</b>. The interviewer walks in through the front door ("what was it?"), asks for the <b>floor plan</b> (architecture), points at a wall and asks <b>"why is this here?"</b> (your decisions), then looks for <b>cracks</b> (challenges, failures, what you'd change). Know every room of the building you claim to have built, and say "we" for the team but <b>"I" for your part</b>.`,
  limits: PROJECTS.flatMap((p) => p.numbers),
  concepts: [
    { h: 'How to answer "walk me through a project"', html: `<ol><li><b>Context</b> (15 s): what the product does and why it mattered.</li><li><b>Architecture</b> (30 s): the flow, drawn or described left to right.</li><li><b>Your part</b>: the decisions YOU made, with the alternative you rejected and why.</li><li><b>Hardest challenge</b>: problem → what you did → result.</li><li><b>Result</b> with a number, and <b>what you'd change</b>.</li></ol><p>Then stop and let them dig. Use the counter-questions in the Interview tab to rehearse out loud.</p><p><b>Before your interview:</b> replace every [bracket] with the real detail, or delete the line. If something here didn't happen on your project, don't claim it: say how you <i>would</i> handle it instead.</p>` },
    ...PROJECTS.map((p) => ({
      h: `${p.name} · ${p.where}`,
      html: `<p>${p.oneLiner}</p><p class="muted"><b>Stack:</b> ${p.stack}</p><pre class="code">${p.arch}</pre><p><b>My role:</b> ${p.role}</p>
        <h4>The 90-second story (STAR + learning)</h4>${starHtml(p.star)}
        <h4>Challenges I faced</h4><ul>${p.challenges.map((c) => `<li><b>${c.w}</b>: ${c.why} → ${c.fix}</li>`).join('')}</ul>`,
    })),
  ],
  use: ['"Walk me through a project you\'re proud of"', '"What was the most challenging problem you solved?"', 'System design rounds: "have you built something like this?"', 'Hiring-manager rounds that go deep on your resume'],
  avoid: ['Listing technologies instead of decisions', '"We did…" with no "I"', 'Claiming details you can\'t defend three questions deep', 'Numbers you can\'t explain (how was it measured?)'],
  failures: PROJECTS.flatMap((p) => p.challenges.map((c) => ({ w: `${tag(p)}: ${c.w}`, why: c.why, fix: c.fix }))),
  qa: PROJECTS.flatMap((p) => p.qa.map((x) => ({ q: `${tag(p)}: ${x.q}`, a: `<p>${x.a}</p>` }))),
  pitch: `For any project I go context, architecture, my decisions, the hardest challenge, the result with a number, and what I'd change. I keep three or four of these ready, each with a clear problem, a trade-off I made and a number.`,
  related: ['star', 'impact', 'failure', 'conflict', 'design/docpipeline', 'reliability/idempotency'],
};
