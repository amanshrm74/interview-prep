const TOLERANCE_SEC = 300;

async function verifyWebhook(rawBody, header, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (typeof header !== 'string' || typeof rawBody !== 'string') return false;
  let t = null; const sigs = [];
  for (const part of header.split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (k === 't') t = Number(v);
    else if (k === 'v1') sigs.push(v);   // keep ALL v1 values (secret rotation)
  }
  if (!Number.isInteger(t) || !sigs.length) return false;
  if (Math.abs(nowSec - t) > TOLERANCE_SEC) return false;            // stops replays of old captured requests
  const expected = await hmacHex(secret, `${t}.${rawBody}`);          // sign the RAW bytes, never re-serialised JSON
  return sigs.some((s) => timingSafeEqual(s, expected));
}

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Compares every character, so the time taken does not reveal how much of a guess was right.
function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
