// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🎰',
    hook: 'A giant, infinitely scalable vending machine: you design the buttons (keys) up front, and every press answers in milliseconds.',
    facts: [
      'Model from <b>access patterns</b>: partition key spreads load, sort key orders items within a partition; GSIs for other patterns.',
      '<b>Query</b> one partition (fast, cheap) vs <b>Scan</b> the table (slow, expensive). Items ≤ 400 KB.',
      'On-demand or provisioned capacity; conditional writes for optimistic locking; Streams for change data.',
    ],
    trap: 'A hot partition key (e.g. today\'s date) funnels all traffic to one partition and throttles.',
  },
};
