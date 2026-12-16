// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🧭',
    hook: 'A smart mail-sorting room: events arrive, rules read the contents, and each event is routed to every interested destination.',
    facts: [
      'Event bus + <b>rules with content-based patterns</b> → targets (Lambda, SQS, Step Functions, API destinations, other buses/accounts).',
      '<b>Scheduler</b> for cron/one-off jobs; <b>Pipes</b> for source → filter → enrich → target; schema registry; archive and replay.',
      'At-least-once delivery with retries (up to 24 h) and DLQs per target.',
    ],
    trap: 'Using it for very high throughput / low-latency streams: that\'s Kinesis/Kafka territory. EventBridge is for routing business events.',
  },
};
