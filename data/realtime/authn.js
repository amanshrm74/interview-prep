export default {
  title: 'Sessions vs JWT',
  brain: `A <b>session</b> is a <b>coat-check ticket</b>: you get a meaningless number, and the cloakroom (server store) looks up what it means every time. Easy to cancel: tear up the record. A <b>JWT</b> is a <b>signed passport</b>: everything (who you are, when it expires) is written on it and stamped, so any border post can check it without calling home. That's fast and stateless, but you can't take a passport back before it expires, so you issue <b>short-lived</b> ones plus a <b>refresh token</b> that can be revoked.`,
  resume: `Your Express auth middleware at Sapient and Cognito/JWT authorizers on API Gateway are the two sides of this. Expect "where do you store tokens in a SPA?", "how do you log someone out with JWTs?" and "how does refresh rotation work?".`,
  limits: [
    ['Access token lifetime', '5–15 minutes is typical'],
    ['Refresh token', 'Hours to days; rotate on every use; revocable server-side'],
    ['Cookie flags', '<code>HttpOnly; Secure; SameSite=Lax|Strict</code>, <code>__Host-</code> prefix'],
    ['JWT signing', 'Asymmetric (RS256/ES256) + JWKS for multi-service; never <code>alg: none</code>'],
  ],
  concepts: [
    { h: 'Server sessions', html: '<p>Random session id in an HttpOnly cookie; data in Redis/DB. Instant revocation and small cookies; needs a shared store and CSRF protection (SameSite, tokens).</p>' },
    { h: 'JWT access tokens', html: '<p>Signed claims (<code>sub</code>, <code>exp</code>, <code>aud</code>, <code>iss</code>, scopes). Verified locally with the public key (JWKS), so no DB lookup. Can\'t be revoked before <code>exp</code>: keep them short.</p>' },
    { h: 'Refresh tokens', html: '<p>Long-lived, stored server-side (hashed), <b>rotated</b> on each use; reuse of an old one signals theft, so revoke the whole family. Logout = revoke the refresh token.</p>' },
    { h: 'Where to store in the browser', html: '<p>Safest: HttpOnly cookie (JS can\'t read it, so XSS can\'t steal it) or a BFF that keeps tokens server-side. <code>localStorage</code> is readable by any injected script.</p>' },
    { h: 'Always validate', html: '<p>Signature with the expected algorithm, <code>exp</code>/<code>nbf</code>, <code>iss</code>, <code>aud</code>. Authorization (what may they do) is still your code\'s job.</p>' },
  ],
  use: ['Sessions: classic web apps on one domain, instant logout, admin consoles', 'JWT: many services/APIs verifying identity without a central lookup', 'Short JWT + rotating refresh token: SPAs and mobile apps'],
  avoid: ['Long-lived JWTs with no revocation story', 'Putting sensitive data in JWT payloads (they\'re only encoded, not encrypted)', 'Tokens in localStorage for high-risk apps'],
  failures: [
    { w: 'Stolen token works for days', why: 'Long-lived JWT, no revocation.', fix: '5–15 min access tokens, rotating refresh tokens with reuse detection.' },
    { w: 'Account takeover via XSS', why: 'Tokens kept in localStorage.', fix: 'HttpOnly cookies or a BFF; CSP; output encoding.' },
    { w: 'Forged tokens accepted', why: '<code>alg: none</code> or HS/RS confusion, or no <code>aud</code> check.', fix: 'Pin algorithms, verify iss/aud/exp, use a vetted library (jose).' },
  ],
  qa: [
    { q: 'Sessions or JWT?', a: '<p>Sessions are simple, revocable instantly, and good for a single web app. JWTs suit distributed services that verify identity locally. In practice I use short-lived JWT access tokens plus revocable, rotating refresh tokens, and for browsers I keep tokens in HttpOnly cookies or behind a BFF.</p>' },
    { q: 'How do you log out a user with JWTs?', a: '<p>Revoke the refresh token server-side so no new access tokens are issued; the current access token expires within minutes. For immediate cut-off (compromised account), keep a small denylist of token ids (<code>jti</code>) checked at the gateway until they expire.</p>' },
    { q: 'What is refresh token rotation?', a: '<p>Every refresh returns a new refresh token and invalidates the old one. If an old token is used again, someone copied it, so revoke the whole token family and force a re-login.</p>' },
  ],
  pitch: `Sessions keep state on the server, so revocation is instant; JWTs carry signed claims that any service verifies locally. I use short-lived JWT access tokens with rotating, revocable refresh tokens, and I validate signature, algorithm, issuer, audience and expiry. In browsers I keep tokens in HttpOnly, Secure, SameSite cookies or behind a BFF rather than localStorage. Authentication tells me who; authorization is still checked per request.`,
  related: ['oauth', 'apisecurity', 'node/express'],
  connects: [{ s: 'aws/apigateway', dir: 'in', how: 'JWT authorizer (Cognito/OIDC)', why: 'Validates tokens before requests reach your code.' }, { icon: 'cognito', name: 'Amazon Cognito', dir: 'out', how: 'User pools issue JWTs', why: 'Managed sign-in, MFA, refresh tokens.' }],
};
