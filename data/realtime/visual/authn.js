export default {
  engine: 'seq',
  cfg: { actors: [{ id: 'b', label: 'Browser', tone: 'grey' }, { id: 'api', label: 'API', tone: 'amber' }, { id: 's', label: 'Session store / auth', tone: 'blue' }] },
  card: {
    emoji: '🎫',
    hook: 'A session is a coat-check ticket (the server looks it up). A JWT is a signed passport (anyone can verify it, nobody can take it back early).',
    facts: [
      'Sessions: instant revocation, need a shared store and CSRF protection.',
      'JWT: local verification, no lookup; keep access tokens <b>short</b> (5–15 min) + <b>rotating refresh tokens</b>.',
      'Browser storage: HttpOnly + Secure + SameSite cookies or a BFF, not localStorage.',
    ],
    trap: 'A 30-day JWT with no revocation: a stolen token works for a month.',
  },
  scenarios: [
    {
      name: 'Session cookie',
      steps: [
        { text: 'Login succeeds; the server stores the session and sets a random id in an <b>HttpOnly</b> cookie.', msgs: [['b', 'api', 'POST /login'], ['api', 's', 'SET sess:9f2c {user: 7}'], ['api', 'b', 'Set-Cookie: sid=9f2c; HttpOnly; Secure; SameSite=Lax', 'res']] },
        { text: 'Every request sends the cookie; the server <b>looks it up</b>.', '+msgs': [['b', 'api', 'GET /orders (cookie sid)'], ['api', 's', 'GET sess:9f2c'], ['api', 'b', '200', 'res']] },
        { text: 'Logout or "kill all sessions" just deletes the record: <b>instant</b>.', '+msgs': [['api', 's', 'DEL sess:9f2c', 'event'], ['b', 'api', 'GET /orders'], ['api', 'b', '401', 'fail']] },
      ],
    },
    {
      name: 'JWT + refresh rotation',
      steps: [
        { text: 'Login returns a <b>15-minute</b> access token and a refresh token (stored hashed server-side).', msgs: [['b', 'api', 'POST /login'], ['api', 'b', 'access JWT (15 min) + refresh R1', 'res']] },
        { text: 'APIs verify the JWT <b>locally</b> with the public key: no store lookup.', '+msgs': [['b', 'api', 'GET /orders (Bearer JWT)'], ['api', 'api', 'verify sig, exp, iss, aud', 'event'], ['api', 'b', '200', 'res']] },
        { text: 'When it expires, refresh with R1: you get a new access token and <b>R2</b>; R1 is now invalid.', '+msgs': [['b', 's', 'POST /refresh (R1)'], ['s', 'b', 'new JWT + R2 (R1 revoked)', 'res']] },
        { text: 'If an attacker later replays stolen R1, <b>reuse is detected</b>: the whole token family is revoked.', '+msgs': [['—', 'attacker replays R1'], ['s', 's', 'R1 reused → revoke family', 'fail']], note: '+Short access tokens + rotating refresh tokens = revocable JWT auth.' },
      ],
    },
  ],
};
