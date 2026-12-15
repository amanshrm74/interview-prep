export default {
  title: 'Infrastructure as Code',
  brain: `Clicking around the AWS console is like <b>building a house from memory</b>. Nobody can rebuild it exactly, and nobody knows who moved a wall. Infrastructure as Code is the <b>architect's blueprint in Git</b>. Every queue, table, bucket and permission is described in code, reviewed in pull requests, and applied by a tool that works out the <b>difference</b> between the blueprint and reality. A new environment is one command, and a drifted wall shows up as a diff.`,
  resume: `Your serverless stacks used IaC (CDK/SAM/CloudFormation) to define Lambdas, SQS queues, DynamoDB tables and API Gateway. Expect "CDK vs Terraform?", "how do you manage multiple environments?", "what is drift?" and "how do you avoid deleting a production database by accident?"`,
  scene: {
    nodes: [
      { id: 'code', text: 'cdk app (TypeScript)\nnew Queue · new Table · new Function', tone: 'purple', w: 2.6, pos: [-4.6, 0], size: 1.05, mpos: [0, -7.6] },
      { id: 'pr', icon: 'r-users', label: 'PR review', pos: [-4.6, 3], mpos: [-2, -4.6] },
      { id: 'diff', text: 'cdk diff / terraform plan\n+ 1 queue  ~ 1 policy', tone: 'amber', w: 2.3, pos: [-0.8, 0], size: 1, mpos: [1.4, -4.2] },
      { id: 'cfn', icon: 'cloudformation', label: 'CloudFormation stack', pos: [2.6, 0], mpos: [0, -1.2] },
      { id: 'sqs', icon: 'sqs', label: 'Queue', pos: [5.6, -2.4], mpos: [-2.2, 1.8] },
      { id: 'ddb', icon: 'dynamodb', label: 'Table (retain)', pos: [5.6, 0], mpos: [0, 2.2] },
      { id: 'fn', icon: 'lambda', label: 'Function', pos: [5.6, 2.4], mpos: [2.2, 1.8] },
    ],
    links: [['code', 'pr'], ['code', 'diff'], ['diff', 'cfn'], ['cfn', 'sqs'], ['cfn', 'ddb'], ['cfn', 'fn']],
    scenarios: [
      {
        name: 'Change via code',
        steps: [
          { text: 'Add a DLQ to the orders queue in TypeScript (CDK). The change is a normal PR — reviewed like application code.', flows: [{ from: 'code', to: 'pr', kind: 'req' }] },
          { text: 'CI runs <code>cdk diff</code> (or <code>terraform plan</code>) and posts what will change: +1 queue, ~1 redrive policy. Reviewers see infra impact before merge.', flows: [{ from: 'code', to: 'diff', kind: 'data' }] },
          { text: 'On merge, the pipeline deploys: CloudFormation computes the change set and applies it, with rollback on failure.', flows: [{ from: 'diff', to: 'cfn', kind: 'res' }, { from: 'cfn', to: 'sqs', kind: 'data', at: 0.8 }, { from: 'cfn', to: 'fn', kind: 'data', at: 0.8 }] },
        ],
      },
      {
        name: 'Protect state',
        steps: [
          { text: 'A refactor renames the table\'s logical id — the plan says <b>replace</b> (delete + create). That would wipe production data.', flows: [{ from: 'diff', to: 'ddb', kind: 'fail', label: 'replace!', bend: 0.6 }], badges: { ddb: '!replacement' } },
          { text: 'Safeguards: <code>RemovalPolicy.RETAIN</code>, deletion protection, stack termination protection, PITR, and a policy that blocks plans containing replacements of stateful resources.', badges: { ddb: 'retained' }, focus: ['ddb'] },
          { text: 'Someone hotfixes a setting in the console → <b>drift</b>. Drift detection flags it; the fix goes back into code.', flows: [{ from: 'cfn', to: 'ddb', kind: 'fail', label: 'drift' }] },
        ],
      },
    ],
  },
  limits: [
    ['AWS CDK', 'TypeScript/Python constructs → CloudFormation; great for AWS-only teams writing TS'],
    ['CloudFormation / SAM', 'Declarative YAML/JSON; SAM adds serverless shortcuts'],
    ['Terraform / OpenTofu', 'HCL, multi-cloud & SaaS providers; state file (S3 + locking)'],
    ['Others', 'Pulumi (general-purpose languages, multi-cloud)'],
    ['Practices', 'One stack per service/env, environment config via context/variables, plan in PRs, policy checks (cdk-nag, Checkov)'],
  ],
  concepts: [
    { h: 'Declarative + diff', html: '<p>You describe desired state; the tool computes the plan (create/update/replace/delete) and applies it. Always read the plan — especially replacements.</p>' },
    { h: 'CDK example', html: `<pre><code>const dlq = new sqs.Queue(this, 'OrdersDlq')
const queue = new sqs.Queue(this, 'Orders', {
  visibilityTimeout: Duration.seconds(60),
  deadLetterQueue: { queue: dlq, maxReceiveCount: 5 },
})
const table = new dynamodb.TableV2(this, 'OrdersTable', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  removalPolicy: RemovalPolicy.RETAIN,
})
queue.grantConsumeMessages(workerFn)   // least-privilege IAM</code></pre>` },
    { h: 'Environments', html: '<p>Same code, different parameters per environment (accounts per env is best practice). Promote infra changes through the pipeline like app code.</p>' },
    { h: 'State & drift', html: '<p>Terraform keeps a state file (remote, locked); CloudFormation keeps state in the stack. Manual console changes cause drift — detect and reconcile.</p>' },
    { h: 'Policy as code', html: '<p>Static checks (cdk-nag, Checkov, tfsec) catch public buckets, wildcard IAM, unencrypted storage before deploy.</p>' },
  ],
  use: [
    'All cloud resources, including IAM and monitoring',
    'Ephemeral preview environments per PR',
    'Multi-account setups with identical stacks',
  ],
  avoid: [
    'Console changes in production',
    'Applying without reading the plan',
    'Secrets hard-coded in templates',
  ],
  failures: [
    { w: 'Production table deleted', why: 'Logical id change caused replacement.', fix: 'RETAIN, deletion protection, plan review policies.' },
    { w: 'Environments differ mysteriously', why: 'Manual changes / drift.', fix: 'Everything in code; drift detection.' },
    { w: 'Terraform state corrupted', why: 'Local state, concurrent applies.', fix: 'Remote state with locking.' },
    { w: 'Over-permissive IAM', why: 'Wildcards for convenience.', fix: 'CDK grant methods, policy checks.' },
  ],
  qa: [
    { q: 'CDK vs Terraform?', a: '<p>CDK: imperative TypeScript constructs synthesised to CloudFormation — great abstractions and IAM helpers for AWS-only teams; state managed by CloudFormation. Terraform: declarative HCL with a huge provider ecosystem for multi-cloud and SaaS, explicit state file to manage. Choose by team skills and scope.</p>' },
    { q: 'How do you avoid destroying data with IaC?', a: '<p>Retain/deletion-protection on stateful resources, termination protection, backups/PITR, reviewing plans for replacements in PRs, policy checks that block risky changes, and separate stacks for stateful vs stateless resources.</p>' },
    { q: 'What is configuration drift?', a: '<p>When real infrastructure differs from what the code describes, usually due to manual changes. Detect it (CloudFormation drift detection, terraform plan) and reconcile by updating code, not the console.</p>' },
  ],
  pitch: `Everything in the cloud is code, including IAM, alarms and dashboards. For AWS-focused TypeScript teams I use CDK. Infra changes are PRs where CI posts the diff or plan, and merges deploy through the pipeline across separate accounts per environment. Stateful resources are retained with deletion protection and PITR. Plans that replace tables are blocked, policy checks like cdk-nag catch public buckets and wildcard IAM, and console changes are treated as drift to bring back into code.`,
  related: ['cicd', 'security', 'config', 'aws/cloudformation'],
  connects: [
    { s: 'aws/cloudformation', dir: 'out', how: 'CDK synthesises CloudFormation', why: 'Engine underneath.' },
    { s: 'cicd', dir: 'in', how: 'diff/plan in PRs, deploy on merge', why: 'Reviewed, automated infra.' },
    { s: 'security', dir: 'out', how: 'Policy-as-code checks', why: 'Catch misconfigurations early.' },
    { s: 'reliability/ha', dir: 'out', how: 'Identical stacks per region/account', why: 'Reproducible DR.' },
    { s: 'data/migrations', dir: 'in', how: 'Schema changes stay in app migrations', why: 'IaC owns resources, not rows.' },
  ],
  viz: [
    { nodes: [['c', null, 'code (desired)', 0, 0.8, { tone: 'purple' }], ['p', null, 'plan / diff', 2.6, 0.8, { tone: 'amber' }], ['r', 'cloudformation', 'reality', 5.2, 0.8]], edges: [['c', 'p', 'data'], ['p', 'r', 'res', 'apply']] },
    { nodes: [['q', 'sqs', 'queue + DLQ', 0, 0.8], ['g', null, 'grantConsume(fn)', 3, 0.8, { tone: 'green' }]], edges: [['q', 'g', 'res']] },
    { nodes: [['d', null, 'dev acct', 0, 0.8, { tone: 'blue' }], ['s', null, 'staging acct', 2.4, 0.8, { tone: 'amber' }], ['p', null, 'prod acct', 4.8, 0.8, { tone: 'green' }]], edges: [['d', 's', 'res'], ['s', 'p', 'res']], seq: true },
    { nodes: [['m', 'r-user', 'console change', 0, 0.8], ['d', null, 'drift detected', 3, 0.8, { tone: 'red' }]], edges: [['m', 'd', 'fail']] },
    { nodes: [['t', null, 'template', 0, 0.8, { tone: 'purple' }], ['n', null, 'cdk-nag / Checkov', 2.8, 0.8, { tone: 'red' }], ['ok', null, 'deploy', 5.4, 0.8, { tone: 'green' }]], edges: [['t', 'n', 'req'], ['n', 'ok', 'res']] },
  ],
};
