const scene = {
  nodes: [
    { id: 'au', icon: 'r-user', label: 'Author posts', pos: [-6.2, -1.6] },
    { id: 'celeb', icon: 'r-users', label: 'Celebrity (5M followers)', pos: [-6.2, 1.8] },
    { id: 'ps', icon: 'lambda', label: 'Post service', pos: [-3.4, 0] },
    { id: 'posts', icon: 'dynamodb', label: 'posts', pos: [-3.4, 2.8] },
    { id: 'q', icon: 'sqs', label: 'fan-out queue', pos: [-0.6, -1.6] },
    { id: 'fw', icon: 'lambda', label: 'fan-out workers', pos: [2.2, -1.6] },
    { id: 'fc', icon: 'elasticache', label: 'feed:{user} ids', pos: [5, -1.6] },
    { id: 'fs', icon: 'ecs', label: 'Feed service (merge + rank)', pos: [2.2, 1.8] },
    { id: 'r', icon: 'r-mobileclient', label: 'Reader', pos: [5.6, 1.8] },
  ],
  links: [['au', 'ps'], ['celeb', 'ps'], ['ps', 'posts'], ['ps', 'q'], ['q', 'fw'], ['fw', 'fc'], ['fs', 'fc'], ['fs', 'posts'], ['r', 'fs']],
};
export default {
  engine: 'arch',
  cfg: { scene },
  card: {
    emoji: '📰',
    hook: 'Deliver the newspaper to every letterbox (fan-out on write), or make readers walk to each writer\'s shelf (fan-out on read). Real systems mix both.',
    facts: [
      'Push post <b>ids</b> into followers\' feed lists for normal authors: fast reads.',
      '<b>Pull</b> celebrities\' posts at read time and merge: avoids millions of writes.',
      'Rank candidates, hydrate in batches from cache, cursor-paginate.',
    ],
    trap: 'Pure fan-out on write: one celebrity post means 10 million writes and hours of lag.',
  },
  scenarios: [
    {
      name: 'Fan-out on write',
      steps: [
        { text: 'A normal author with 300 followers posts. The post is stored once.', flows: [{ from: 'au', to: 'ps', label: 'new post' }, { from: 'ps', to: 'posts', kind: 'data', at: 0.8 }] },
        { text: 'A fan-out job pushes the <b>post id</b> into each follower\'s feed list (skipping inactive users).', flows: [{ from: 'ps', to: 'q', kind: 'msg' }, { from: 'q', to: 'fw', kind: 'msg', at: 0.8 }, { from: 'fw', to: 'fc', kind: 'data', count: 3, gap: 0.2, label: 'LPUSH × 300', at: 1.5 }] },
        { text: 'Reading is instant: the feed service reads precomputed ids and hydrates posts in one batch.', flows: [{ from: 'r', to: 'fs', label: 'GET /feed' }, { from: 'fs', to: 'fc', at: 0.8, label: 'ids' }, { from: 'fs', to: 'posts', kind: 'data', at: 1.5, label: 'batch get' }, { from: 'fs', to: 'r', kind: 'res', at: 2.3 }] },
      ],
    },
    {
      name: 'Celebrity (hybrid)',
      steps: [
        { text: 'A celebrity with 5M followers posts. Pushing to 5M lists would take hours, so it\'s <b>stored only</b>.', flows: [{ from: 'celeb', to: 'ps', label: 'new post' }, { from: 'ps', to: 'posts', kind: 'data', at: 0.8 }, { from: 'ps', to: 'q', kind: 'fail', label: 'skip fan-out', at: 1.2 }], badges: { celeb: '5M followers' } },
        { text: 'At read time, the feed service <b>pulls</b> recent posts from followed celebrities and merges them with the precomputed list.', flows: [{ from: 'r', to: 'fs', label: 'GET /feed' }, { from: 'fs', to: 'fc', at: 0.8, label: 'pushed ids' }, { from: 'fs', to: 'posts', kind: 'data', at: 0.8, label: 'celeb posts' }] },
        { text: 'Candidates are <b>ranked</b> and returned with a cursor.', flows: [{ from: 'fs', to: 'r', kind: 'res', label: 'ranked feed + cursor' }] },
      ],
    },
  ],
};
