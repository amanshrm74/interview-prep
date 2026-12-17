export default {
  ticket: 'CART-140 · Refactor',
  brief: `Every festival promo means editing <code>priceCart</code>'s switch and redeploying checkout, and customers can't combine codes. Refactor to a pricing engine where promos are <b>pluggable strategies</b>.`,
  requirements: ['<code>createPricing()</code> with PCT10, FLAT200, FREESHIP built in', '<code>register(name, rule)</code> adds promos without editing existing code; duplicates throw', '<code>price(cart, codes)</code> applies codes in order, each on what is still payable', 'Total never below 0; unknown code → <code>Unknown promo code: X</code>', 'Each <code>createPricing()</code> has its own registry'],
  hints: ['A promo is just a function <code>ctx → discount</code>.', 'Keep a <code>Map</code> of name → rule, created inside <code>createPricing</code>.', 'Clamp each discount between 0 and <code>remaining</code>.'],
  explain: `This is the Strategy pattern used as a registry. It satisfies the open/closed principle: adding a promo adds code, it does not change <code>price()</code>. The same shape works for payment providers, notification channels and tax rules. Rules could later come from a DB or config.`,
  followups: [
    { q: 'When is a switch statement fine?', a: 'When the set is small and stable. Refactor when it keeps growing, or the same switch is duplicated in several places.' },
    { q: 'How would you let marketing create promos without deploys?', a: 'Data-driven rules (type + params in a DB) interpreted by a few generic strategies, with validation, limits and an audit log.' },
    { q: 'How do you test this?', a: 'Each strategy alone (pure functions), plus the composition order and the clamping in price().' },
  ],
};
