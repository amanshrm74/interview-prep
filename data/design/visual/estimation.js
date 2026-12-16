export default {
  engine: 'table',
  cfg: { tables: [{ id: 'e', name: 'Food delivery: 10M daily users', cols: ['quantity', 'maths', 'result', 'decision'], tone: 'purple' }] },
  card: {
    emoji: '🧳',
    hook: 'Packing for a trip by rough counting: you need the right order of magnitude, not the exact number.',
    facts: [
      'A day ≈ <b>10⁵ s</b>: 1M/day ≈ 12/s. Peak ≈ 2–5× average.',
      'Storage = writes/day × size × retention × replication (+ indexes).',
      'Every number must end in a <b>decision</b>: cache, replicas, shards, archive.',
    ],
    trap: 'Precise-looking numbers with no conclusion. "17,361 QPS" means nothing unless it changes the design.',
  },
  scenarios: [
    {
      name: 'Estimate & decide',
      steps: [
        { text: 'Writes: 10M users × 2 orders = 20M/day ÷ 10⁵ ≈ <b>200/s</b>, ~1k/s at the lunch peak.', rows: { e: [{ c: ['order writes', '20M ÷ 10⁵ × 5 peak', '~1k/s peak', 'one primary is fine'], id: 'w', tone: 'green' }] } },
        { text: 'Reads: 30 page views each = 300M/day ≈ <b>3k/s</b>, ~15k/s at peak: read-heavy.', '+rows': { e: [{ c: ['menu/page reads', '300M ÷ 10⁵ × 5', '~15k/s peak', 'cache + CDN + replicas'], id: 'r', tone: 'amber' }] } },
        { text: 'Storage: 20M orders × ~2 KB × 365 ≈ 15 TB/year before replication.', '+rows': { e: [{ c: ['order storage', '20M × 2 KB × 365', '~15 TB/yr', 'partition by month, archive'], id: 's', tone: 'blue' }] } },
        { text: 'Rider locations: 200k active riders × 1 update/4 s = <b>50k writes/s</b>. That changes the design: not the orders DB.', '+rows': { e: [{ c: ['rider GPS', '200k ÷ 4 s', '50k/s', 'Redis GEO / stream, not Postgres'], id: 'g', tone: 'red', tag: '!key insight' }] }, note: '+The estimate found the real bottleneck before any boxes were drawn.' },
      ],
    },
  ],
};
