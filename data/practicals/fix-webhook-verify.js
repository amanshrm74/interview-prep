export default {
  ticket: 'SEC-131 · P1 · Webhooks',
  brief: `Two problems with our payment webhook endpoint: real webhooks sometimes <b>fail verification</b> (the provider's JSON has extra spaces), and a security review showed a captured webhook can be <b>replayed</b> days later. Signatures are also failing during the provider's secret rotation.`,
  requirements: ['Verify the HMAC over the <b>raw body</b>, exactly as received', 'Reject timestamps more than 300 s from now (either direction)', 'Accept if <b>any</b> <code>v1</code> signature matches (rotation sends two)', 'Never throw on a malformed header: return <code>false</code>', 'Implement <code>timingSafeEqual</code> without <code>===</code> on the strings'],
  hints: ['<code>JSON.stringify(JSON.parse(body))</code> changes the bytes, so the HMAC changes. Use rawBody directly. In Express that means <code>express.raw()</code> on this route.', '<code>Object.fromEntries</code> keeps only the last duplicate key. Collect all v1 values into an array.', 'Constant time: if lengths differ return false; otherwise OR together <code>a.charCodeAt(i) ^ b.charCodeAt(i)</code> for every i.'],
  explain: `Signatures are over bytes, so any re-serialisation breaks them. The timestamp is inside the signed payload, so it can't be changed, and a tolerance window blocks replays (also dedupe by event id). Constant-time comparison avoids leaking how many leading characters matched. Supporting several signatures makes secret rotation zero-downtime.`,
  followups: [
    { q: 'Besides the signature, what makes a webhook consumer robust?', a: 'Return 2xx fast and process async (queue), dedupe by event id (idempotent), handle out-of-order events (fetch current state), and alert on a growing backlog.' },
    { q: 'How do you rotate the secret without downtime?', a: 'Provider signs with old and new for a window; you accept either; switch your config; then retire the old one.' },
    { q: 'HMAC vs asymmetric signatures?', a: 'HMAC needs a shared secret per receiver; asymmetric (Ed25519) lets anyone verify with a public key and means no shared secret can leak.' },
  ],
};
