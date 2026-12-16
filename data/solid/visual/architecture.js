// Clean architecture: rules in the middle, adapters at the edge, dependencies pointing inwards.
export default {
  card: {
    emoji: '🧅',
    hook: 'An onion: business rules in the centre, ports around them, adapters (HTTP, SQS, Postgres, AWS) on the outside. Dependencies point inwards.',
    facts: [
      '<b>Entities + use cases</b> are plain TypeScript: no Express, no SQL, no SDK imports.',
      '<b>Ports</b> are interfaces the core owns (<code>OrderRepository</code>); <b>adapters</b> implement them (Pg, DynamoDB, EventBridge).',
      'A <b>repository</b> looks like an in-memory collection of aggregates; it hides queries and mapping.',
    ],
    trap: 'Over-layering a CRUD app. Use the full onion where business rules are rich; keep simple services simple.',
  },
  scenarios: [
    {
      name: 'Request through the layers',
      engine: 'pipe',
      cfg: { stages: [{ id: 'in', label: 'Inbound adapters', sub: 'HTTP controller · SQS handler', tone: 'grey' }, { id: 'uc', label: 'CancelOrder use case', sub: 'application rules', tone: 'purple' }, { id: 'en', label: 'Order entity', sub: 'order.cancel(): domain rules', tone: 'green' }, { id: 'port', label: 'Ports', sub: 'OrderRepository · EventPublisher', tone: 'amber' }, { id: 'out', label: 'Outbound adapters', sub: 'PgOrderRepo · EventBridgePublisher', tone: 'blue' }] },
      code: `// http/controller.ts           (adapter)
router.post('/orders/:id/cancel', (req) => cancelOrder.run(req.params.id, req.user));
// sqs/handler.ts               (adapter, same use case)
export const handler = (e) => cancelOrder.run(e.orderId, SYSTEM);

class CancelOrder {             // core: no Express, no SQL
  constructor(private orders: OrderRepository, private events: EventPublisher) {}
  async run(id, by) {
    const o = await this.orders.get(id);
    o.cancel(by);               // throws if already shipped
    await this.orders.save(o);
    await this.events.publish(new OrderCancelled(o.id));
  }
}`,
      steps: [
        { text: 'An HTTP request and an SQS message reach thin <b>inbound adapters</b>, which call the <b>same</b> use case.', line: '1-4', token: 'in', status: { in: 'ok' } },
        { text: 'The use case loads the order through a <b>port</b> and applies the rules.', line: '7-8', token: 'uc', status: { in: 'ok', uc: 'busy' } },
        { text: 'The entity enforces the domain rule: an already shipped order can\'t be cancelled.', line: 9, token: 'en', status: { in: 'ok', uc: 'busy', en: 'ok' } },
        { text: 'Outbound <b>adapters</b> implement the ports: Postgres saves, EventBridge publishes. The core never imported either.', line: '10-11', token: 'out', status: { in: 'ok', uc: 'ok', en: 'ok', port: 'ok', out: 'done' }, note: '+Dependencies point inwards: adapters know the core, never the reverse.' },
      ],
    },
    {
      name: 'Swap & test',
      engine: 'types',
      code: `test('cannot cancel a shipped order', async () => {
  const orders = new InMemoryOrderRepository([shippedOrder]);
  const events = new FakePublisher();
  await expect(new CancelOrder(orders, events).run(shippedOrder.id, user)).rejects.toThrow(AlreadyShipped);
  expect(events.published).toHaveLength(0);
});`,
      outLabel: 'test',
      steps: [
        { text: 'Tests run the use case with in-memory adapters: milliseconds, no database, no AWS.', line: '2-4', cards: [{ id: 'u', name: 'CancelOrder', props: ['orders: OrderRepository', 'events: EventPublisher'], tone: 'purple' }, { id: 'm', name: 'InMemoryOrderRepository', props: ['get()', 'save()'], tone: 'amber', via: 'injected' }, { id: 'f', name: 'FakePublisher', props: ['published[]'], tone: 'amber' }], tsc: ['+8 ms'] },
        { text: 'Moving orders to DynamoDB later is a new adapter. Use cases and tests don\'t change.', cards: [{ id: 'u', name: 'CancelOrder', props: ['orders: OrderRepository'], tone: 'purple' }, { id: 'd', name: 'DynamoOrderRepository', props: ['implements OrderRepository'], tone: 'blue', via: 'swap', tag: '+new' }], tsc: ['+0 core changes'] },
      ],
    },
  ],
};
