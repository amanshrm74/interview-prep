// Verifies an incoming payment webhook.
// Header: "t=1712345678,v1=<hex>"  (during a secret rotation there are TWO v1 entries)
// Signature: hex(HMAC-SHA256(secret, `${t}.${rawBody}`))
async function verifyWebhook(rawBody, header, secret, nowSec = Math.floor(Date.now() / 1000)) {
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=')));
  const payload = JSON.stringify(JSON.parse(rawBody));
  const expected = await hmacHex(secret, `${parts.t}.${payload}`);
  return expected === parts.v1;
}

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  return a === b;
}
