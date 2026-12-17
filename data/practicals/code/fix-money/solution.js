// Money is integer minor units (paise). Never floats: 0.1 + 0.2 !== 0.3.
// Splitting uses the largest-remainder method so the shares always add up to the total.
const assertPaise = (n, what) => { if (!Number.isSafeInteger(n)) throw new Error(`${what} must be an integer number of paise`); };

function splitBill(totalPaise, weights) {
  assertPaise(totalPaise, 'total');
  if (!weights.length || weights.some((w) => !(w > 0))) throw new Error('weights must be positive');
  const sum = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map((w) => (totalPaise * w) / sum);
  const shares = exact.map(Math.floor);
  let left = totalPaise - shares.reduce((a, b) => a + b, 0);
  // hand out the leftover paise to the largest fractional parts (earlier person wins a tie)
  const order = exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k++, left--) shares[order[k][1]]++;
  return shares;
}

function cartTotal(items) { // [{ price: 1999, qty: 3 }] price in paise
  return items.reduce((t, i) => { assertPaise(i.price, 'price'); assertPaise(i.qty, 'qty'); return t + i.price * i.qty; }, 0);
}

const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
function formatINR(paise) {
  assertPaise(paise, 'amount');
  return INR.format(paise / 100); // display only: the division happens at the very edge
}
