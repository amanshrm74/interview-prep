// An in-memory queue with SQS semantics (at-least-once delivery).
//   const q = new Queue({ visibilityMs, maxReceives, now })
//   q.send(body)            → message id; messages are received oldest first
//   q.receive(max = 1)      → up to `max` VISIBLE messages: [{ id, body, receipt, receiveCount }]
//                             each one becomes invisible for visibilityMs; receiveCount goes up by 1;
//                             a message that would be received more than maxReceives times goes to q.dlq instead
//   q.delete(receipt)       → true if deleted; a receipt from an OLDER receive of that message is stale → false
//   q.changeVisibility(receipt, ms)   extend (or end, with 0) the invisibility of an in-flight message
//   q.dlq                   array of dead-lettered messages { id, body, receiveCount }
//   q.size                  messages still in the queue (visible + in flight)
class Queue {
  constructor({ visibilityMs = 30000, maxReceives = 3, now = () => Date.now() } = {}) {
    // TODO
    this.dlq = [];
  }
  send(body) { throw new Error('Not implemented'); }
  receive(max = 1) { throw new Error('Not implemented'); }
  delete(receipt) { throw new Error('Not implemented'); }
  changeVisibility(receipt, ms) { throw new Error('Not implemented'); }
  get size() { return 0; }
}
