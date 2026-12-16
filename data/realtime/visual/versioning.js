export default {
  engine: 'lanes',
  cfg: { max: 12, unit: ' mo', tick: 2, lanes: [{ id: 'v1', label: '/v1 (amount: number)', tone: 'blue' }, { id: 'v2', label: '/v2 (amount: {value, currency})', tone: 'green' }, { id: 'tr', label: 'v1 traffic', tone: 'amber' }] },
  card: {
    emoji: '🔌',
    hook: 'An API is a wall socket thousands of appliances already use. Add new sockets freely; change the old shape and everything breaks.',
    facts: [
      '<b>Additive</b> changes (new optional fields, endpoints) need no new version. Clients must ignore unknown fields.',
      'Breaking change → new major version as a <b>thin adapter</b> over one core, never a fork.',
      'Retire with <code>Deprecation</code> + <code>Sunset</code> headers, per-client usage metrics, outreach, brownouts.',
    ],
    trap: '"Just renaming a field" in place: every old mobile app in the wild breaks on the next deploy.',
  },
  scenarios: [
    {
      name: 'Breaking change, done safely',
      steps: [
        { text: 'Money must change from a number to <code>{value, currency}</code>: a breaking change. v1 keeps running.', bars: [{ lane: 'v1', from: 0, to: 12, t: 'still served', tone: 'blue' }, { lane: 'tr', from: 0, to: 3, t: '100%', tone: 'amber' }] },
        { text: '<b>v2</b> launches as an adapter over the same core; new app versions use it.', '+bars': [{ lane: 'v2', from: 2, to: 12, t: 'new clients', tone: 'green' }, { lane: 'tr', from: 3, to: 6, t: '60%', tone: 'amber' }], marks: [{ at: 2, t: '+v2 launch' }] },
        { text: 'v1 responses carry <code>Deprecation</code> and <code>Sunset</code> headers. Per-client metrics show who\'s left; you contact them.', '+bars': [{ lane: 'tr', from: 6, to: 9, t: '15%', tone: 'amber' }], marks: [{ at: 2, t: '+v2 launch' }, { at: 6, t: '~Sunset announced' }] },
        { text: 'Short <b>brownouts</b> flush out forgotten integrations. At ~0% traffic, v1 is removed.', '+bars': [{ lane: 'tr', from: 9, to: 11, t: '1%', tone: 'amber' }], marks: [{ at: 2, t: '+v2 launch' }, { at: 6, t: '~Sunset announced' }, { at: 11, t: '!v1 removed' }], total: '+no client broke' },
      ],
    },
  ],
};
