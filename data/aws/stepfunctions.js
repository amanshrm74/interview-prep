export default {
  title: 'AWS Step Functions',
  brain: `Picture a <b>project manager holding a flowchart</b>. They don't cook, pay or deliver anything themselves. They call the right specialist at each box, wait for the answer, <b>retry</b> when someone is busy, take a different path when something fails, and <b>undo earlier steps</b> if the whole job can't finish (a saga). They also write down every step, so you can see exactly where an order got stuck.`,
  resume: `Your loan-document workflow had <b>classification → extraction → routing</b> stages. That's a natural state machine, with a retry per stage, a Choice on document type, human review when confidence is low (wait for a callback), and clear visibility of which documents are stuck where.`,
  scene: {
    nodes: [
      { id: 'api', icon: 'apigw', label: 'POST /orders', pos: [-6, 0] },
      { id: 'sfn', icon: 'stepfunctions', label: 'Order workflow', pos: [-2.8, 0] },
      { id: 'stock', icon: 'lambda', label: 'Reserve stock', pos: [0.6, -2.6] },
      { id: 'pay', icon: 'lambda', label: 'Charge payment', pos: [0.6, -0.2] },
      { id: 'rider', icon: 'lambda', label: 'Assign rider', pos: [0.6, 2.2] },
      { id: 'ddb', icon: 'dynamodb', label: 'Orders table', pos: [3.9, -2.6] },
      { id: 'refund', icon: 'lambda', label: 'Refund (compensate)', pos: [3.9, -0.2] },
      { id: 'rest', icon: 'r-users', label: 'Restaurant', pos: [3.9, 2.4] },
    ],
    links: [['api', 'sfn'], ['sfn', 'stock'], ['sfn', 'pay'], ['sfn', 'rider'], ['stock', 'ddb'], ['sfn', 'refund', { bend: -1 }], ['sfn', 'rest', { bend: 1.4 }]],
    scenarios: [
      {
        name: 'Happy path',
        steps: [
          { text: 'API Gateway starts an execution directly (<code>StartExecution</code>) with the order as input.', flows: [{ from: 'api', to: 'sfn', label: 'StartExecution' }] },
          { text: 'State 1 — <b>Task</b>: reserve stock. Each state gets JSON input and passes JSON output to the next.', flows: [{ from: 'sfn', to: 'stock' }, { from: 'stock', to: 'ddb', kind: 'data', at: 1.2 }, { from: 'stock', to: 'sfn', kind: 'res', label: 'reserved', at: 1.2 }] },
          { text: 'State 2 — charge payment.', flows: [{ from: 'sfn', to: 'pay' }, { from: 'pay', to: 'sfn', kind: 'res', label: 'paid', at: 1.4 }] },
          { text: 'State 3 — assign a rider. The execution history records every transition with inputs/outputs: you can see exactly where any order is.', flows: [{ from: 'sfn', to: 'rider' }, { from: 'rider', to: 'sfn', kind: 'res', label: 'rider 17', at: 1.4 }], badges: { sfn: 'Succeeded' } },
        ],
      },
      {
        name: 'Retry with backoff',
        steps: [
          { text: 'The payment provider times out.', flows: [{ from: 'sfn', to: 'pay', kind: 'fail', label: 'States.Timeout' }] },
          { text: 'The state\'s <b>Retry</b> block (<code>IntervalSeconds 2, BackoffRate 2, MaxAttempts 3, Jitter FULL</code>) waits 2 s, then 4 s… without any retry code in your Lambda.', flows: [{ from: 'sfn', to: 'pay', kind: 'fail', label: 'retry 2 s', at: 0.2 }, { from: 'sfn', to: 'pay', label: 'retry 4 s', at: 2 }], badges: { pay: 'attempt 3' } },
          { text: 'Third attempt succeeds; the workflow continues as if nothing happened.', flows: [{ from: 'pay', to: 'sfn', kind: 'res', label: 'paid' }] },
        ],
      },
      {
        name: 'Saga compensation',
        steps: [
          { text: 'Stock reserved and payment taken — but no rider is available, even after retries.', flows: [{ from: 'sfn', to: 'rider', kind: 'fail', label: 'NoRiderAvailable' }] },
          { text: 'A <b>Catch</b> on that state routes to compensation steps instead of failing silently.', focus: ['sfn'], badges: { sfn: 'Catch → compensate' } },
          { text: 'Undo in reverse order: <b>refund</b> the payment, <b>release</b> the stock. Each compensation is idempotent. This is the <b>saga pattern</b> — distributed "transactions" without 2-phase commit.', flows: [{ from: 'sfn', to: 'refund', kind: 'res', label: 'refund' }, { from: 'sfn', to: 'stock', kind: 'res', label: 'release', at: 1.2 }] },
        ],
      },
      {
        name: 'Wait for callback',
        steps: [
          { text: 'The workflow asks the restaurant to accept the order, passing a <b>task token</b> (<code>.waitForTaskToken</code>).', flows: [{ from: 'sfn', to: 'rest', kind: 'event', label: 'accept? + taskToken' }], badges: { sfn: 'paused (no cost while waiting)' } },
          { text: 'Minutes later the restaurant taps "Accept". Your API calls <code>SendTaskSuccess(token)</code>, and the execution resumes. A <code>HeartbeatSeconds</code>/timeout auto-cancels if they never answer.', flows: [{ from: 'rest', to: 'sfn', kind: 'res', label: 'SendTaskSuccess' }] },
        ],
      },
    ],
  },
  limits: [
    ['Standard workflows', 'Up to 1 year per execution, exactly-once state execution, priced per state transition, full history'],
    ['Express workflows', 'Up to 5 minutes, very high rate, priced by requests + duration; at-least-once (async) or at-most-once (sync)'],
    ['Payload between states', '256 KB — pass S3 keys for larger data'],
    ['Execution history', '25,000 events per Standard execution (use child workflows for long loops)'],
    ['Distributed Map', 'Up to 10,000 parallel child executions over items, e.g. S3 objects'],
  ],
  concepts: [
    { h: 'State types', html: '<p><b>Task</b> (do work), <b>Choice</b> (branch), <b>Parallel</b>, <b>Map</b> (loop over items), <b>Wait</b>, <b>Pass</b>, <b>Succeed/Fail</b>. Defined in Amazon States Language (JSON), with JSONata or JSONPath for data shaping.</p>' },
    { h: 'Error handling', html: '<p><b>Retry</b> per error type with exponential backoff, max delay and jitter; <b>Catch</b> to route failures to fallback/compensation states. Errors like <code>States.Timeout</code>, <code>States.TaskFailed</code>, or your own error names.</p>' },
    { h: 'Integration patterns', html: '<ul><li><b>Request/response</b>: call and move on</li><li><b>.sync</b>: wait for a job (ECS task, Glue, child workflow) to finish</li><li><b>.waitForTaskToken</b>: pause until a human/external system calls back</li></ul>' },
    { h: 'SDK integrations', html: '<p>Call 200+ AWS services directly (DynamoDB PutItem, SQS SendMessage, Bedrock InvokeModel) without a Lambda in between — less code, less cost.</p>' },
    { h: 'Orchestration vs choreography', html: '<p>Orchestration (Step Functions) = central coordinator, easy to see and change flow. Choreography (EventBridge events) = services react independently, looser coupling but harder to trace end-to-end.</p>' },
  ],
  use: [
    'Multi-step business processes with retries, branches and compensation (orders, onboarding, payments)',
    'Long-running or human-in-the-loop workflows (approvals, document review)',
    'Batch fan-out over thousands of items (Distributed Map)',
    'Replacing chains of Lambdas calling Lambdas',
  ],
  avoid: [
    'Simple single-step async work → SQS + Lambda is cheaper',
    'Very high-frequency tiny workflows on Standard (cost per transition) → Express',
    'Large data flowing between steps (> 256 KB) without S3',
  ],
  failures: [
    { w: 'Payload too large', why: 'Passing whole documents between states.', fix: 'Store in S3, pass keys; use ResultSelector/OutputPath to trim outputs.' },
    { w: 'Execution stuck forever', why: 'Waiting for a task token that never comes.', fix: 'TimeoutSeconds/HeartbeatSeconds on callback tasks + Catch.' },
    { w: 'Duplicate side effects on retry', why: 'Task partly succeeded before timing out.', fix: 'Idempotent tasks with idempotency keys (e.g. payment idempotency key = executionId).' },
    { w: 'History limit reached', why: 'Huge loops in one Standard execution.', fix: 'Distributed Map or start child executions.' },
  ],
  qa: [
    { q: 'How would you implement a distributed transaction across services?', a: '<p>The <b>saga pattern</b>: a sequence of local transactions, each with a compensating action. With Step Functions I orchestrate the steps, add Retry with backoff for transient errors, and on a terminal failure Catch routes to compensations in reverse order (refund, release stock). Every step and compensation is idempotent, keyed on the execution or order ID.</p>' },
    { q: 'Standard vs Express workflows?', a: '<p>Standard: long-running (up to a year), exactly-once, full visual history, priced per transition — business processes. Express: up to 5 minutes, high volume, cheap, at-least-once — event processing and short API orchestrations. Mix them: a Standard parent with Express children for high-volume inner loops.</p>' },
    { q: 'Why not just chain Lambdas?', a: '<p>Lambda-calls-Lambda couples functions, doubles cost while the caller waits, and hand-rolled retries and error paths get messy and invisible. Step Functions gives declarative retries and catches, waits with no compute cost, a visual execution history for debugging, and direct service integrations.</p>' },
  ],
  pitch: `Step Functions is a managed workflow orchestrator. I describe states (tasks, choices, parallel branches, maps, waits) and it calls services, passes JSON between steps, and keeps a full execution history. Error handling is declarative: <b>Retry</b> with exponential backoff and jitter, and <b>Catch</b> to route to fallbacks. That makes it my go-to for <b>sagas</b> with compensating actions. Standard workflows suit long-running business processes, including human approvals via task tokens. Express workflows suit high-volume, short event processing.`,
  related: ['lambda', 'eventbridge', 'sqs', 'dynamodb', 'bedrock'],
};
