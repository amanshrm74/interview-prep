// Async patterns as timelines: the length of the bars is the latency your user feels.
const L3 = [{ id: 'u', label: 'getUser()', tone: 'blue' }, { id: 'o', label: 'getOrders()', tone: 'purple' }, { id: 'p', label: 'getPayment()', tone: 'amber' }];
export default {
  engine: 'lanes',
  card: {
    emoji: '📟',
    hook: 'A promise is a restaurant buzzer. Order everything at once, wait for the slowest buzzer.',
    facts: [
      'Independent calls: <code>Promise.all</code>, so total time = the <b>slowest</b> call, not the sum.',
      '<code>all</code> rejects on the first failure; <code>allSettled</code> gives every outcome; <code>race</code> = first to settle; <code>any</code> = first success.',
      'Bulk work needs a <b>concurrency limit</b>, and every outbound call needs a <b>timeout</b> (<code>AbortSignal.timeout</code>).',
    ],
    trap: 'A sequence of <code>await</code>s on independent calls is the most common hidden latency bug in Node code reviews.',
  },
  scenarios: [
    {
      name: 'Sequential vs parallel',
      cfg: { lanes: L3, max: 500, tick: 100 },
      code: `// ❌ sequential: 120 + 150 + 200 = 470 ms
const user = await getUser(id);
const orders = await getOrders(id);
const pay = await getPayment(id);

// ✅ parallel: ≈ max(120, 150, 200) = 200 ms
const [user, orders, pay] = await Promise.all([
  getUser(id), getOrders(id), getPayment(id),
]);`,
      steps: [
        { text: 'Naive code awaits each call before starting the next.', line: 2, bars: [{ lane: 'u', from: 0, to: 120, t: '120 ms' }], now: 120 },
        { text: '<code>getOrders</code> only <i>starts</i> after the user arrives, although it doesn\'t need it.', line: 3, '+bars': [{ lane: 'o', from: 120, to: 270, t: '150 ms' }], now: 270 },
        { text: 'Then payments. The user waits for the <b>sum</b>: 470 ms.', line: 4, '+bars': [{ lane: 'p', from: 270, to: 470, t: '200 ms' }], now: 470, total: '!sequential: 470 ms' },
        { text: 'The calls are independent, so start all three, then await them together with <code>Promise.all</code>.', line: '7-9', bars: [{ lane: 'o', from: 120, to: 270, t: 'before', dash: true, tone: 'grey' }, { lane: 'p', from: 270, to: 470, t: 'before', dash: true, tone: 'grey' }, { lane: 'u', from: 0, to: 120, t: '120 ms', id: 'pu' }, { lane: 'o', from: 0, to: 150, t: '150 ms', id: 'po' }, { lane: 'p', from: 0, to: 200, t: '200 ms', id: 'pp' }], now: 200, total: '+parallel: 200 ms' },
        { text: 'Total time is now the <b>slowest</b> call. Same code size, 2.3× faster. Only keep things sequential when a call <i>needs</i> the previous result.', note: '+Rule: start early, await late.' },
      ],
    },
    {
      name: 'One fails',
      cfg: { lanes: L3, max: 2500, tick: 500 },
      code: `// Promise.all: first rejection wins, other results are lost
await Promise.all([getUser(id), getOrders(id), getPayment(id)]);

// allSettled: every outcome, so you can degrade gracefully
const r = await Promise.allSettled([...]);
// [{status:'fulfilled', value}, …, {status:'rejected', reason}]

// timeouts on every outbound call
fetch(url, { signal: AbortSignal.timeout(2000) });`,
      steps: [
        { text: 'All three start together.', line: 2, bars: [{ lane: 'u', from: 0, to: 120, t: '✓' , tone: 'green' }, { lane: 'o', from: 0, to: 150, t: '✓', tone: 'green' }, { lane: 'p', from: 0, to: 90, t: '✗ 503', tone: 'red' }], now: 90 },
        { text: 'Payments fails at 90 ms, so <code>Promise.all</code> <b>rejects immediately</b>. User and orders are thrown away, though their requests keep running.', marks: [{ at: 90, t: '!all() rejects', tone: 'red' }], total: '!500 to the client' },
        { text: 'If an order page can be shown without payment status, use <code>Promise.allSettled</code>. You get all three outcomes and render a partial page.', line: '5-6', marks: [{ at: 150, t: '+allSettled resolves', tone: 'green' }], total: '+200 OK (payment: unavailable)' },
        { text: 'A worse failure: payments <b>hangs</b>. Without a timeout, the request hangs with it, and so do the sockets and pool connections.', line: 9, bars: [{ lane: 'u', from: 0, to: 120, t: '✓', tone: 'green' }, { lane: 'o', from: 0, to: 150, t: '✓', tone: 'green' }, { lane: 'p', from: 0, to: 2500, t: 'no answer…', tone: 'amber', id: 'hang' }], marks: [], now: 2500, total: '!hung request' },
        { text: '<code>AbortSignal.timeout(2000)</code> cuts it off at 2 s with a clear error, and the rest of the page still renders.', bars: [{ lane: 'u', from: 0, to: 120, t: '✓', tone: 'green' }, { lane: 'o', from: 0, to: 150, t: '✓', tone: 'green' }, { lane: 'p', from: 0, to: 2000, t: 'aborted at 2 s', tone: 'red', id: 'abort' }], marks: [{ at: 2000, t: '!timeout', tone: 'red' }], now: 2000, total: '~degraded but fast enough' },
      ],
    },
    {
      name: 'Concurrency limit',
      cfg: { max: 1000, tick: 200, lanes: [{ id: 's1', label: 'slot 1' }, { id: 's2', label: 'slot 2' }, { id: 's3', label: 'slot 3' }, { id: 's4', label: 'slot 4' }, { id: 's5', label: 'slot 5' }] },
      code: `// ❌ 5,000 requests at once → 429 rate limited, sockets exhausted
await Promise.all(addresses.map(geocode));

// ✅ at most 5 in flight
import pLimit from 'p-limit';
const limit = pLimit(5);
await Promise.all(addresses.map((a) => limit(() => geocode(a))));`,
      steps: [
        { text: '5,000 addresses to geocode. <code>Promise.all(map(…))</code> fires <b>all of them at once</b>. The API rate-limits, and your sockets, memory and DB pool suffer.', line: 2, lanes: [{ id: 'x', label: '5,000 at t=0' }], bars: [{ lane: 'x', from: 0, to: 1000, t: '429 Too Many Requests × 4,200', tone: 'red' }], total: '!job fails' },
        { text: 'With <code>p-limit(5)</code> there are five lanes. Each takes the next task the moment it finishes.', line: '5-7', lanes: null, bars: [{ lane: 's1', from: 0, to: 180, t: '#1' }, { lane: 's2', from: 0, to: 240, t: '#2' }, { lane: 's3', from: 0, to: 150, t: '#3' }, { lane: 's4', from: 0, to: 300, t: '#4' }, { lane: 's5', from: 0, to: 210, t: '#5' }], total: null },
        { text: 'As each lane frees up, the next address starts, so there are never more than 5 requests in flight.', '+bars': [{ lane: 's3', from: 150, to: 330, t: '#6', tone: 'purple' }, { lane: 's1', from: 180, to: 400, t: '#7', tone: 'purple' }, { lane: 's5', from: 210, to: 380, t: '#8', tone: 'purple' }, { lane: 's2', from: 240, to: 470, t: '#9', tone: 'purple' }, { lane: 's4', from: 300, to: 520, t: '#10', tone: 'purple' }] },
        { text: 'A 429 still happens now and then: <b>retry with exponential backoff + jitter</b> in the same slot. The job finishes reliably instead of melting the API.', '+bars': [{ lane: 's1', from: 400, to: 450, t: '429', tone: 'red' }, { lane: 's1', from: 450, to: 620, t: 'wait', tone: 'grey', dash: true }, { lane: 's1', from: 620, to: 820, t: '#11 retry ✓', tone: 'green' }, { lane: 's3', from: 330, to: 540, t: '#12', tone: 'purple' }, { lane: 's5', from: 380, to: 600, t: '#13', tone: 'purple' }], total: '+steady 5 in flight', note: '^Very large or long jobs belong in a queue (SQS) so they survive restarts.' },
      ],
    },
  ],
};
