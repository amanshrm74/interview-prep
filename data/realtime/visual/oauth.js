export default {
  engine: 'seq',
  cfg: { actors: [{ id: 'u', label: 'User', tone: 'grey' }, { id: 'app', label: 'Client app', tone: 'blue' }, { id: 'as', label: 'Auth server', tone: 'purple' }, { id: 'api', label: 'Orders API', tone: 'amber' }] },
  card: {
    emoji: '🔑',
    hook: 'A valet key: the app gets a key that only does certain things, for a limited time, and never sees your password. OIDC adds an ID card saying who you are.',
    facts: [
      'Users: <b>authorization code + PKCE</b> (+ state). Machines: <b>client credentials</b>. Implicit and password grants are dead.',
      'Access token → APIs (check iss, aud, exp, scopes). ID token → the client only.',
      'Discovery + JWKS let APIs verify tokens locally.',
    ],
    trap: 'Sending the ID token to your API as if it were an access token.',
  },
  scenarios: [
    {
      name: 'Authorization code + PKCE',
      steps: [
        { text: 'The app creates a random <code>code_verifier</code> and redirects the user with its hash (<code>code_challenge</code>), scopes and <code>state</code>.', msgs: [['u', 'app', 'Sign in'], ['app', 'as', '/authorize?scope=orders:read&code_challenge=…&state=…']] },
        { text: 'The user logs in and consents <b>at the auth server</b>. The app never sees the password.', '+msgs': [['u', 'as', 'login + consent'], ['as', 'app', 'redirect ?code=abc&state=…', 'res']] },
        { text: 'The app exchanges the code + <b>verifier</b> for tokens. A stolen code alone is useless without the verifier.', '+msgs': [['app', 'as', 'POST /token (code + code_verifier)'], ['as', 'app', 'access + refresh + ID token', 'res']] },
        { text: 'The API validates the access token\'s issuer, <b>audience</b>, expiry and <b>scopes</b>, then still checks the user owns the order.', '+msgs': [['app', 'api', 'GET /orders/42 (Bearer access)'], ['api', 'api', 'verify iss, aud, exp, scope + owner', 'event'], ['api', 'app', '200', 'res']] },
      ],
    },
    {
      name: 'Client credentials',
      cfg: { actors: [{ id: 'job', label: 'Billing job', tone: 'blue' }, { id: 'as', label: 'Auth server', tone: 'purple' }, { id: 'api', label: 'Orders API', tone: 'amber' }] },
      steps: [
        { text: 'No user involved: the job authenticates <b>as itself</b> (private-key JWT or secret).', msgs: [['job', 'as', 'POST /token grant_type=client_credentials scope=orders:read'], ['as', 'job', 'access token (10 min)', 'res']] },
        { text: 'It calls the API with a short-lived, narrowly scoped token; the API checks audience and scope.', '+msgs': [['job', 'api', 'GET /orders?status=PAID'], ['api', 'job', '200', 'res']] },
      ],
    },
  ],
};
