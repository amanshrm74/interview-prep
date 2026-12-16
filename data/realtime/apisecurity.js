export default {
  title: 'API security',
  brain: `An API is a <b>building with many doors</b>. Authentication is the guard checking your badge at the entrance. But the most common break-in is not at the entrance: it's an employee with a valid badge walking into <b>someone else's office</b> because nobody checks which rooms their badge opens (<b>broken object-level authorization</b>). Good security checks the badge at every door, limits how fast anyone can try doors (rate limits), inspects every parcel (input validation), and never shouts secrets in the corridor (errors and logs).`,
  resume: `Healthcare data (Pivot Smartflow) and loan documents (Algoworks) are exactly where interviewers probe security: "how do you stop user A reading user B's order?", "what is CORS really for?", and "how do you handle secrets?".`,
  limits: [
    ['#1 API risk (OWASP API Top 10)', 'Broken Object Level Authorization (BOLA / IDOR)'],
    ['CORS', 'A browser rule that relaxes same-origin reads; not an authorization mechanism'],
    ['Rate limits', 'Per user/key/IP, stricter on login, OTP and password reset'],
    ['Payload limits', 'Body size, array length, string length, nesting depth'],
  ],
  concepts: [
    { h: 'Authorization on every object', html: '<p>Check that the caller may access <b>this</b> order, not just that they\'re logged in: <code>WHERE id = $1 AND customer_id = $user</code> or a policy check. Also check function-level (admin routes) and property-level (mass assignment).</p>' },
    { h: 'Validate input, encode output', html: '<p>Schema validation (zod) with allow-listed fields prevents mass assignment (<code>{ role: "admin" }</code>). Parameterised SQL. Limit sizes. Encode output to prevent XSS in clients.</p>' },
    { h: 'CORS done right', html: '<p>Allow-list exact origins; never reflect any Origin with credentials. CORS protects users\' browsers from other sites reading responses; it doesn\'t stop curl or attackers.</p>' },
    { h: 'Abuse & secrets', html: '<p>Rate limits and bot protection (WAF) on auth endpoints; secrets in Secrets Manager; generic error messages to clients, detailed (redacted) logs internally; TLS everywhere; audit logs for sensitive actions.</p>' },
  ],
  use: ['Every API', 'Extra rigour for PII, health and financial data', 'Public endpoints: WAF, bot control, strict rate limits'],
  avoid: ['Trusting ids, roles or prices sent by the client', 'Security through obscure UUIDs alone', 'Detailed stack traces in responses'],
  failures: [
    { w: 'User reads another user\'s order by changing the id', why: 'BOLA: only authentication was checked.', fix: 'Ownership check on every object access, tested with automated tests per endpoint.' },
    { w: 'User becomes admin via profile update', why: 'Mass assignment: the whole body was saved.', fix: 'Allow-listed schema per endpoint; never bind request bodies straight to models.' },
    { w: 'Credential stuffing on login', why: 'No rate limiting or bot protection.', fix: 'Per-account and per-IP limits, WAF, MFA, breached-password checks.' },
  ],
  qa: [
    { q: 'What is BOLA and how do you prevent it?', a: '<p>Broken Object Level Authorization: an authenticated user accesses objects that aren\'t theirs by changing an id. Prevent it by checking ownership or policy on every object access, ideally in one place (repository scoped by tenant/user, or a policy engine), with tests that try other users\' ids.</p>' },
    { q: 'Does CORS protect my API?', a: '<p>No. CORS is enforced by browsers to stop other websites from reading responses on behalf of your users. Attackers using curl ignore it. Your API still needs authentication, authorization and CSRF defences for cookie auth.</p>' },
    { q: 'How do you secure an API end to end?', a: '<p>TLS; authentication (OIDC/JWT) validated at the gateway; authorization per object and function in code; schema validation with allow-lists; rate limits and WAF; secrets in a vault; least-privilege IAM; safe errors; audit logs; dependency scanning; and security tests in CI.</p>' },
  ],
  pitch: `Most API breaches aren't broken logins but broken authorization: a logged-in user reading someone else's data. So I check ownership on every object, use allow-listed schemas to prevent mass assignment, and put rate limits and WAF on sensitive endpoints. I treat CORS as browser policy, not security, keep secrets in a vault, return safe errors, and test authorization in CI with other users' ids.`,
  related: ['authn', 'oauth', 'reliability/ratelimit', 'devops/security'],
  connects: [{ icon: 'waf', name: 'AWS WAF', dir: 'in', how: 'Managed rules, rate-based rules, bot control', why: 'Blocks common attacks before they reach the API.' }, { s: 'reliability/ratelimit', dir: 'both', how: 'Token bucket per user/IP', why: 'Slows brute force and abuse.' }],
};
