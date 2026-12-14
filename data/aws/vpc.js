export default {
  title: 'Amazon VPC',
  brain: `Picture a <b>gated housing society</b>. The society (VPC) has its own address range. Some lanes face the main road (<b>public subnets</b>: the reception, the load balancer). Others are deep inside, with no gate of their own (<b>private subnets</b>: app servers, the database). The main gate is the <b>Internet Gateway</b>. Residents on inner lanes can go out to shop through a <b>one-way exit</b> (NAT gateway), but outsiders can't walk in that way. Every house has its own guard with a guest list (<b>security group</b>), and every lane has a checkpoint (<b>NACL</b>).`,
  resume: `Healthcare systems like Pivot Smartflow (hospital data) usually need <b>private networking</b>: databases in private subnets, VPC endpoints so traffic to AWS services never crosses the internet, and tightly scoped security groups. Interviewers like asking "where would your Lambda/RDS live and how does it reach the internet?"`,
  scene: {
    elevation: 55,
    nodes: [
      { id: 'net', icon: 'r-internet', label: 'Internet', pos: [-7, 0], size: 1.1 },
      { id: 'igw', icon: 'r-amazonvpcinternetgateway', label: 'Internet Gateway', pos: [-4.6, 0], size: 1.1 },
      { id: 'alb', icon: 'elb', label: 'ALB', pos: [-2, -1.3] },
      { id: 'nat', icon: 'r-amazonvpcnatgateway', label: 'NAT Gateway', pos: [-2, 1.7], size: 1.1 },
      { id: 'app', icon: 'r-amazonec2instance', label: 'App (ECS / Lambda)', pos: [2, -1.3], size: 1.2 },
      { id: 'db', icon: 'rds', label: 'RDS Postgres', pos: [2, 1.7] },
      { id: 's3', icon: 's3', label: 'S3 (gateway endpoint)', pos: [6.2, -1.6] },
      { id: 'ext', icon: 'r-internet', label: 'Payment API', pos: [6.2, 1.8], size: 1.1 },
    ],
    zones: [
      { label: 'VPC 10.0.0.0/16', rect: [-5.4, -3.3, 4.2, 3.3], color: '#8c4fff' },
      { label: 'Public subnet', rect: [-3.4, -2.8, -0.6, 2.9], color: '#3ddc84', level: 1 },
      { label: 'Private subnet', rect: [0.5, -2.8, 3.6, 2.9], color: '#4da3ff', level: 1 },
    ],
    links: [['net', 'igw'], ['igw', 'alb'], ['alb', 'app'], ['app', 'db'], ['app', 'nat'], ['nat', 'igw'], ['app', 's3', { bend: 0.5 }], ['igw', 'ext', { bend: -2.6 }]],
    scenarios: [
      {
        name: 'Inbound request',
        steps: [
          { text: 'A customer\'s HTTPS request enters the VPC through the <b>Internet Gateway</b>. The public subnet\'s route table has <code>0.0.0.0/0 → igw</code>.', flows: [{ from: 'net', to: 'igw', label: 'HTTPS :443' }] },
          { text: 'It reaches the <b>ALB</b> in the public subnet. The ALB\'s security group allows 443 from anywhere.', flows: [{ from: 'igw', to: 'alb' }], badges: { alb: 'SG: 443 from 0.0.0.0/0' } },
          { text: 'The ALB forwards to the app in a <b>private subnet</b>. The app\'s SG allows traffic <b>only from the ALB\'s security group</b> — not from IPs.', flows: [{ from: 'alb', to: 'app', label: ':3000' }], badges: { app: 'SG: from ALB-SG only' } },
          { text: 'App queries Postgres; the DB SG allows 5432 only from the app SG. Responses flow back automatically — <b>security groups are stateful</b>.', flows: [{ from: 'app', to: 'db', kind: 'data', label: ':5432' }, { from: 'db', to: 'app', kind: 'res', at: 1.3 }, { from: 'alb', to: 'net', kind: 'res', label: '200', at: 2.4, bend: 1 }] },
        ],
      },
      {
        name: 'Outbound via NAT',
        steps: [
          { text: 'The app must call an external payment API, but it has <b>no public IP</b>. The private route table sends <code>0.0.0.0/0 → NAT gateway</code>.', flows: [{ from: 'app', to: 'nat', label: 'POST /charge' }] },
          { text: 'NAT translates to its Elastic IP and goes out via the IGW. Replies come back; <b>new inbound connections can\'t</b> come in this way.', flows: [{ from: 'nat', to: 'igw' }, { from: 'igw', to: 'ext', at: 1.2 }, { from: 'ext', to: 'igw', kind: 'res', at: 2.4 }] },
          { text: 'NAT gateways cost per hour <b>and per GB</b>, and live in one AZ — run one per AZ for resilience, and avoid sending AWS-service traffic through them…', focus: ['nat'], badges: { nat: '$ per GB processed' } },
        ],
      },
      {
        name: 'VPC endpoint',
        steps: [
          { text: '…because AWS services have <b>VPC endpoints</b>. A <b>gateway endpoint</b> for S3 (and DynamoDB) adds a route; traffic stays on the AWS network.', flows: [{ from: 'app', to: 's3', kind: 'data', label: 'PUT invoice.pdf' }], badges: { s3: 'no NAT · free' } },
          { text: '<b>Interface endpoints</b> (PrivateLink) put an ENI with a private IP in your subnet for other services (SQS, Secrets Manager, Bedrock…). Hourly + per-GB cost, but no internet path at all.', focus: ['app', 's3'] },
        ],
      },
      {
        name: 'Blocked',
        steps: [
          { text: 'An attacker tries to reach the database directly from the internet.', flows: [{ from: 'net', to: 'db', kind: 'fail', label: ':5432', bend: 2 }] },
          { text: 'It fails at several layers: the private subnet has <b>no route from the IGW</b>, the DB has no public IP, and its SG only allows the app SG. <b>Defense in depth.</b>', badges: { db: '!no route · SG deny' }, focus: ['db'] },
        ],
      },
    ],
  },
  limits: [
    ['CIDR size', '/16 (65,536 IPs) to /28 (16 IPs); secondary CIDRs can be added'],
    ['Reserved IPs', '5 per subnet (network, router, DNS, future, broadcast)'],
    ['Subnet scope', 'A subnet lives in exactly one AZ'],
    ['Security groups', 'Stateful, allow rules only, reference other SGs; default 5 SGs per ENI, 60 inbound + 60 outbound rules each'],
    ['NACLs', 'Stateless, allow + deny, numbered rules evaluated in order, per subnet'],
    ['NAT Gateway', 'Zonal, managed, scales up to 100 Gbps; billed hourly + per GB'],
  ],
  concepts: [
    { h: 'Public vs private subnet', html: '<p>The only difference is the <b>route table</b>: a public subnet routes <code>0.0.0.0/0</code> to an Internet Gateway; a private subnet routes it to a NAT (or nowhere).</p>' },
    { h: 'Security group vs NACL', html: '<ul><li><b>SG</b>: on the ENI/instance, stateful, allow-only, can reference SGs — your main tool</li><li><b>NACL</b>: on the subnet, stateless (allow return ports explicitly), supports deny — coarse guard rail</li></ul>' },
    { h: 'Connecting VPCs', html: '<p><b>Peering</b>: 1-to-1, non-transitive. <b>Transit Gateway</b>: hub-and-spoke for many VPCs/VPNs. <b>PrivateLink</b>: expose one service privately without full network access.</p>' },
    { h: 'Lambda in a VPC', html: '<p>Needed to reach RDS/ElastiCache in private subnets. Uses shared Hyperplane ENIs. A VPC Lambda has <b>no internet</b> unless the subnet routes to a NAT — or use VPC endpoints for AWS services.</p>' },
    { h: 'Visibility', html: '<p><b>VPC Flow Logs</b> record accepted/rejected traffic (to CloudWatch/S3) — the first stop when debugging "connection timed out".</p>' },
  ],
  use: [
    'Anything with databases/caches that must not be public (RDS, ElastiCache)',
    'Compliance-sensitive data (healthcare, finance) that must stay on private paths',
    'Hybrid connectivity to on-prem via VPN/Direct Connect',
  ],
  avoid: [
    'Putting Lambdas in a VPC that only talk to DynamoDB/S3/public APIs — adds NAT cost and complexity without benefit',
    'Single NAT gateway for multi-AZ production (AZ outage = no egress)',
  ],
  failures: [
    { w: 'Lambda times out calling an external API', why: 'Lambda in a private subnet with no NAT route.', fix: 'NAT gateway route, or move the function out of the VPC if it doesn\'t need private resources.' },
    { w: 'Connection timed out to RDS', why: 'SG doesn\'t allow the caller\'s SG, or NACL blocks ephemeral return ports.', fix: 'SG-to-SG rule; check Flow Logs for REJECT.' },
    { w: 'Huge NAT bill', why: 'S3/DynamoDB/ECR traffic flowing through NAT.', fix: 'Gateway endpoints for S3/DynamoDB, interface endpoints for ECR etc.' },
    { w: 'Ran out of IPs', why: 'Small subnets + many ENIs (Lambda, ECS tasks, EKS pods).', fix: 'Plan CIDRs generously; add secondary CIDRs.' },
  ],
  qa: [
    { q: 'What makes a subnet public?', a: '<p>A route to an Internet Gateway in its route table (and resources having public IPs). Private subnets route outbound internet traffic via a NAT gateway, or have no internet route at all.</p>' },
    { q: 'Security groups vs NACLs?', a: '<p>SGs are stateful, attached to ENIs, allow-only, and can reference other SGs — the primary control. NACLs are stateless subnet-level filters with ordered allow/deny rules — used for coarse blocks like denying a bad IP range. Stateless means you must allow return traffic on ephemeral ports.</p>' },
    { q: 'How does a Lambda in a VPC reach S3 and the internet?', a: '<p>For S3/DynamoDB, add a gateway endpoint — private and free. For other AWS services, interface endpoints. For the public internet, route the subnet\'s 0.0.0.0/0 to a NAT gateway in a public subnet (one per AZ for HA).</p>' },
    { q: 'Design a 3-tier network for an app.', a: '<p>VPC across 2–3 AZs. Public subnets: ALB + NAT gateways. Private app subnets: ECS/Lambda. Private data subnets: RDS/ElastiCache with no internet route. SG chain: ALB-SG → App-SG → DB-SG. VPC endpoints for S3/DynamoDB/Secrets Manager, Flow Logs on, and WAF on the ALB/CloudFront.</p>' },
  ],
  pitch: `A VPC is my private, isolated network in AWS. I split it into public subnets, which route to an Internet Gateway and hold load balancers and NAT, and private subnets, which hold apps and databases. Security comes in layers: route tables decide <i>if</i> traffic can get somewhere, stateful security groups chained by reference (ALB → app → DB) decide <i>who</i> can talk, and NACLs are coarse subnet guards. Private workloads reach the internet through per-AZ NAT gateways, and reach AWS services through VPC endpoints, which keeps traffic private and cuts NAT cost.`,
  related: ['route53', 'lambda', 'cloudwatch', 'apigateway'],
};
