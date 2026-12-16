// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '📢',
    hook: 'A loudspeaker with a subscriber list: shout once, and every subscriber (queues, functions, emails, phones) hears it.',
    facts: [
      'Pub/sub fan-out: one publish → many subscribers (SQS, Lambda, HTTP, email/SMS, mobile push).',
      '<b>SNS → SQS fan-out</b> gives each consumer its own durable queue and retry pace.',
      '<b>Filter policies</b> on message attributes/body; FIFO topics for ordered fan-out.',
    ],
    trap: 'Subscribing Lambdas directly for critical work: if they fail beyond retries, messages are lost unless you add a DLQ. Prefer SNS → SQS → Lambda.',
  },
};
