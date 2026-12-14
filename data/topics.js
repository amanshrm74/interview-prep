// Registry of topics and subtopics. Each subtopic's content lives in data/<topic>/<id>.js
export const topics = [
  {
    id: 'aws',
    title: 'AWS & Services',
    icon: 'r-genericapplication',
    blurb: 'Serverless core, networking, integration, observability, IaC and GenAI on AWS — each with a live 3D flow.',
    subtopics: [
      { id: 's3', title: 'S3', icon: 's3', group: 'Storage & Data', tagline: 'Object storage for files, images, documents' },
      { id: 'dynamodb', title: 'DynamoDB', icon: 'dynamodb', group: 'Storage & Data', tagline: 'Serverless key-value / document database' },
      { id: 'lambda', title: 'Lambda', icon: 'lambda', group: 'Compute & APIs', tagline: 'Run code on events, pay per millisecond' },
      { id: 'apigateway', title: 'API Gateway', icon: 'apigw', group: 'Compute & APIs', tagline: 'Front door for your APIs' },
      { id: 'sqs', title: 'SQS', icon: 'sqs', group: 'Messaging & Events', tagline: 'Durable queue that decouples producers and consumers' },
      { id: 'sns', title: 'SNS', icon: 'sns', group: 'Messaging & Events', tagline: 'Pub/sub fan-out to many subscribers' },
      { id: 'eventbridge', title: 'EventBridge', icon: 'eventbridge', group: 'Messaging & Events', tagline: 'Content-based event routing & scheduling' },
      { id: 'stepfunctions', title: 'Step Functions', icon: 'stepfunctions', group: 'Messaging & Events', tagline: 'Visual workflows: retries, branches, sagas' },
      { id: 'cloudfront', title: 'CloudFront', icon: 'cloudfront', group: 'Networking & Edge', tagline: 'Global CDN that caches close to users' },
      { id: 'route53', title: 'Route 53', icon: 'route53', group: 'Networking & Edge', tagline: 'DNS, health checks and traffic routing' },
      { id: 'vpc', title: 'VPC', icon: 'vpc', group: 'Networking & Edge', tagline: 'Your private network inside AWS' },
      { id: 'cloudwatch', title: 'CloudWatch', icon: 'cloudwatch', group: 'Observability & IaC', tagline: 'Metrics, logs, alarms, dashboards' },
      { id: 'xray', title: 'X-Ray', icon: 'xray', group: 'Observability & IaC', tagline: 'Distributed tracing across services' },
      { id: 'cloudformation', title: 'CloudFormation', icon: 'cloudformation', group: 'Observability & IaC', tagline: 'Infrastructure as code with stacks' },
      { id: 'bedrock', title: 'Bedrock', icon: 'bedrock', group: 'AI on AWS', tagline: 'Managed foundation models, RAG, agents' },
    ],
  },
  { id: 'reliability', title: 'Reliability & Distributed Systems', icon: 'r-gear', blurb: 'Idempotency, retries, migrations, rate limiting, delivery guarantees.', soon: true, subtopics: [] },
  { id: 'node', title: 'Node.js & TypeScript', icon: 'r-server', blurb: 'Event loop, async patterns, Express, performance.', soon: true, subtopics: [] },
  { id: 'data', title: 'Data Layer', icon: 'r-database', blurb: 'PostgreSQL, Redis, caching, SQL vs NoSQL modelling.', soon: true, subtopics: [] },
  { id: 'realtime', title: 'Real-time & APIs', icon: 'r-internet', blurb: 'WebSockets, REST design, auth.', soon: true, subtopics: [] },
  { id: 'ai', title: 'AI Integration', icon: 'bedrock', blurb: 'LLM document pipelines, structured output, RAG, agents.', soon: true, subtopics: [] },
  { id: 'devops', title: 'DevOps, Observability & Quality', icon: 'r-gear', blurb: 'Logs/metrics/traces, Docker, CI/CD, testing.', soon: true, subtopics: [] },
  { id: 'design', title: 'System Design', icon: 'r-servers', blurb: 'Notification system, rate limiter, food delivery, document pipeline.', soon: true, subtopics: [] },
  { id: 'behavioral', title: 'Behavioral & Project Stories', icon: 'r-user', blurb: 'STAR stories from your own work.', soon: true, subtopics: [] },
];

export const getTopic = (id) => topics.find((t) => t.id === id);
