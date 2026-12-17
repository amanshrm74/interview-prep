// Each promo is a small strategy function; the registry is the extension point.
// price() never changes when a new promo is added (open for extension, closed for modification).
const BUILT_INS = {
  PCT10: ({ remaining }) => Math.floor(remaining * 0.1),
  FLAT200: ({ subtotal }) => (subtotal >= 100000 ? 20000 : 0),
  FREESHIP: ({ shipping }) => shipping,
};

function createPricing() {
  const rules = new Map(Object.entries(BUILT_INS));
  return {
    register(name, rule) {
      if (rules.has(name)) throw new Error(`Promo already registered: ${name}`);
      if (typeof rule !== 'function') throw new Error('A rule must be a function');
      rules.set(name, rule);
      return this;
    },
    price(cart, codes = []) {
      const subtotal = cart.items.reduce((t, i) => t + i.price * i.qty, 0);
      const shipping = cart.shipping ?? 0;
      let remaining = subtotal + shipping;
      for (const code of codes) {
        const rule = rules.get(code);
        if (!rule) throw new Error(`Unknown promo code: ${code}`);
        const off = Math.max(0, Math.min(remaining, Math.floor(rule({ subtotal, shipping, remaining, cart }) || 0)));
        remaining -= off;
      }
      return { subtotal, shipping, discount: subtotal + shipping - remaining, total: remaining };
    },
  };
}
