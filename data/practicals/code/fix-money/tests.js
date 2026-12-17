test('splits ₹10.00 three ways into whole paise that add up', () => {
  assert.deepEqual(splitBill(1000, [1, 1, 1]), [334, 333, 333]);
});

test('shares always sum to the total', () => {
  let seed = 7;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
  for (let k = 0; k < 300; k++) {
    const total = rnd(1000000), weights = Array.from({ length: 1 + rnd(7) }, () => 1 + rnd(5));
    const s = splitBill(total, weights);
    assert.equal(s.reduce((a, b) => a + b, 0), total, `split of ${total} by ${weights} → ${s}`);
    assert.ok(s.every(Number.isInteger), 'shares must be integer paise');
  }
});

test('weighted split gives the leftover paise to the largest remainders', () => {
  assert.deepEqual(splitBill(100, [1, 2]), [33, 67]);
  assert.deepEqual(splitBill(1001, [1, 1, 2]), [250, 250, 501]);
});

test('rejects rupee floats and bad weights', () => {
  assert.throws(() => splitBill(10.5, [1, 1]));
  assert.throws(() => splitBill(100, [1, 0]));
});

test('cart total is exact in paise', () => {
  assert.equal(cartTotal([{ price: 1999, qty: 3 }, { price: 10, qty: 7 }, { price: 20, qty: 1 }]), 6087);
  assert.equal(cartTotal([{ price: 10, qty: 1 }, { price: 20, qty: 1 }]), 30, '0.10 + 0.20 must be exactly 0.30');
});

test('formats paise as Indian rupees with lakh grouping', () => {
  assert.equal(formatINR(123456789), '₹12,34,567.89');
  assert.equal(formatINR(5), '₹0.05');
});
