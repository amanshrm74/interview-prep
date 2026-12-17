// Circuit breaker around a flaky dependency (payment provider, recommendations service…).
//   createBreaker(fn, { failureThreshold, resetMs, now })
//   breaker.call(...args)  → calls fn when allowed
//   breaker.state          'closed' | 'open' | 'half_open'
// closed:    calls go through; `failureThreshold` CONSECUTIVE failures → open
// open:      calls fail fast with an Error whose code is 'EOPEN' (fn is not called); after resetMs → half_open
// half_open: ONE trial call goes through (others fail fast); success → closed, failure → open again
function createBreaker(fn, { failureThreshold = 5, resetMs = 10000, now = () => Date.now() } = {}) {
  // TODO
  return {
    get state() { return 'closed'; },
    async call(...args) { throw new Error('Not implemented'); },
  };
}
