export default {
  ticket: 'Lab · AWS, ~3 h (free tier)',
  brief: `Deploy a <b>serverless URL shortener</b> with infrastructure as code: API Gateway → Lambda (Node/TS) → DynamoDB, with a custom-alias option, click counting, and alarms. Everything is created and destroyed by IaC.`,
  choices: [{ h: 'IaC tool', options: ['AWS SAM', 'AWS CDK (TypeScript)', 'Terraform', 'Serverless Framework'] }],
  milestones: [
    { h: 'Table design', goal: 'One DynamoDB table: PK = code; attributes: url, createdAt, clicks, ttl (optional expiry). On-demand billing.', hints: ['Conditional put <code>attribute_not_exists(pk)</code> to reject duplicate aliases.', 'Use the TTL attribute for links that expire.'], check: 'Creating the same alias twice → second request gets 409.' },
    { h: 'Functions', goal: 'POST /links (validate URL, generate a base62 code or accept an alias), GET /{code} → 301 redirect + atomic click increment.', hints: ['<code>UpdateItem ADD clicks :one</code> is atomic.', 'Validate http/https only: no javascript: URLs (open-redirect/XSS).'], check: '<code>curl -i https://…/abc123</code> → 301 Location; clicks goes up.' },
    { h: 'IaC + least privilege', goal: 'Each function gets only the DynamoDB actions it needs on that one table; log retention is set.', hints: ['SAM: DynamoDBCrudPolicy / DynamoDBReadPolicy. CDK: table.grantReadData(fn).'], check: 'IAM policies have no <code>dynamodb:*</code> and no <code>Resource: *</code>.' },
    { h: 'Observability', goal: 'Structured JSON logs with request id; CloudWatch alarm on 5xx rate and Lambda errors; X-Ray tracing on.', hints: ['Powertools for AWS Lambda (TypeScript) gives logger, tracer and metrics.'], check: 'A forced error shows up in the alarm and an X-Ray trace.' },
    { h: 'Protect it', goal: 'Throttling on API Gateway (rate + burst); request validation; optional API key for POST.', hints: ['Usage plans + API keys, or a JWT authorizer.'], check: 'Load test (e.g. 100 rps with hey/k6) gets 429s beyond the limit, not errors.' },
    { h: 'Clean up', goal: 'One command destroys everything.', hints: [], check: '<code>sam delete</code> / <code>cdk destroy</code> / <code>terraform destroy</code> leaves nothing billable.' },
  ],
  files: [{ name: 'redirect handler (sketch)', body: `export const handler = async (event: APIGatewayProxyEventV2) => {
  const code = event.pathParameters?.code;
  const { Attributes } = await ddb.send(new UpdateCommand({
    TableName: process.env.TABLE, Key: { pk: code },
    UpdateExpression: 'ADD clicks :one',
    ConditionExpression: 'attribute_exists(pk)',   // don't create items for unknown codes
    ExpressionAttributeValues: { ':one': 1 }, ReturnValues: 'ALL_NEW',
  })).catch((e) => (e.name === 'ConditionalCheckFailedException' ? {} : Promise.reject(e)));
  if (!Attributes) return { statusCode: 404 };
  return { statusCode: 301, headers: { Location: Attributes.url, 'Cache-Control': 'max-age=300' } };
};` }],
  pitfalls: ['Hot partition on a viral link: clicks writes to one item (shard the counter or aggregate via a stream).', 'Initialising SDK clients inside the handler (slower cold and warm starts).', 'Forgetting log retention: logs grow forever.', 'Open redirect: accepting any scheme.'],
  followups: [
    { q: '301 vs 302 for a shortener?', a: '301 is cached by browsers (less load, but clicks are not counted on repeat visits and you can\'t change the target); 302 always hits you, so analytics are accurate.' },
    { q: 'How would you count clicks at 10k/s on one link?', a: 'Write-sharded counters (pk = code#n), or send click events to Kinesis/SQS and aggregate in batches.' },
    { q: 'Cold starts: how do you reduce them?', a: 'Smaller bundles (esbuild, tree-shaking), init outside the handler, more memory (= more CPU), provisioned concurrency for critical paths, SnapStart where supported.' },
  ],
};
