export default {
  connects: [
    { s: 'lambda', dir: 'both', how: 'SDK calls (HTTPS) · Streams → Lambda event source mapping', why: 'Lambda reads/writes items with no connection pool; Streams trigger Lambda on every change for CDC (notifications, search sync).' },
    { s: 'apigateway', dir: 'in', how: 'AWS service integration (PutItem/GetItem/Query)', why: 'Simple CRUD endpoints straight to the table with mapping templates — no Lambda cost or cold start.' },
    { s: 'stepfunctions', dir: 'in', how: 'Optimised SDK integration', why: 'Workflows write order state, conditional updates and idempotency records directly as steps.' },
    { s: 'eventbridge', dir: 'out', how: 'Streams → EventBridge Pipes → bus', why: 'Publish domain events derived from committed writes (outbox pattern without a dual write).' },
    { icon: 'kinesis', name: 'Kinesis Data Streams', dir: 'out', how: 'Kinesis Data Streams for DynamoDB', why: 'Longer retention and many consumers for change data, e.g. analytics pipelines.' },
    { s: 's3', dir: 'both', how: 'Export to S3 (PITR) · Import from S3', why: 'Analytics with Athena on exports without consuming table capacity; bulk-load new tables from files.' },
    { icon: 'opensearch', name: 'OpenSearch', dir: 'out', how: 'Zero-ETL integration / Streams', why: 'Full-text and fuzzy search over items (restaurant/dish search) that DynamoDB queries can\'t do.' },
    { icon: 'elasticache', name: 'DAX', dir: 'in', how: 'Write-through / read-through cache API', why: 'Microsecond reads for hot, read-heavy items with an almost drop-in client.' },
    { s: 'cloudwatch', dir: 'out', how: 'Metrics: ConsumedCapacity, ThrottledRequests, latency', why: 'Alarm on throttles and capacity; Contributor Insights finds hot keys.' },
    { icon: 'backup', name: 'AWS Backup', dir: 'in', how: 'Scheduled backups / PITR', why: 'Compliance-grade backups and restore to any second in the last 35 days.' },
  ],
};
