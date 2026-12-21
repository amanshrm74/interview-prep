export default {
  title: 'High availability & disaster recovery',
  brain: `<b>High availability</b> is a building with <b>spare generators on every floor</b>: when one fails, the lights stay on, automatically and within seconds. That's multi-AZ. <b>Disaster recovery</b> is having a <b>second building in another city</b> for when the whole first building floods. That's multi-region. Two numbers decide how much you spend. <b>RPO</b> is how much data you can afford to lose. <b>RTO</b> is how long you can afford to be down.`,
  scene: {
    nodes: [
      { id: 'u', icon: 'r-users', label: 'Users', pos: [-6.4, 0], mpos: [0, -8.8] },
      { id: 'r53', icon: 'route53', label: 'Route 53 health checks', pos: [-3.8, 0], mpos: [0, -5.6] },
      { id: 'a1', icon: 'ecs', label: 'Region 1 · AZ-a', pos: [-1, -2.8], mpos: [-2.4, -2.2] },
      { id: 'a2', icon: 'ecs', label: 'Region 1 · AZ-b', pos: [1.4, -2.8], mpos: [-0.8, -0.2] },
      { id: 'db1', icon: 'aurora', label: 'Aurora primary (multi-AZ)', pos: [3.8, -1.6], mpos: [-2.2, 2.2] },
      { id: 'b1', icon: 'ecs', label: 'Region 2 (standby)', pos: [-1, 2.4], mpos: [2.4, -1.2] },
      { id: 'db2', icon: 'aurora', label: 'Aurora Global secondary', pos: [3.8, 2.4], mpos: [2.2, 2.2] },
      { id: 'bk', icon: 'backup', label: 'Backups (cross-region)', pos: [6.4, 0.4], mpos: [0, 4.6] },
    ],
    zones: [{ label: 'Region 1', rect: [-2, -3.9, 4.8, -0.4], mrect: [-3.4, -3.9, 0.4, 3.4], color: '#2f6fed' }, { label: 'Region 2', rect: [-2, 1.3, 4.8, 3.6], mrect: [1, -3.9, 3.4, 3.4], color: '#2f9e60' }],
    links: [['u', 'r53'], ['r53', 'a1'], ['r53', 'a2'], ['r53', 'b1', { dashed: true }], ['a1', 'db1'], ['a2', 'db1'], ['db1', 'db2'], ['b1', 'db2'], ['db1', 'bk']],
    scenarios: [
      {
        name: 'AZ failure (HA)',
        steps: [
          { text: 'Normal day: traffic spreads across two Availability Zones; the database has a standby in another AZ.', flows: [{ from: 'u', to: 'r53' }, { from: 'r53', to: 'a1', at: 0.7 }, { from: 'r53', to: 'a2', at: 0.7 }] },
          { text: 'AZ-a loses power. Load balancer health checks remove its tasks within seconds; AZ-b absorbs traffic (you need <b>N+1 capacity</b>).', flows: [{ from: 'r53', to: 'a1', kind: 'fail' }, { from: 'r53', to: 'a2', count: 3, gap: 0.2 }], badges: { a1: '!AZ down' } },
          { text: 'If the DB primary was in AZ-a, Aurora/RDS fails over to the standby automatically (typically under a minute). Apps reconnect with retries. <b>No data lost</b> — sync replication within the region.', flows: [{ from: 'a2', to: 'db1', kind: 'data' }], badges: { db1: 'failed over' } },
        ],
      },
      {
        name: 'Region failure (DR)',
        steps: [
          { text: 'Aurora Global Database replicates asynchronously to Region 2 (typically ~1 s lag) — that lag is your <b>RPO</b>.', flows: [{ from: 'db1', to: 'db2', kind: 'data', count: 3, gap: 0.4 }] },
          { text: 'Region 1 has a major outage. Health checks fail; you <b>promote</b> the secondary to primary and scale up Region 2 compute (warm standby).', flows: [{ from: 'r53', to: 'a2', kind: 'fail' }], badges: { db2: 'promoted', a2: '!region down' } },
          { text: 'Route 53 failover routes users to Region 2. Time from outage to serving = <b>RTO</b> (minutes for warm standby, hours for backup-restore).', flows: [{ from: 'r53', to: 'b1' }, { from: 'b1', to: 'db2', kind: 'data', at: 0.8 }] },
          { text: 'Backups (point-in-time + cross-region copies) protect against what replication can\'t: <b>bad deploys and deletions replicate instantly</b>. Test restores regularly.', flows: [{ from: 'db1', to: 'bk', kind: 'data' }] },
        ],
      },
    ],
  },
  limits: [
    ['99.9%', '≈ 43.8 min downtime / month'],
    ['99.99%', '≈ 4.4 min / month'],
    ['99.999%', '≈ 26 s / month'],
    ['Serial dependencies', 'Availabilities multiply: 3 × 99.9% ≈ 99.7%'],
    ['DR strategies', 'Backup & restore (hours) → pilot light → warm standby (minutes) → active-active (≈ 0)'],
    ['RPO / RTO', 'RPO = max data loss (time); RTO = max downtime'],
  ],
  concepts: [
    { h: 'Eliminate single points of failure', html: '<p>At least two of everything across AZs: load balancers, compute, DB standby, NAT gateways. Managed serverless (Lambda, DynamoDB, SQS, S3) is multi-AZ by default.</p>' },
    { h: 'Static stability', html: '<p>Pre-provision enough capacity to survive losing an AZ without needing to scale up during the incident — control planes may be impaired then.</p>' },
    { h: 'DR tiers', html: '<p>Backup & restore (cheap, slow), pilot light (data replicated, minimal compute), warm standby (scaled-down full stack), active-active (both serve traffic; hardest — conflicts, data residency, cost).</p>' },
    { h: 'Data replication', html: '<p>Sync within a region (no loss, AZ failover), async across regions (RPO = lag). Aurora Global DB, DynamoDB global tables (eventual by default, optional multi-Region strong consistency), S3 replication.</p>' },
    { h: 'Backups ≠ replication', html: '<p>Replication copies mistakes too. Point-in-time recovery, immutable/cross-account backups, and tested restores cover deletes, corruption, ransomware.</p>' },
    { h: 'Practise failover', html: '<p>Game days, runbooks, automated failover where safe; a DR plan never tested is a hope, not a plan.</p>' },
  ],
  use: [
    'Multi-AZ for every production service (baseline)',
    'Multi-region DR for critical systems with defined RTO/RPO',
    'Active-active for global latency or extreme availability needs',
  ],
  avoid: [
    'Single-AZ databases, single NAT gateway',
    'Treating replicas as backups',
    'Active-active without a conflict-resolution plan',
  ],
  failures: [
    { w: 'Outage when one AZ fails', why: 'Hidden single-AZ dependency (NAT, DB, cache).', fix: 'Audit every component for AZ redundancy.' },
    { w: 'Survived AZ loss but overloaded', why: 'Not enough spare capacity (no N+1).', fix: 'Static stability; pre-provision.' },
    { w: 'Data deleted everywhere', why: 'Bad script replicated to all copies.', fix: 'PITR, versioned/immutable backups.' },
    { w: 'DR failover fails during real incident', why: 'Never tested; config drift.', fix: 'Regular DR drills, IaC for both regions.' },
  ],
  qa: [
    { q: 'How would you design a service for 99.99% availability?', a: '<p>Remove single points of failure: multi-AZ compute behind load balancers, multi-AZ database with automatic failover, managed multi-AZ services, enough headroom to lose an AZ, health checks and fast failover, safe deploys (canary + automatic rollback), timeouts/retries/breakers for dependencies, and multi-region DR for region-level events. 99.99% is ~4 minutes a month, so everything must be automated.</p>' },
    { q: 'Explain RTO and RPO.', a: '<p>RPO: the maximum acceptable data loss measured in time (how far back you restore to). RTO: the maximum acceptable time to restore service. They drive the DR strategy and cost: lower numbers need continuous replication and warm or active standby.</p>' },
    { q: 'Active-active vs active-passive?', a: '<p>Active-passive: one region serves, the other is standby — simpler data model, failover takes minutes. Active-active: both serve — lower latency and near-zero RTO, but you must handle concurrent writes (single-writer per key, conflict resolution or strongly consistent global tables), and it costs more.</p>' },
  ],
  pitch: `High availability handles small failures automatically: everything runs across at least two AZs with enough headroom to lose one, databases fail over to synchronous standbys, and health checks route around bad instances. Disaster recovery handles losing a region and is driven by the business RTO and RPO. That usually means a warm standby with Aurora Global Database or DynamoDB global tables plus Route 53 failover. Replication isn't backup, so point-in-time recovery and cross-region backups cover bad deploys and deletions. And we rehearse failovers, because an untested DR plan isn't a plan.`,
  related: ['consistency', 'slo', 'chaos', 'aws/route53'],
  connects: [
    { s: 'aws/route53', dir: 'in', how: 'Health checks + failover routing', why: 'Shift users between regions.' },
    { s: 'data/replication', dir: 'in', how: 'Sync standby (AZ) and async global replicas', why: 'Defines RPO.' },
    { s: 'aws/vpc', dir: 'in', how: 'Subnets per AZ, NAT per AZ', why: 'No hidden single-AZ network path.' },
    { s: 'consistency', dir: 'out', how: 'Cross-region trade-offs', why: 'Async = possible loss; strong = latency.' },
    { s: 'slo', dir: 'out', how: 'Availability targets', why: 'Decides how much HA/DR to buy.' },
    { s: 'chaos', dir: 'out', how: 'Game days & failover drills', why: 'Prove the design works.' },
  ],
};
