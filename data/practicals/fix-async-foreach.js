export default {
  ticket: 'NOTIF-212 · P2 · Support',
  brief: `Marketing says the "order shipped" bulk notification job reports <b>"0 sent"</b> but customers still get emails, and failures never show up in the report. Last week the email provider also throttled us for sending too many requests at once.`,
  requirements: ['Resolve only after every send has finished', 'Report <code>sent</code> and <code>failed</code> in <b>input order</b>', 'One failure must not reject the whole job', 'At most <b>5</b> sends in flight, and still parallel (not one by one)'],
  hints: ['What does <code>forEach</code> do with the promise your async callback returns?', 'Pushing into <code>sent</code> as sends finish gives completion order. Store results by index instead.', 'A small pool: start 5 "workers" that each loop, taking the next index, until none are left. <code>Promise.all</code> the workers.'],
  explain: `<code>forEach</code> ignores returned promises, so the function returned before any send completed. A worker pool gives bounded concurrency; writing results by index keeps input order. <code>Promise.all</code> on all sends would be parallel but unbounded; <code>for…of + await</code> would be bounded but serial.`,
  followups: [
    { q: 'Why not just Promise.all(users.map(send))?', a: 'Unbounded concurrency: 50k users = 50k sockets at once, provider rate limits, memory spikes. Bound it with a pool (p-limit) or a queue.' },
    { q: 'How would you run this for 5 million users?', a: 'Not in one process: put user ids on a queue (SQS) in batches, workers with concurrency limits, idempotency key per (campaign,user), DLQ for failures, progress in a table.' },
    { q: 'Promise.all vs allSettled?', a: 'all rejects on the first failure (others keep running unobserved); allSettled waits for everything and reports each outcome.' },
  ],
};
