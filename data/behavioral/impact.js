export default {
  title: 'Biggest impact & ownership',
  brain: `Interviewers want to see <b>ownership end to end</b>: you spotted or were handed a real problem, you shaped the solution (not just coded a ticket), you managed risk, you brought people along, and you can <b>prove the result with numbers</b>. Your Lambda + SQS migration is ideal: a critical system, a risky change, done safely.`,
  resume: `Primary story: migrating a critical polling workflow at Algoworks to AWS Lambda + SQS through a phased cutover, supporting 10K+ messages/day. Backup: the AI loan-document pipeline (~40% less manual review) or the GDPR deletion pipeline at EPAM (1M+ requests, idempotent and auditable).`,
  limits: [
    ['Questions it answers', 'Biggest impact · proudest project · technical challenge · ownership · risk'],
    ['Must include', 'Why it mattered to the business, your key decisions, a number'],
  ],
  concepts: [
    { h: 'Situation & stakes', html: '<p>"A critical document workflow ran on a polling service: [failures under load / slow processing / high cost]. The business depended on it [every day / for loan approvals]."</p>' },
    { h: 'Your decisions', html: '<ul><li>Chose SQS + Lambda for buffering, retries and scaling; DLQ for poison messages.</li><li>Made handlers idempotent because SQS is at-least-once.</li><li>Ran old and new in parallel; cut over in phases with rollback.</li><li>Added dashboards and alarms before cutover.</li></ul>' },
    { h: 'Result', html: '<p>10K+ messages/day, [zero lost messages, fewer incidents, lower latency/cost: use your real numbers]. Became the pattern for [other services].</p>' },
  ],
  use: ['"What are you most proud of?"', '"Tell me about a complex technical project"', '"Describe a time you took ownership"'],
  avoid: ['Listing technologies without decisions', 'Claiming the whole team\'s work as yours', 'No result'],
  failures: [{ w: 'Answer sounds like a tutorial', why: 'Describes how SQS works instead of what you decided.', fix: 'Lead with problem and decisions; mention tech only as the reason for a choice.' }],
  qa: [
    { q: 'Tell me about the project with the biggest impact. (draft)', a: '<p><b>S</b>: At Algoworks a critical document workflow ran on a polling service that [struggled under load / caused delays]. <b>T</b>: I owned migrating it to an event-driven design without downtime or lost messages. <b>A</b>: I designed it on SQS and Lambda with a DLQ and idempotent handlers, set visibility timeouts against processing time, ran both systems in parallel to compare outputs, and cut over in phases with a rollback switch and dashboards. <b>R</b>: It now handles 10K+ messages a day with [no lost messages / X% faster processing / Y% lower cost]. <b>L</b>: Parallel runs and phased cutovers are now my default for risky migrations.</p>' },
    { q: 'What would you do differently?', a: '<p>[Honest example: e.g. "I\'d add load tests and contract tests before the first phase, not after the first incident" or "involve the ops team earlier in alert design".]</p>' },
  ],
  pitch: `My biggest-impact story is migrating a critical polling workflow at Algoworks to Lambda and SQS. I owned the design: buffering and retries with SQS, a DLQ for poison messages, and idempotent handlers because delivery is at-least-once. I ran old and new in parallel and cut over in phases with dashboards and a rollback switch. It now processes 10K+ messages a day, and phased cutovers became my default for risky changes.`,
  related: ['star', 'failure', 'aws/sqs'],
};
