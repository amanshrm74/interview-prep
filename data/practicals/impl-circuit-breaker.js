export default {
  ticket: 'REL-140 · Feature',
  brief: `When the recommendations service is down, every product page waits for its 3 s timeout and our Node pods run out of sockets. Wrap the client in a <b>circuit breaker</b> so we fail fast and show the page without recommendations.`,
  requirements: ['<b>closed</b>: calls pass; N consecutive failures → open', '<b>open</b>: fail fast with <code>err.code = "EOPEN"</code>, without calling the dependency', 'After <code>resetMs</code> → <b>half_open</b>: exactly ONE trial call; others fail fast', 'Trial success → closed; trial failure → open again for another resetMs', 'A success resets the failure count'],
  hints: ['State: <code>state</code>, <code>failures</code>, <code>openedAt</code>, <code>trialInFlight</code>.', 'Compute open → half_open lazily in the <code>state</code> getter from the clock.', 'Use try/catch/finally around the call; clear <code>trialInFlight</code> in finally.'],
  explain: `A breaker turns slow failures into fast ones, protecting your own threads, sockets and latency, and gives the dependency room to recover. Pair it with timeouts (a breaker without timeouts still hangs), a fallback (cached or empty recommendations), and metrics on state changes.`,
  followups: [
    { q: 'Breaker vs retry: which goes outside?', a: 'Retries inside a breaker; the breaker counts the final outcome. Retries shouldn\'t hammer an open circuit.' },
    { q: 'Consecutive failures or error rate?', a: 'Production breakers (resilience4j, opossum) use an error % over a rolling window with a minimum request count, which is more robust at high traffic.' },
    { q: 'What do you return when it is open?', a: 'A degraded fallback: cached data, defaults, or a feature hidden, plus 503 with Retry-After if there is no fallback.' },
  ],
};
