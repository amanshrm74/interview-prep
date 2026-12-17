export default {
  ticket: 'ARCH-19 · Learning spike',
  brief: `Before moving the invoice jobs to SQS, the team wants everyone to understand its delivery model. Build an in-memory queue with the <b>same semantics</b>: visibility timeout, receipts, receive counts and a dead-letter queue.`,
  requirements: ['<code>receive</code> returns visible messages oldest first and hides them for <code>visibilityMs</code>', 'Every receive gives a new receipt; a stale receipt can\'t delete or extend', 'Not deleted in time → redelivered with <code>receiveCount + 1</code> (at-least-once)', 'After <code>maxReceives</code> deliveries, the next receive moves it to <code>dlq</code>', '<code>changeVisibility(receipt, ms)</code> to extend or release'],
  hints: ['Per message keep: body, receiveCount, visibleAt, current receipt.', 'Receipt = <code>`${id}:${receiveCount}`</code> makes stale receipts easy to detect.', 'Check the DLQ rule when a visible message is about to be received again.'],
  explain: `This is why SQS consumers must be idempotent: a slow consumer can lose its lease and the message is delivered again. A long job should heartbeat by extending visibility. Poison messages end up in the DLQ instead of blocking the queue forever. Alarm on DLQ depth.`,
  followups: [
    { q: 'Standard vs FIFO SQS?', a: 'Standard: nearly unlimited throughput, at-least-once, best-effort order. FIFO: ordered per message group, dedupe window of 5 min, limited throughput per group.' },
    { q: 'How do you size the visibility timeout?', a: 'Longer than the worst-case processing time (Lambda: at least 6× the function timeout), and heartbeat for long jobs.' },
    { q: 'How do you replay the DLQ?', a: 'Fix the bug, then redrive (SQS DLQ redrive) to the source queue; the consumer stays idempotent.' },
  ],
};
