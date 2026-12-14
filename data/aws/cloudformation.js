export default {
  title: 'AWS CloudFormation',
  brain: `Picture handing an <b>architect's blueprint</b> to a building contractor. You don't say "lay this brick, then that one". You describe <b>what the finished building looks like</b> (template), and the contractor works out the order: foundation before walls, walls before roof (dependency graph). They build it as one project (<b>stack</b>). If something fails halfway, they <b>tear down the half-built part</b> and restore what was there before (<b>rollback</b>). For changes, they first show you exactly what will be modified or demolished (<b>change set</b>).`,
  resume: `You've worked on CI/CD with Jenkins and Docker. In serverless teams the deploy usually goes <b>CI → SAM/CDK synth → CloudFormation change set → deploy</b>. Be ready to explain how a Lambda, API, queue and table get created reproducibly per environment (dev/stage/prod), and how you avoid replacing a production table by accident.`,
  scene: {
    nodes: [
      { id: 'dev', icon: 'r-user', label: 'You (git push)', pos: [-6.2, 0], size: 1.1 },
      { id: 'tpl', icon: 'r-document', label: 'template.yaml (SAM / CDK)', pos: [-3.6, 0], size: 1.1 },
      { id: 'cfn', icon: 'cloudformation', label: 'CloudFormation', pos: [-0.6, 0] },
      { id: 'ddb', icon: 'dynamodb', label: 'OrdersTable', pos: [3, -3.3] },
      { id: 'q', icon: 'sqs', label: 'OrdersQueue', pos: [3, -1.1] },
      { id: 'fn', icon: 'lambda', label: 'OrderFunction', pos: [3, 1.1] },
      { id: 'api', icon: 'apigw', label: 'OrdersApi', pos: [3, 3.3] },
      { id: 'con', icon: 'r-user', label: 'Someone in console', pos: [6, 1.1], size: 1 },
    ],
    zones: [{ label: 'Stack: orders-prod', rect: [1.8, -4.3, 4.4, 4.4], color: '#e7157b' }],
    links: [['dev', 'tpl'], ['tpl', 'cfn'], ['cfn', 'ddb'], ['cfn', 'q'], ['cfn', 'fn'], ['cfn', 'api'], ['con', 'fn']],
    scenarios: [
      {
        name: 'Create stack',
        steps: [
          { text: 'You describe resources declaratively in YAML (or generate it with SAM/CDK). CI submits the template.', flows: [{ from: 'dev', to: 'tpl', label: 'git push' }, { from: 'tpl', to: 'cfn', kind: 'data', label: 'CreateStack', at: 1.2 }] },
          { text: 'CloudFormation builds a <b>dependency graph</b> from <code>!Ref</code>/<code>!GetAtt</code>: the function needs the table name and queue URL, so those are created first, <b>in parallel</b>.', flows: [{ from: 'cfn', to: 'ddb', kind: 'data' }, { from: 'cfn', to: 'q', kind: 'data' }], badges: { ddb: 'CREATE_COMPLETE', q: 'CREATE_COMPLETE' } },
          { text: 'Then the Lambda (env vars from the table/queue outputs), then the API that integrates with it.', flows: [{ from: 'cfn', to: 'fn', kind: 'data' }, { from: 'cfn', to: 'api', kind: 'data', at: 1.4 }], badges: { fn: 'CREATE_COMPLETE', api: 'CREATE_COMPLETE' } },
          { text: 'Stack is <b>CREATE_COMPLETE</b>. Same template + different parameters = identical dev/stage/prod environments.', focus: ['cfn'], badges: { cfn: 'CREATE_COMPLETE' } },
        ],
      },
      {
        name: 'Change set',
        steps: [
          { text: 'You rename the table\'s partition key in the template and open a PR.', flows: [{ from: 'dev', to: 'tpl', label: 'edit' }] },
          { text: 'A <b>change set</b> previews the impact before anything happens: Lambda = Modify, Table = <b>Replacement: True</b> (key schema can\'t change in place).', flows: [{ from: 'tpl', to: 'cfn', kind: 'data', label: 'CreateChangeSet' }], badges: { ddb: '!REPLACE', fn: 'Modify' } },
          { text: 'Replacing = create new, delete old = <b>data loss</b>. Guard rails: <code>DeletionPolicy: Retain</code> + <code>UpdateReplacePolicy: Retain</code>, stack policies, and reviewing change sets in CI.', focus: ['ddb'] },
        ],
      },
      {
        name: 'Rollback',
        steps: [
          { text: 'A deploy updates the function and the API. The API update fails (e.g. invalid integration).', flows: [{ from: 'cfn', to: 'fn', kind: 'data', label: 'update ✓' }, { from: 'cfn', to: 'api', kind: 'fail', label: 'UPDATE_FAILED', at: 1.2 }] },
          { text: 'CloudFormation <b>automatically rolls back</b> every change in this update to the last known good state. The stack ends in <b>UPDATE_ROLLBACK_COMPLETE</b>; no half-deployed system.', flows: [{ from: 'cfn', to: 'fn', kind: 'res', label: 'revert' }], badges: { cfn: 'UPDATE_ROLLBACK_COMPLETE' } },
          { text: 'You can add <b>rollback triggers</b>: CloudWatch alarms watched during and after deploy that roll back on errors.', focus: ['cfn'] },
        ],
      },
      {
        name: 'Drift',
        steps: [
          { text: 'During an incident someone changes the Lambda timeout in the console.', flows: [{ from: 'con', to: 'fn', kind: 'fail', label: 'timeout 30 → 60' }] },
          { text: '<b>Drift detection</b> compares real resources to the template and flags <b>DRIFTED</b>. The next deploy may overwrite the manual fix — make changes through code.', flows: [{ from: 'cfn', to: 'fn', label: 'DetectStackDrift' }], badges: { fn: '!DRIFTED' } },
        ],
      },
    ],
  },
  limits: [
    ['Resources per stack', '500'],
    ['Template size', '51,200 bytes inline; 1 MB when uploaded to S3'],
    ['Parameters / outputs', '200 each per template'],
    ['Stack sets', 'Deploy one template across many accounts/regions'],
    ['Cost', 'Free for AWS resource types; you pay for the resources created'],
  ],
  concepts: [
    { h: 'Template sections', html: '<p><b>Parameters</b> (inputs per env), <b>Mappings</b>, <b>Conditions</b>, <b>Resources</b> (the only required one), <b>Outputs</b> (exported values), plus <b>Transform</b> (e.g. SAM).</p>' },
    { h: 'Intrinsic functions', html: '<p><code>!Ref</code> (ID/name), <code>!GetAtt</code> (attributes like ARN), <code>!Sub</code> (string interpolation), <code>!ImportValue</code>, <code>!If</code>, <code>!Join</code>. They also define the dependency order; <code>DependsOn</code> for implicit ones.</p>' },
    { h: 'SAM & CDK', html: '<p><b>SAM</b>: shorthand for serverless (<code>AWS::Serverless::Function</code>), local testing. <b>CDK</b>: write infra in TypeScript with loops/types/constructs → <code>cdk synth</code> produces CloudFormation. Both deploy through CloudFormation.</p>' },
    { h: 'Update behaviours', html: '<p>Each property change is <b>No interruption</b>, <b>Some interruption</b>, or <b>Replacement</b> — documented per property. Always read change sets for Replacement on stateful resources.</p>' },
    { h: 'Splitting stacks', html: '<p>Separate stateful (DB, buckets) from stateless (functions, APIs) stacks; share via outputs/exports or SSM parameters; nested stacks for reuse.</p>' },
    { h: 'Custom resources', html: '<p>A Lambda that CloudFormation calls on create/update/delete for things it doesn\'t support natively (seed data, third-party setup).</p>' },
  ],
  use: [
    'All AWS infrastructure in production — reproducible, reviewable, versioned',
    'Identical multi-environment setups (dev/stage/prod) with parameters',
    'Multi-account guard rails with StackSets',
  ],
  avoid: [
    'Click-ops changes to managed resources (causes drift)',
    'Multi-cloud infra in one tool → Terraform/Pulumi',
    'Huge monolithic stacks mixing data and code with different lifecycles',
  ],
  failures: [
    { w: 'Production table replaced', why: 'Changed an immutable property (key schema, name).', fix: 'Review change sets, DeletionPolicy/UpdateReplacePolicy Retain, stack policy, termination protection.' },
    { w: 'Stack stuck in UPDATE_ROLLBACK_FAILED', why: 'Rollback couldn\'t revert a resource changed outside CloudFormation.', fix: 'ContinueUpdateRollback (optionally skipping resources), fix drift.' },
    { w: 'Can\'t delete stack', why: 'Non-empty S3 bucket or exported output in use by another stack.', fix: 'Empty the bucket (or Retain it), remove the importing stack\'s dependency first.' },
    { w: 'Circular dependency', why: 'Two resources reference each other (e.g. SG rules, Lambda + permission + bucket notification).', fix: 'Split into separate resources (AWS::EC2::SecurityGroupIngress), restructure refs.' },
  ],
  qa: [
    { q: 'What is a change set and why use it?', a: '<p>A preview of what an update will do to each resource: Add, Modify (with or without interruption) or Replace. Reviewing it in CI catches dangerous replacements of stateful resources before deploy. You execute the change set only once approved.</p>' },
    { q: 'How do you protect stateful resources?', a: '<p>Keep them in their own stack; set <code>DeletionPolicy: Retain</code> and <code>UpdateReplacePolicy: Retain</code>; enable termination protection and stack policies that deny Replace/Delete; turn on PITR/versioning; review change sets.</p>' },
    { q: 'CDK vs SAM vs raw CloudFormation vs Terraform?', a: '<p>All AWS-native options end as CloudFormation. Raw YAML: explicit but verbose. SAM: concise for serverless, local invoke. CDK: real TypeScript with reusable constructs and type safety — my preference for larger apps. Terraform: multi-cloud, its own state file and plan/apply workflow.</p>' },
    { q: 'What happens when a deployment fails halfway?', a: '<p>CloudFormation rolls back all resources changed in that operation to their previous state, so the stack is consistent. Rollback triggers can also roll back if CloudWatch alarms fire during the deploy.</p>' },
  ],
  pitch: `CloudFormation is AWS's infrastructure as code. I declare resources in a template (usually generated by SAM or CDK in TypeScript), and CloudFormation works out the dependency order and creates or updates everything as one stack. A failed update <b>rolls back automatically</b>, so environments are reproducible across dev, stage and prod. I review <b>change sets</b> to catch resource replacements, protect stateful resources with Retain policies and separate stacks, and avoid console changes because they cause drift.`,
  related: ['lambda', 'apigateway', 'dynamodb', 'cloudwatch'],
};
