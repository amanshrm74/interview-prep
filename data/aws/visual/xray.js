// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🔦',
    hook: 'A parcel tracker for requests: one id follows the request through every service, showing where it waited.',
    facts: [
      'Traces made of segments/subsegments; service map; latency histograms; annotations for searchable fields.',
      'Integrates with Lambda, API Gateway, SDK calls; OpenTelemetry (ADOT) is the recommended instrumentation path.',
      'Sampling rules control cost; context propagates via the trace header.',
    ],
    trap: 'Context lost at async hops (SQS/EventBridge) without propagation: disconnected traces.',
  },
};
