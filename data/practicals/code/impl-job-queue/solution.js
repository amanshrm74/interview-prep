class Queue {
  constructor({ visibilityMs = 30000, maxReceives = 3, now = () => Date.now() } = {}) {
    Object.assign(this, { visibilityMs, maxReceives, now });
    this.msgs = new Map();   // id → { id, body, receiveCount, visibleAt, receipt }  (Map keeps send order)
    this.dlq = [];
    this.seq = 0;
  }
  send(body) {
    const id = `m${++this.seq}`;
    this.msgs.set(id, { id, body, receiveCount: 0, visibleAt: 0, receipt: null });
    return id;
  }
  receive(max = 1) {
    const t = this.now(), out = [];
    for (const m of [...this.msgs.values()]) {
      if (out.length >= max) break;
      if (m.visibleAt > t) continue;                 // in flight with another consumer
      if (m.receiveCount >= this.maxReceives) {      // poison message → dead-letter queue
        this.msgs.delete(m.id);
        this.dlq.push({ id: m.id, body: m.body, receiveCount: m.receiveCount });
        continue;
      }
      m.receiveCount++;
      m.visibleAt = t + this.visibilityMs;
      m.receipt = `${m.id}:${m.receiveCount}`;       // a new receipt every receive
      out.push({ id: m.id, body: m.body, receipt: m.receipt, receiveCount: m.receiveCount });
    }
    return out;
  }
  #byReceipt(receipt) {
    const m = this.msgs.get(String(receipt).split(':')[0]);
    return m && m.receipt === receipt ? m : null;
  }
  delete(receipt) {
    const m = this.#byReceipt(receipt);
    return m ? this.msgs.delete(m.id) : false;
  }
  changeVisibility(receipt, ms) {
    const m = this.#byReceipt(receipt);
    if (!m) return false;
    m.visibleAt = this.now() + ms;
    return true;
  }
  get size() { return this.msgs.size; }
}
