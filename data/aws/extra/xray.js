export default {
  connects: [
    { s: 'apigateway', dir: 'in', how: 'Stage tracing creates the root segment', why: 'Starts the trace and passes the trace header downstream.' },
    { s: 'lambda', dir: 'in', how: 'Active tracing / ADOT layer', why: 'Segments for each invocation plus subsegments for SDK/HTTP calls.' },
    { s: 'sqs', dir: 'both', how: 'AWSTraceHeader message attribute', why: 'Keeps one trace across async hops (API → queue → worker).' },
    { s: 'sns', dir: 'in', how: 'Active tracing on topics', why: 'Follow fan-out deliveries in the trace.' },
    { s: 'stepfunctions', dir: 'in', how: 'Tracing on state machines', why: 'See every step\'s latency and failures in one trace.' },
    { s: 'eventbridge', dir: 'in', how: 'Trace context propagated on events', why: 'Connect producers and consumers of events.' },
    { icon: 'ecs', name: 'ECS / EC2 apps', dir: 'in', how: 'OpenTelemetry SDK + ADOT collector', why: 'Trace container services the same way as Lambda.' },
    { s: 'cloudwatch', dir: 'both', how: 'Application Signals · ServiceLens · Transaction Search', why: 'Traces linked with metrics/logs; spans searchable in CloudWatch.' },
  ],
};
