// Split a restaurant bill by weights (e.g. [1,1,1] = equal shares) and total a cart.
// Amounts are rupees as floats.
function splitBill(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => Math.round((total * w / sum) * 100) / 100);
}

function cartTotal(items) { // [{ price: 19.99, qty: 3 }]
  return items.reduce((t, i) => t + i.price * i.qty, 0);
}

function formatINR(amount) {
  return '₹' + amount.toFixed(2);
}
