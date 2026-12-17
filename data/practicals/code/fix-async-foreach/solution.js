// forEach ignores the promises its callback returns, so notifyAll returned before anything was sent.
// A small worker pool keeps at most `limit` sends in flight and records results by index,
// so the output order is the input order no matter which send finishes first.
async function notifyAll(users, send, limit = 5) {
  const results = new Array(users.length);
  let next = 0;
  async function worker() {
    while (next < users.length) {
      const i = next++; // claimed synchronously, so two workers never take the same index
      try {
        await send(users[i]);
        results[i] = { ok: true };
      } catch (e) {
        results[i] = { ok: false, error: e.message };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, users.length) }, worker));
  const sent = [], failed = [];
  users.forEach((u, i) => (results[i].ok ? sent.push(u.id) : failed.push({ id: u.id, error: results[i].error })));
  return { sent, failed };
}
