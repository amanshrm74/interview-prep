export default {
  card: {
    emoji: '🎭',
    hook: 'A travelling performer with one act (the same build) and a different venue sheet in each city (config). The venue keys (secrets) are never written on the sheet.',
    facts: [
      '<b>12-factor</b>: config from the environment, validated at boot (fail fast); the same artifact everywhere.',
      '<b>Secrets</b> in Secrets Manager / Parameter Store, fetched via IAM role, cached with refresh; rotate without downtime.',
      '<b>Feature flags</b> (AppConfig, LaunchDarkly) separate deploy from release: percentage rollouts, kill switches.',
    ],
    trap: 'Secrets in env files committed to Git, baked into images, or printed in logs at startup.',
  },
};
