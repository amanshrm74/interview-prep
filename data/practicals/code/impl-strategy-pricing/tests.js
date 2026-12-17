const _cart = (sub = 120000, shipping = 4900) => ({ items: [{ price: sub / 2, qty: 2 }], shipping });

test('no codes: total = subtotal + shipping', () => {
  assert.deepEqual(createPricing().price(_cart()), { subtotal: 120000, shipping: 4900, discount: 0, total: 124900 });
});

test('built-in promos', () => {
  const p = createPricing();
  assert.equal(p.price(_cart(), ['FREESHIP']).total, 120000);
  assert.equal(p.price(_cart(), ['FLAT200']).total, 104900);
  assert.equal(p.price(_cart(50000), ['FLAT200']).discount, 0, 'FLAT200 needs a ₹1,000 subtotal');
  assert.equal(p.price(_cart(), ['PCT10']).total, 124900 - 12490);
});

test('codes combine in order, each on what is still payable', () => {
  const r = createPricing().price(_cart(), ['FREESHIP', 'FLAT200', 'PCT10']);
  assert.equal(r.total, 90000, '120000 → −20000 = 100000 → −10% = 90000');
  assert.equal(r.discount, 34900);
});

test('new promos plug in without touching existing code', () => {
  const p = createPricing();
  p.register('DIWALI25', ({ remaining }) => Math.floor(remaining / 4));
  p.register('FIRSTORDER', ({ cart }) => (cart.firstOrder ? 5000 : 0));
  assert.equal(p.price(_cart(100000, 0), ['DIWALI25']).total, 75000);
  assert.equal(p.price({ ..._cart(100000, 0), firstOrder: true }, ['FIRSTORDER', 'DIWALI25']).total, 71250);
});

test('total never goes below zero', () => {
  const p = createPricing();
  p.register('HUGE', () => 99999999);
  const r = p.price(_cart(), ['HUGE', 'PCT10']);
  assert.equal(r.total, 0); assert.equal(r.discount, 124900);
});

test('unknown codes and duplicate registrations throw', () => {
  const p = createPricing();
  assert.throws(() => p.price(_cart(), ['NOPE']), 'Unknown promo code: NOPE');
  assert.throws(() => p.register('PCT10', () => 1));
});

test('registries are independent', () => {
  const a = createPricing(), b = createPricing();
  a.register('X', () => 1);
  assert.throws(() => b.price(_cart(), ['X']));
});
