export default {
  title: 'Failure, mistakes & incidents',
  brain: `A failure story is judged on three things: did you <b>own it</b> (no blame), did you <b>fix it fast</b> (mitigate first, root-cause later), and did you make sure it <b>can't happen again</b> (a systemic fix, not "I'll be more careful"). A real production incident from on-call is ideal, because it has a timeline, a fix and a postmortem.`,
  resume: `You've been on-call with DataDog, Splunk and PagerDuty. Pick a real incident you caused or handled, e.g. [a deploy that increased latency, a missing timeout, a queue backlog, a duplicate-processing bug]. The lessons on SLOs, idempotency and resilience give you the vocabulary for the fix.`,
  limits: [
    ['Questions it answers', 'Biggest mistake · a failure · a production incident · feedback you received'],
    ['Shape', 'Own → mitigate → root cause → systemic fix → what changed in how you work'],
  ],
  concepts: [
    { h: 'Choose a real, meaningful failure', html: '<p>Not a disguised strength ("I work too hard"). A real mistake with consequences, ideally technical and recoverable, that you learned from.</p>' },
    { h: 'Mitigate first', html: '<p>"I rolled back within [N] minutes", "I paused the consumer", "I turned off the feature flag". Then investigate with logs, metrics and traces.</p>' },
    { h: 'Systemic fix', html: '<p>Tests, alerts, a CI check, a runbook, a design change (idempotency, timeouts). Blameless postmortem with action items you drove.</p>' },
  ],
  use: ['"Tell me about a time you failed"', '"Biggest mistake"', '"Describe a production incident you handled"'],
  avoid: ['Blaming teammates or vendors', 'Fake failures', 'Stopping at "I learned to be careful"'],
  failures: [{ w: 'Interviewer doubts your judgement', why: 'The mistake was careless and the fix was vague.', fix: 'Show the reasoning behind the original decision and a concrete systemic fix.' }],
  qa: [
    { q: 'Tell me about a production incident you caused or handled. (draft template)', a: '<p><b>S</b>: [After a deploy / during month-end], [service] started [timing out / processing messages twice]. PagerDuty alerted on [p99 latency / error rate]. <b>T</b>: I was on-call and [had shipped the change]. <b>A</b>: I rolled back within [N] minutes to stop the impact, then used DataDog traces and Splunk logs to find [a missing timeout on a downstream call / a non-idempotent consumer]. I fixed it with [timeout + circuit breaker / idempotency key and a unique constraint], and wrote the postmortem. <b>R</b>: [Impact limited to N minutes / no repeat in X months]; we added [a CI check / an alert / a runbook]. <b>L</b>: I now [add timeouts by default / test retries and duplicates explicitly].</p>' },
  ],
  pitch: `My failure stories follow own, mitigate, root-cause, prevent. I take responsibility without blame, stop the impact first with a rollback, flag or paused consumer, investigate with traces and logs, and fix the system rather than the symptom: idempotency, timeouts, tests or alerts. I close with what changed in how I work, written into a blameless postmortem.`,
  related: ['star', 'reliability/slo', 'reliability/idempotency'],
};
