// High availability & DR: uses the lesson's architecture flow (AZ failure, region failure).
export default {
  card: {
    emoji: '🏢',
    hook: 'HA is spare generators on every floor (the lights stay on, automatically). DR is a second building in another city, for when the whole building is lost.',
    facts: [
      '<b>Multi-AZ</b> (HA): redundant tasks behind a load balancer + a synchronous standby DB; automatic failover in seconds to a couple of minutes.',
      '<b>Multi-region</b> (DR): backup/restore → pilot light → warm standby → active-active, trading cost for faster recovery.',
      '<b>RTO</b> = how long until we\'re back. <b>RPO</b> = how much data we can lose. Pick per system, then <b>test</b> failover.',
    ],
    trap: 'An untested DR plan. If you haven\'t failed over in a game day, assume it doesn\'t work.',
  },
};
