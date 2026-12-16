// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '📬',
    hook: 'A durable post-office queue between a fast producer and a slower consumer: letters wait safely until someone picks them up.',
    facts: [
      '<b>Standard</b>: near-unlimited throughput, at-least-once, best-effort order. <b>FIFO</b>: ordered per message group, dedupe, lower throughput.',
      '<b>Visibility timeout</b> hides a message while it\'s processed; delete on success, otherwise it reappears. Set it > processing time.',
      'After N failed receives → <b>DLQ</b>. With Lambda, use partial batch responses.',
    ],
    trap: 'Non-idempotent consumers: duplicates will arrive. Dedupe by message id or make the effect idempotent.',
  },
};
