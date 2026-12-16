export default {
  title: 'How to run a design interview',
  brain: `A design interview is <b>building a house with the client in the room</b>. You don't start laying bricks. First you ask what they need (<b>requirements</b>), how big the family is (<b>scale estimates</b>), and agree on the doors and rooms (<b>API and data model</b>). Then you sketch the floor plan (<b>high-level design</b>), and finally walk into the one or two rooms that matter most (<b>deep dives</b>: bottlenecks, failures, trade-offs), saying out loud why you chose each thing.`,
  resume: `Use your own systems as anchors: the Lambda + SQS pipeline (Algoworks), the Socket.io + Redis notification engine, DynamoDB APIs at EPAM, and the loan-document AI pipeline. Interviewers love "we did X; at 10× scale I'd change Y".`,
  limits: [
    ['Typical length', '45–60 minutes'],
    ['Time budget', '~5 min requirements · ~5 estimates · ~5 API/data · ~15 high-level · ~15 deep dives · ~5 wrap-up'],
    ['Non-functional must-asks', 'Scale, latency, availability, consistency, durability, cost, compliance'],
    ['Deliverable', 'A diagram + clearly stated trade-offs, not a perfect system'],
  ],
  concepts: [
    { h: '1. Requirements', html: '<p><b>Functional</b>: the 3–5 core use cases (and what\'s out of scope). <b>Non-functional</b>: users, QPS, latency targets, availability, consistency needs, data retention, regions. Write them down.</p>' },
    { h: '2. Estimates', html: '<p>Rough QPS (average and peak), storage per year, bandwidth, read/write ratio. They decide caching, sharding and queueing. Round aggressively.</p>' },
    { h: '3. API & data model', html: '<p>The main endpoints/events and the core entities with their access patterns. This picks the database (relational vs key-value) and the keys.</p>' },
    { h: '4. High-level design', html: '<p>Clients → edge (CDN, gateway) → services → data stores, caches, queues. Walk one request end to end. Keep it simple first.</p>' },
    { h: '5. Deep dives & trade-offs', html: '<p>Bottlenecks, hot keys, failure modes, consistency, idempotency, monitoring. Offer options and pick one with reasons. Mention what you\'d do at 10× scale.</p>' },
  ],
  use: ['Every system design round', 'Architecture discussions at work (design docs)', 'Reviewing your own past projects as stories'],
  avoid: ['Jumping into Kafka and Kubernetes before knowing the requirements', 'Designing for Google scale when the problem is 100 QPS', 'Silent thinking: narrate decisions'],
  failures: [
    { w: 'Ran out of time with no complete design', why: 'Went deep on one component first.', fix: 'Time-box: complete high-level design by ~30 min, then deep dive.' },
    { w: '"Why did you choose X?" with no answer', why: 'Picked technologies by habit.', fix: 'State the requirement each choice serves and one alternative you rejected.' },
    { w: 'Missed the key challenge', why: 'Didn\'t ask about scale or consistency.', fix: 'Ask non-functional questions up front; confirm what the interviewer wants to dig into.' },
  ],
  qa: [
    { q: 'What do you ask first in a design interview?', a: '<p>Who are the users and what are the core use cases; what\'s out of scope; expected scale (daily users, peak QPS, data size); latency and availability targets; consistency needs (e.g. payments vs likes); and any constraints (cloud, compliance, budget). Then I summarise them back.</p>' },
    { q: 'How do you handle a question you don\'t know?', a: '<p>Reason from first principles out loud, state assumptions, propose a simple option and its trade-offs, and say how I\'d validate it (load test, metrics). Interviewers grade the reasoning, not memorised answers.</p>' },
  ],
  pitch: `I run design interviews in five steps: clarify functional and non-functional requirements, do rough estimates for QPS and storage, define the API and data model from access patterns, draw a simple high-level design and walk one request through it, then deep-dive into the bottlenecks and failure modes with explicit trade-offs. I time-box each step and narrate why every component is there.`,
  related: ['estimation', 'urlshortener', 'reliability/resilience'],
};
