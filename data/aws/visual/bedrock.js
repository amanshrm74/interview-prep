// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🤖',
    hook: 'A managed AI kitchen: many chefs (foundation models) behind one counter, plus the pantry (knowledge bases), guards (guardrails) and helpers (agents).',
    facts: [
      'One API (<b>Converse</b>) for many models (Claude, Llama, Nova, Mistral…); streaming and tool use; data stays in your account/region.',
      '<b>Knowledge Bases</b> = managed RAG (S3 → chunk → embed → vector store); <b>Guardrails</b> for content/PII filters; <b>Agents</b> for tool-using flows.',
      'Cost/latency: on-demand vs provisioned throughput, batch inference, prompt caching, cross-region inference profiles.',
    ],
    trap: 'Sending sensitive data without guardrails or IAM scoping, or ignoring model access approval and regional availability.',
  },
};
