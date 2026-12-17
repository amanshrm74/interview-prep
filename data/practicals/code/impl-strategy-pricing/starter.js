// Checkout pricing. Every new promo means editing this switch, and two promos can't combine.
// Refactor to an open/closed design:
//   const pricing = createPricing()        // comes with PCT10, FLAT200, FREESHIP registered
//   pricing.register('DIWALI25', (ctx) => discountInPaise)    // new promos without editing existing code
//   pricing.price(cart, codes = [])  → { subtotal, shipping, discount, total }
// cart = { items: [{ price, qty }], shipping }   (all paise)
// A rule gets ctx = { subtotal, shipping, remaining, cart }  (remaining = amount still payable before this rule)
// Codes apply in the given order, each on what is still payable; total never goes below 0;
// an unknown code throws Error('Unknown promo code: X'); registering an existing name throws too.
// PCT10: 10% of remaining (floored)   FLAT200: 20000 off if subtotal >= 100000   FREESHIP: shipping waived
function priceCart(cart, code) {
  const subtotal = cart.items.reduce((t, i) => t + i.price * i.qty, 0);
  let discount = 0;
  switch (code) {
    case 'PCT10': discount = Math.floor((subtotal + cart.shipping) * 0.1); break;
    case 'FLAT200': if (subtotal >= 100000) discount = 20000; break;
    case 'FREESHIP': discount = cart.shipping; break;
  }
  return { subtotal, shipping: cart.shipping, discount, total: subtotal + cart.shipping - discount };
}

function createPricing() {
  // TODO
}
