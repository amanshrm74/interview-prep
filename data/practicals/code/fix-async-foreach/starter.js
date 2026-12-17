// Sends a notification to every user and reports what happened.
// Callers expect: resolves only after every send has finished, with
//   { sent: [ids, in input order], failed: [{ id, error }, in input order] }
// The email provider allows at most 5 requests in flight at once.
async function notifyAll(users, send) {
  const sent = [];
  const failed = [];
  users.forEach(async (u) => {
    try {
      await send(u);
      sent.push(u.id);
    } catch (e) {
      failed.push({ id: u.id, error: e.message });
    }
  });
  return { sent, failed };
}
