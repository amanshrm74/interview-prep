export default {
  title: 'Disagreement & conflict',
  brain: `Good conflict stories are <b>about ideas, not people</b>. You disagreed, you made your case with <b>data or a small experiment</b>, you genuinely listened, and whether you "won" or not, you <b>committed</b> to the decision and the relationship stayed strong. Interviewers are checking whether you're easy to work with and still willing to speak up.`,
  resume: `Natural sources: a design debate such as [Redis token bucket vs API Gateway throttling for rate limiting at EPAM], [Lambda + SQS vs keeping the polling service at Algoworks], or [a code review disagreement on error handling at Sapient]. Use a real one.`,
  limits: [
    ['Questions it answers', 'Disagreed with manager/teammate · pushed back · difficult colleague · influenced a decision'],
    ['Tone', 'Respectful, curious, data-driven; outcome + relationship both mentioned'],
  ],
  concepts: [
    { h: 'Understand first', html: '<p>Ask why they hold their view: constraints you didn\'t know (deadline, cost, ops burden). Restate their position fairly.</p>' },
    { h: 'Make it about evidence', html: '<p>Benchmarks, a spike/prototype, a cost estimate, an incident history, or a written design doc with options and trade-offs.</p>' },
    { h: 'Disagree and commit', html: '<p>Agree on who decides; once decided, support it fully, and set a checkpoint to revisit with data.</p>' },
  ],
  use: ['"Tell me about a time you disagreed with your manager/team"', '"How do you handle conflict?"', '"Tell me about a time you convinced others"'],
  avoid: ['Stories where you were simply right and others were wrong', 'Personal conflicts or gossip', 'Never disagreeing (signals passivity)'],
  failures: [{ w: 'You sound difficult', why: 'Story focuses on winning.', fix: 'Show listening, data, compromise and a healthy relationship afterwards.' }],
  qa: [
    { q: 'Tell me about a time you disagreed with a technical decision. (draft template)', a: '<p><b>S</b>: For [rate limiting our public APIs at EPAM], the team leaned towards [only API Gateway throttling]. <b>T</b>: I thought we needed [per-user limits shared across instances]. <b>A</b>: I asked what worried them ([operating Redis, latency]), then wrote a one-page comparison and built a small prototype: a Redis Lua token bucket added [&lt; 1 ms] and gave per-user fairness. We agreed on [gateway throttling for coarse limits plus the Redis limiter for per-user limits], with a review after [two weeks of metrics]. <b>R</b>: [Abuse incidents dropped / noisy-neighbour complaints stopped]; the teammate and I [co-owned it]. <b>L</b>: A prototype and a page of trade-offs settle debates faster than meetings.</p>' },
  ],
  pitch: `When I disagree, I first understand the other person's constraints, then make the case with evidence: a short design doc with options and trade-offs, a benchmark or a prototype. We agree who decides, and once it's decided I commit fully, with a checkpoint to revisit using real metrics. My stories end with both the outcome and a stronger working relationship.`,
  related: ['star', 'leadership', 'reliability/ratelimit'],
};
