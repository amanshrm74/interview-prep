export default {
  engine: 'lanes',
  cfg: { max: 90, unit: 's', tick: 15, lanes: [{ id: 'p', label: 'present', tone: 'blue' }, { id: 'h', label: 'past highlights', tone: 'purple' }, { id: 'f', label: 'future: why you', tone: 'green' }] },
  card: {
    emoji: '🎞️',
    hook: 'The trailer, not the film: present → two or three past highlights → why this role, in 90 seconds.',
    facts: [
      'Present (~15 s): role, stack, the problems you solve.',
      'Past (~45 s): 2–3 achievements <b>with numbers</b> that invite follow-up questions.',
      'Future (~20 s): connect your direction to <b>their</b> product and problems.',
    ],
    trap: 'Walking through your CV job by job: five minutes, and nothing memorable.',
  },
  scenarios: [
    {
      name: '90 seconds',
      steps: [
        { text: '"I\'m a senior backend engineer: Node.js and TypeScript on AWS, React on the front end, building event-driven services and recently AI document pipelines."', bars: [{ lane: 'p', from: 0, to: 15, t: 'who I am now' }] },
        { text: '"At [company] I moved a critical polling workflow to Lambda + SQS with a phased cutover: <b>[N] messages a day</b>. I also built an AI pipeline that cut manual review by <b>[X%]</b>."', '+bars': [{ lane: 'h', from: 15, to: 45, t: 'Current: migration + AI pipeline' }] },
        { text: '"Before that, at [previous company], I built DynamoDB APIs for <b>[N] users</b> and an idempotent GDPR deletion pipeline for <b>[N] requests</b>."', '+bars': [{ lane: 'h', from: 45, to: 68, t: 'Previous: scale + reliability', tone: 'purple' }] },
        { text: '"I want to keep building reliable event-driven systems and AI in production, which is exactly what [company] is doing with [product]."', '+bars': [{ lane: 'f', from: 68, to: 90, t: 'why this role' }], total: '+each highlight is a hook for a follow-up', note: '^Replace [company] and [product] for each interview.' },
      ],
    },
  ],
};
