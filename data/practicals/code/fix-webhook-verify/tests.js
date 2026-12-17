const _NOW = 1712345678, _SECRET = 'whsec_test_1';
const _body = '{"type": "payment.succeeded",  "id":"evt_1", "amount":49900}'; // note the spacing: as sent by the provider
const _header = async (body, t = _NOW, secrets = [_SECRET]) => `t=${t},` + (await Promise.all(secrets.map((s) => hmacHex(s, `${t}.${body}`)))).map((x) => `v1=${x}`).join(',');

test('accepts a genuine webhook (signature over the raw body)', async () => {
  assert.equal(await verifyWebhook(_body, await _header(_body), _SECRET, _NOW), true);
});

test('rejects a tampered body', async () => {
  const h = await _header(_body);
  assert.equal(await verifyWebhook(_body.replace('49900', '1'), h, _SECRET, _NOW), false);
});

test('rejects a replay older than 5 minutes (and one from the far future)', async () => {
  assert.equal(await verifyWebhook(_body, await _header(_body, _NOW - 301), _SECRET, _NOW), false);
  assert.equal(await verifyWebhook(_body, await _header(_body, _NOW + 3600), _SECRET, _NOW), false);
  assert.equal(await verifyWebhook(_body, await _header(_body, _NOW - 120), _SECRET, _NOW), true, '2 minutes old is fine');
});

test('accepts either signature during a secret rotation', async () => {
  const h = await _header(_body, _NOW, ['whsec_old', _SECRET]);
  assert.equal(await verifyWebhook(_body, h, _SECRET, _NOW), true, 'new secret matches the 2nd v1');
  assert.equal(await verifyWebhook(_body, h, 'whsec_old', _NOW), true, 'old secret matches the 1st v1');
});

test('returns false (never throws) for malformed headers or bodies', async () => {
  for (const h of ['', 'garbage', 't=abc,v1=00', `t=${_NOW}`, undefined]) assert.equal(await verifyWebhook(_body, h, _SECRET, _NOW), false, `header ${h}`);
  assert.equal(await verifyWebhook('not json', await _header('not json'), _SECRET, _NOW), true, 'non-JSON raw bodies are still verifiable');
});

test('timingSafeEqual compares correctly', () => {
  assert.equal(timingSafeEqual('abcd', 'abcd'), true);
  assert.equal(timingSafeEqual('abcd', 'abce'), false);
  assert.equal(timingSafeEqual('abc', 'abcd'), false);
  assert.ok(!/===|!==|==/.test(timingSafeEqual.toString().replace(/\.length\s*!==?\s*\w+\.length/g, '').replace(/diff\s*===\s*0/g, '').replace(/typeof [^&|)]+/g, '')), 'compare every character instead of using === on the strings');
});
