export default {
  title: 'Back-of-the-envelope estimation',
  brain: `Estimation is <b>packing for a trip by rough counting</b>: 7 days × 2 shirts = 14 shirts, so one suitcase, not three. You don't need exact numbers; you need the right <b>order of magnitude</b> to decide whether one database is enough, whether you need a cache, or whether data fits in memory. Memorise a few anchors (a day ≈ 100,000 seconds; memory is ~1,000× faster than a disk seek) and round everything.`,
  limits: [
    ['Seconds per day', '86,400 ≈ <b>10⁵</b> (1 million/day ≈ 12/s)'],
    ['Peak vs average', 'Peak ≈ 2–5× average (lunch, sales)'],
    ['Latency anchors', 'RAM ~100 ns · SSD read ~100 µs · same-region network RTT ~0.5–1 ms · cross-continent ~150 ms'],
    ['Single-node ballparks', 'Postgres: thousands of simple writes/s; Redis: ~100k ops/s; one Node process: thousands of light req/s'],
    ['Sizes', 'char 1 B (ASCII) · UUID 16 B · tweet-sized row ~300 B–1 KB · image ~200 KB–2 MB'],
  ],
  concepts: [
    { h: 'QPS', html: '<p>Daily active users × actions per user ÷ 10⁵ = average QPS; × 2–5 for peak. Split reads and writes; the ratio drives caching and replica decisions.</p>' },
    { h: 'Storage', html: '<p>Writes/day × record size × retention (days) × replication factor. Add indexes (~+30–50%) and media separately (object storage).</p>' },
    { h: 'Bandwidth & memory', html: '<p>Read QPS × response size = egress. Cache the hot set: the top 20% of keys often serve ~80% of reads, so size the cache from that.</p>' },
    { h: 'Use the numbers', html: '<p>Every estimate should end in a decision: "4k reads/s → cache + 2 replicas", "5 TB → partition by month", "50k writes/s → shard or use DynamoDB".</p>' },
  ],
  use: ['Start of every design interview', 'Capacity planning and cost estimates', 'Sanity-checking a proposed architecture'],
  avoid: ['False precision (17,361.1 QPS)', 'Forgetting peaks and replication', 'Estimating without drawing a conclusion'],
  failures: [
    { w: 'Design falls over at launch', why: 'Sized for average, not peak.', fix: 'Multiply by a peak factor; plan headroom and autoscaling.' },
    { w: 'Storage bill surprise', why: 'Ignored replication, indexes, backups and logs.', fix: 'Include replication × indexes × retention; tier old data.' },
  ],
  qa: [
    { q: 'Estimate QPS for 10M daily users who each place 2 orders and view 30 pages a day.', a: '<p>Writes: 20M/day ÷ 10⁵ ≈ 200/s average, ~1k/s peak. Reads: 300M/day ÷ 10⁵ ≈ 3,000/s average, ~15k/s peak. Read-heavy, so cache menus and use read replicas; writes fit one well-tuned primary.</p>' },
    { q: 'How much storage for 100M new records/month of 1 KB for 5 years?', a: '<p>100M × 1 KB = 100 GB/month → 1.2 TB/year → ~6 TB over 5 years, ×3 for replication ≈ 18 TB, plus ~40% for indexes. Large but manageable; partition by time and archive old data to S3.</p>' },
  ],
  pitch: `I estimate with round numbers and memorised anchors: a day is about 10⁵ seconds, peak is 2 to 5 times average, memory is about a thousand times faster than disk. I compute read and write QPS, storage over the retention period including replication and indexes, and the hot set for caching. Then I turn every number into a decision: cache or not, replicas or shards, one database or several.`,
  related: ['framework', 'urlshortener', 'reliability/sharding'],
};
