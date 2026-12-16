// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '📞',
    hook: 'The phone book of the internet, with a receptionist who checks whether a number still answers before giving it out.',
    facts: [
      'DNS records (A/AAAA/CNAME, <b>alias</b> to AWS resources at the zone apex), hosted zones public/private.',
      'Routing policies: simple, weighted, latency, geolocation, <b>failover</b> (with health checks), multivalue.',
      'TTL controls how fast changes propagate; health checks drive automatic failover.',
    ],
    trap: 'High TTLs on records you may need to fail over: clients keep the old answer for hours.',
  },
};
