const _err = (props) => Object.assign(new Error(props.message || 'boom'), props);
const _opts = (delays) => ({ sleep: async (ms) => { delays.push(ms); }, random: () => 0.5 });

test('calls fn at most `attempts` times in total', async () => {
  let calls = 0;
  await assert.rejects(retry(() => { calls++; throw _err({ status: 503 }); }, { attempts: 3, ..._opts([]) }));
  assert.equal(calls, 3, 'attempts is the total number of calls');
});

test('does not retry client errors like 400 or 404', async () => {
  let calls = 0;
  await assert.rejects(retry(() => { calls++; throw _err({ status: 400 }); }, _opts([])), 'boom');
  assert.equal(calls, 1);
});

test('retries 429, 5xx and network errors', async () => {
  for (const e of [{ status: 429 }, { status: 502 }, { code: 'ECONNRESET' }]) {
    let calls = 0;
    const v = await retry(() => { if (++calls < 3) throw _err(e); return 'ok'; }, _opts([]));
    assert.equal(v, 'ok'); assert.equal(calls, 3, `should retry ${JSON.stringify(e)}`);
  }
});

test('waits with exponential backoff and full jitter', async () => {
  const delays = [];
  await assert.rejects(retry(() => { throw _err({ status: 500 }); }, { attempts: 4, baseMs: 100, maxMs: 10000, ..._opts(delays) }));
  assert.deepEqual(delays, [50, 100, 200], 'random()=0.5 × 100·2^n');
});

test('caps each wait at maxMs', async () => {
  const delays = [];
  await assert.rejects(retry(() => { throw _err({ status: 500 }); }, { attempts: 6, baseMs: 100, maxMs: 300, ..._opts(delays) }));
  assert.ok(Math.max(...delays) <= 150, `waits were ${delays}`);
});

test('honours retryAfterMs from a 429 (capped at maxMs)', async () => {
  const delays = [];
  let calls = 0;
  await retry(() => { if (++calls === 1) throw _err({ status: 429, retryAfterMs: 1200 }); if (calls === 2) throw _err({ status: 429, retryAfterMs: 99999 }); return 1; }, { maxMs: 5000, ..._opts(delays) });
  assert.deepEqual(delays, [1200, 5000]);
});

test('throws the last error when it gives up', async () => {
  let n = 0;
  await assert.rejects(retry(() => { throw _err({ status: 500, message: `fail ${++n}` }); }, { attempts: 2, ..._opts([]) }), 'fail 2');
});
