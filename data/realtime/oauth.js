export default {
  title: 'OAuth 2.0 & OpenID Connect',
  brain: `OAuth is a <b>valet key</b>: instead of giving the valet your house keys (your password), the car owner (you) asks the key desk (authorization server) to issue a key that only starts the car and only for tonight (<b>scopes, expiry</b>). The valet (client app) never sees your password. <b>OpenID Connect</b> adds an <b>ID card</b> (the ID token) that says who you are, so the same flow also does "Sign in with Google".`,
  resume: `Cognito and hospital-system integrations (Digit88) both rely on OAuth. Interviewers ask "walk me through the authorization code flow", "why PKCE?", "OAuth vs OIDC?" and "which flow for service-to-service?".`,
  limits: [
    ['Flows to know', 'Authorization Code + PKCE (users), Client Credentials (machines), Device Code (TVs/CLI)'],
    ['Deprecated', 'Implicit and Resource Owner Password flows (OAuth 2.1 drops them)'],
    ['Tokens', 'Access token (API), refresh token, ID token (OIDC, for the client only)'],
    ['Discovery', '<code>/.well-known/openid-configuration</code> + JWKS endpoint'],
  ],
  concepts: [
    { h: 'Roles', html: '<p><b>Resource owner</b> (user), <b>client</b> (your app), <b>authorization server</b> (Cognito, Auth0, Google), <b>resource server</b> (the API that accepts access tokens).</p>' },
    { h: 'Authorization code + PKCE', html: '<p>App redirects to the auth server with a <code>code_challenge</code>; user logs in and consents; app gets a one-time <code>code</code>; it exchanges code + <code>code_verifier</code> for tokens. PKCE stops intercepted codes being usable. Also check <code>state</code> against CSRF.</p>' },
    { h: 'Scopes & audience', html: '<p>Scopes (<code>orders:read</code>) limit what the token allows; <code>aud</code> says which API it\'s for. APIs must check both, and still enforce per-resource authorization.</p>' },
    { h: 'OIDC', html: '<p>Adds the <b>ID token</b> (a JWT about the user: sub, email, auth time) and the userinfo endpoint. ID tokens are for the client to know who logged in, never to call APIs.</p>' },
    { h: 'Machine-to-machine', html: '<p><b>Client credentials</b>: a service authenticates with its own secret/cert or (better) private-key JWT and gets a scoped token. No user involved.</p>' },
  ],
  use: ['"Sign in with Google/Microsoft" (OIDC)', 'Third-party apps accessing user data with consent', 'Service-to-service auth with client credentials', 'Remote MCP servers'],
  avoid: ['Rolling your own auth server', 'Implicit flow or password grant in new apps', 'Using ID tokens as API access tokens'],
  failures: [
    { w: 'Authorization code intercepted', why: 'Public client (SPA/mobile) without PKCE.', fix: 'Always use PKCE (S256).' },
    { w: 'Login CSRF / mix-up', why: 'Missing or unchecked <code>state</code>/<code>nonce</code>.', fix: 'Generate and verify state and nonce; exact redirect URI matching.' },
    { w: 'Token for API A accepted by API B', why: 'API didn\'t check <code>aud</code>.', fix: 'Validate issuer, audience, scopes on every API.' },
  ],
  qa: [
    { q: 'Walk me through the authorization code flow with PKCE.', a: '<p>The client creates a random verifier and its SHA-256 challenge, redirects the user to the authorization endpoint with client_id, scopes, redirect_uri, state and the challenge. The user logs in and consents; the auth server redirects back with a code. The client exchanges code + verifier at the token endpoint and receives access, refresh and (with OIDC) ID tokens. The server checks the verifier matches the challenge, so a stolen code alone is useless.</p>' },
    { q: 'OAuth vs OpenID Connect?', a: '<p>OAuth 2.0 is delegated <b>authorization</b>: an access token to call an API. OIDC is an identity layer on top: it adds the ID token and userinfo so the client knows <b>who</b> logged in. "Sign in with Google" is OIDC.</p>' },
    { q: 'Which flow for a backend job calling another service?', a: '<p>Client credentials: the job authenticates as itself (ideally with a private-key JWT or mTLS rather than a shared secret) and gets a short-lived token with narrow scopes and the right audience.</p>' },
  ],
  pitch: `OAuth 2.0 lets an app act with limited, consented permissions without ever seeing the user's password; OIDC adds an ID token so the app knows who signed in. For users I use the authorization code flow with PKCE, state and exact redirect URIs. For services, client credentials with narrow scopes. APIs validate issuer, audience, expiry and scopes on every call, and still check per-resource permissions.`,
  related: ['authn', 'apisecurity', 'ai/mcp'],
  connects: [{ icon: 'cognito', name: 'Amazon Cognito', dir: 'out', how: 'Hosted OAuth/OIDC authorization server', why: 'User pools, social login, app clients with scopes.' }, { s: 'ai/mcp', dir: 'both', how: 'OAuth for remote MCP servers', why: 'Scoped tokens per user and tool.' }],
};
