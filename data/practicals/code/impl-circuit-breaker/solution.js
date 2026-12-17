function createBreaker(fn, { failureThreshold = 5, resetMs = 10000, now = () => Date.now() } = {}) {
  let state = 'closed', failures = 0, openedAt = 0, trialInFlight = false;
  const open = () => { state = 'open'; openedAt = now(); failures = 0; };
  const fastFail = () => Object.assign(new Error('Circuit open'), { code: 'EOPEN' });

  return {
    get state() {
      if (state === 'open' && now() - openedAt >= resetMs) state = 'half_open';
      return state;
    },
    async call(...args) {
      const s = this.state;
      if (s === 'open' || (s === 'half_open' && trialInFlight)) throw fastFail();
      const trial = s === 'half_open';
      if (trial) trialInFlight = true;
      try {
        const v = await fn(...args);
        state = 'closed'; failures = 0;
        return v;
      } catch (e) {
        if (trial || ++failures >= failureThreshold) open();
        throw e;
      } finally {
        if (trial) trialInFlight = false;
      }
    },
  };
}
