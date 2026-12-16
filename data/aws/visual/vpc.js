// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🏘️',
    hook: 'Your own gated neighbourhood inside AWS: public streets (public subnets) facing the internet, private lanes behind the gate, and guards at every door.',
    facts: [
      'Subnets per AZ; <b>public</b> (route to Internet Gateway) vs <b>private</b> (outbound via NAT Gateway, or none).',
      '<b>Security groups</b> (stateful, per resource, allow rules) vs <b>NACLs</b> (stateless, per subnet).',
      '<b>VPC endpoints</b> (gateway for S3/DynamoDB, interface/PrivateLink for others) keep traffic private and cut NAT cost.',
    ],
    trap: 'Huge NAT Gateway bills from Lambdas/containers pulling from S3/ECR through NAT: add VPC endpoints.',
  },
};
