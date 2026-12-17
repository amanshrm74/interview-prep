const _words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

test('chunks by words with overlap', () => {
  const c = chunkText(_words(10), { size: 4, overlap: 1 });
  assert.deepEqual(c, ['w0 w1 w2 w3', 'w3 w4 w5 w6', 'w6 w7 w8 w9']);
});

test('no redundant tail chunk, short text is one chunk', () => {
  assert.deepEqual(chunkText(_words(5), { size: 4, overlap: 2 }), ['w0 w1 w2 w3', 'w2 w3 w4']);
  assert.deepEqual(chunkText('  hello   world \n', { size: 10, overlap: 2 }), ['hello world']);
  assert.deepEqual(chunkText('', { size: 10, overlap: 2 }), []);
});

test('rejects overlap >= size', () => {
  assert.throws(() => chunkText('a b c', { size: 3, overlap: 3 }));
});

test('cosine similarity', () => {
  assert.approx(cosine([1, 0], [1, 0]), 1);
  assert.approx(cosine([1, 0], [0, 1]), 0);
  assert.approx(cosine([1, 2, 3], [-1, -2, -3]), -1);
  assert.approx(cosine([3, 4], [6, 8]), 1, 1e-12, 'scale does not matter');
  assert.equal(cosine([0, 0], [1, 1]), 0);
});

test('search returns the top k by similarity', () => {
  const index = [{ id: 'refunds', vec: [1, 0, 0], text: 'Refunds take 5 days' }, { id: 'shipping', vec: [0, 1, 0], text: 'We ship in 2 days' }, { id: 'returns', vec: [0.9, 0.1, 0], text: 'Returns within 30 days' }, { id: 'jobs', vec: [0, 0, 1], text: 'We are hiring' }];
  const hits = search([1, 0.05, 0], index, { k: 2 });
  assert.deepEqual(hits.map((h) => h.id), ['refunds', 'returns']);
  assert.ok(hits[0].score > hits[1].score); assert.equal(hits[0].text, 'Refunds take 5 days');
  assert.deepEqual(search([0, 0, 1], index, { k: 5, minScore: 0.5 }).map((h) => h.id), ['jobs']);
});

test('search breaks ties by id', () => {
  const idx = [{ id: 'b', vec: [1, 0], text: '' }, { id: 'a', vec: [2, 0], text: '' }];
  assert.deepEqual(search([1, 0], idx).map((h) => h.id), ['a', 'b']);
});

test('prompt has numbered sources, the question and grounding rules', () => {
  const p = buildPrompt('How long do refunds take?', [{ id: 'r', score: 0.9, text: 'Refunds take 5 days' }, { id: 's', score: 0.5, text: 'We ship in 2 days' }]);
  assert.ok(p.includes('[1] Refunds take 5 days') && p.includes('[2] We ship in 2 days'));
  assert.ok(p.includes('How long do refunds take?'));
  assert.ok(/don.?t know/i.test(p), 'tell the model what to do when the answer is missing');
  assert.ok(/cite/i.test(p));
});

test('prompt respects the context budget', () => {
  const hits = [{ text: 'a'.repeat(60) }, { text: 'b'.repeat(30) }, { text: 'c'.repeat(30) }];
  const p = buildPrompt('q', hits, { maxChars: 100 });
  assert.ok(p.includes('[2] ' + 'b'.repeat(30))); assert.ok(!p.includes('c'.repeat(30)), 'third source exceeds 100 chars');
});
