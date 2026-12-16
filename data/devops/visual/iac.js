export default {
  card: {
    emoji: '📐',
    hook: 'Clicking in the console is building a house from memory. IaC is the architect\'s blueprint in Git: reviewed, versioned, rebuildable.',
    facts: [
      'Every resource in code (CDK, CloudFormation, Terraform); changes go through a <b>PR with a plan/diff</b>, deployed by CI.',
      'Protect stateful resources: <b>RemovalPolicy.RETAIN</b>, deletion protection, review any "replace" in the diff.',
      'Detect <b>drift</b> (manual console edits); separate stacks/state per environment; least-privilege deploy roles.',
    ],
    trap: 'Renaming a construct\'s logical id: CloudFormation sees a new resource and replaces (deletes) the old table.',
  },
};
