export default {
  ticket: 'Lab · local, ~2–3 h',
  brief: `Implement <b>login with short-lived access tokens and rotating refresh tokens</b> for an SPA + Node API, with logout, logout-everywhere, and detection of a <b>stolen refresh token</b> being reused.`,
  choices: [{ h: 'Framework', options: ['Express', 'Fastify', 'NestJS'] }, { h: 'Token store', options: ['Postgres', 'Redis'] }],
  milestones: [
    { h: 'Passwords', goal: 'Sign-up and login with argon2id (or bcrypt cost ≥ 12); generic error messages; login rate limited.', hints: ['Constant work even if the user does not exist (avoid user enumeration by timing).'], check: 'Wrong email and wrong password return the same 401 message.' },
    { h: 'Access token', goal: 'JWT, 10–15 min, with sub, a scope/roles claim and a kid; verify alg, iss, aud and exp on every request.', hints: ['Pin the algorithm in verify(); never accept "none".'], check: 'A token with alg none or a wrong aud is rejected.' },
    { h: 'Refresh token rotation', goal: 'Opaque random refresh token (stored hashed) in an HttpOnly, Secure, SameSite cookie scoped to /auth; each refresh issues a new one and invalidates the old.', hints: ['Store token families: family_id, token_hash, used_at, revoked.'], check: 'Using a refresh token twice fails the second time.' },
    { h: 'Reuse detection', goal: 'If an already-used refresh token is presented, revoke the whole family (the user must log in again).', hints: ['That is the signal that a token was stolen and both parties are using it.'], check: 'Simulate the attacker: replay an old token → both sessions logged out.' },
    { h: 'Logout & logout everywhere', goal: 'Logout revokes the family; "logout everywhere" revokes all families for the user, and access tokens die within 15 min.', hints: ['For instant revocation: a token version per user checked against a cache.'], check: 'After logout-everywhere, no refresh succeeds on any device.' },
    { h: 'CSRF & XSS posture', goal: 'Access token in memory only; the refresh cookie SameSite=Strict/Lax plus a CSRF check on /auth/refresh; strict CSP.', hints: [], check: 'You can explain why localStorage is avoided.' },
  ],
  files: [],
  pitfalls: ['Long-lived JWTs that can\'t be revoked.', 'Refresh tokens in localStorage (readable by any XSS).', 'Storing refresh tokens in plain text.', 'Not validating aud/iss: tokens from another app are accepted.'],
  followups: [
    { q: 'Sessions vs JWT?', a: 'Server sessions are revocable and simple for first-party web apps. JWTs are stateless and good across services, but need short TTLs plus refresh tokens for revocation.' },
    { q: 'Where does OAuth2/OIDC fit?', a: 'Delegate login to an identity provider (Cognito, Auth0, Google): Authorization Code + PKCE for SPAs and mobile; your API validates the provider\'s tokens.' },
    { q: 'How do services verify tokens without calling auth?', a: 'Asymmetric signing (RS256/EdDSA) with a JWKS endpoint and a kid for key rotation; services cache the public keys.' },
  ],
};
