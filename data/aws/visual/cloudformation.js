// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '📐',
    hook: 'The architect\'s blueprint that AWS builds from: declare what should exist, and CloudFormation creates, updates or rolls back the whole stack.',
    facts: [
      'Templates (YAML/JSON) or <b>CDK</b> (TypeScript → CloudFormation); stacks, change sets, outputs/exports, nested stacks.',
      'Updates are transactional: failure → <b>automatic rollback</b>. Some property changes cause <b>replacement</b>.',
      'Protect data: <b>DeletionPolicy/UpdateReplacePolicy: Retain</b>, termination protection, drift detection.',
    ],
    trap: 'A logical-id rename or immutable property change that replaces (deletes) a production table. Always read the change set.',
  },
};
