// Structured logging: JSON lines joined by a trace id, versus noisy, leaky console logs.
const COLS = ['time', 'service', 'level', 'msg', 'traceId', 'orderId'];
export default {
  engine: 'table',
  card: {
    emoji: '📓',
    hook: 'A ship\'s logbook: not "something went wrong", but time, ship, voyage number, event, position, who was on watch.',
    facts: [
      '<b>JSON logs</b> with level, message, service, and a <b>trace / correlation id</b> on every line (pino, Powertools Logger).',
      'Log events and decisions at the right level; metrics are for counting, traces for timing. Sample or drop debug noise in prod.',
      'Never log secrets or personal data: redact (tokens, PAN, phone). Set retention, because log ingestion is often the biggest observability bill.',
    ],
    trap: '<code>console.log(req.body)</code>: unsearchable text, personal data in logs, and a huge CloudWatch bill.',
  },
  scenarios: [
    {
      name: 'Find one request',
      cfg: { tables: [{ id: 'l', name: 'CloudWatch Logs Insights: all services', cols: COLS, tone: 'blue' }] },
      init: { rows: { l: [['10:02:01', 'api', 'info', 'order received', 'a7f3', '501'], ['10:02:01', 'api', 'info', 'order received', 'c19e', '502'], ['10:02:02', 'worker', 'info', 'payment charged', 'c19e', '502'], ['10:02:02', 'worker', 'error', 'payment declined', 'a7f3', '501'], ['10:02:03', 'api', 'info', 'order received', '9b02', '503'], ['10:02:04', 'notifier', 'warn', 'sms retry', 'a7f3', '501']].map((c, i) => ({ c, id: String(i) })) } },
      code: `fields @timestamp, service, level, msg
| filter traceId = 'a7f3'
| sort @timestamp`,
      steps: [
        { text: 'The API, worker and notifier all log <b>JSON lines</b>, interleaved from many requests.' },
        { text: 'Support reports that order 501 failed. One query by <code>traceId</code> pulls <b>the full story across services</b>.', line: 2, rows: { l: [['10:02:01', 'api', 'info', 'order received', 'a7f3', '501'], ['10:02:01', 'api', 'info', 'order received', 'c19e', '502'], ['10:02:02', 'worker', 'info', 'payment charged', 'c19e', '502'], ['10:02:02', 'worker', 'error', 'payment declined', 'a7f3', '501'], ['10:02:03', 'api', 'info', 'order received', '9b02', '503'], ['10:02:04', 'notifier', 'warn', 'sms retry', 'a7f3', '501']].map((c, i) => ({ c, id: String(i), tone: c[4] === 'a7f3' ? (c[2] === 'error' ? 'red' : 'green') : undefined, dim: c[4] !== 'a7f3' })) } },
        { text: 'A <b>metric filter</b> on <code>level = error</code> counts errors for alarms, so you don\'t need to read logs to know something\'s wrong.', note: '^Logs explain one request; metrics tell you when to look.' },
      ],
    },
    {
      name: 'Bad logging',
      cfg: { tables: [{ id: 'b', name: 'console.log everywhere', cols: ['line', 'problem'], tone: 'red' }] },
      steps: [
        { text: 'Free-text logs can\'t be filtered or joined across services.', rows: { b: [{ c: ['"Processing order..."', 'which order? which request?'], id: '1', tone: 'amber' }] } },
        { text: 'Request bodies with <b>personal data</b> end up in logs, a compliance problem.', '+rows': { b: [{ c: ['{ phone: "98…", card: "4111…" }', 'PII + card data in logs'], id: '2', tone: 'red', tag: '!leak' }] } },
        { text: 'Debug noise in production: <b>₹2 lakh/month</b> of ingestion, and the one useful error is buried.', '+rows': { b: [{ c: ['DEBUG ×40M lines/day', 'huge bill, signal lost'], id: '3', tone: 'red' }] }, note: '+Structured, redacted, levelled, sampled.' },
      ],
    },
  ],
};
