// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '📈',
    hook: 'The building\'s control room: gauges (metrics), the logbook (logs), alarms that ring, and dashboards on the wall.',
    facts: [
      'Metrics (namespaces, dimensions; EMF for custom metrics from logs), Logs + Logs Insights queries, metric filters.',
      '<b>Alarms</b> on thresholds or anomaly detection → SNS/PagerDuty/auto-scaling; composite alarms reduce noise.',
      'Retention and ingestion drive cost; high-cardinality dimensions get expensive.',
    ],
    trap: 'Never-expiring log groups and debug logging in prod: the CloudWatch bill quietly overtakes compute.',
  },
};
