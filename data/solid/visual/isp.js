// ISP: one fat interface vs small role interfaces.
const FAT = { id: 'f', name: 'OrderStore (14 methods)', props: ['getById()', 'list()', 'search()', 'create()', 'update()', 'cancel()', 'refund()', 'purge()', 'reindex()', 'exportAll()', '… 4 more'], tone: 'red' };
export default {
  engine: 'types',
  card: {
    emoji: '📺',
    hook: 'An 80-button TV remote: confusing, and every remote is recalled when one button\'s wiring changes. Give each client its own small remote.',
    facts: [
      'Clients shouldn\'t depend on methods they don\'t use.',
      'Define <b>role interfaces</b> from the client\'s point of view (Reader, Writer, Admin); one class can implement several.',
      'Benefits: tiny fakes in tests, least privilege, changes don\'t ripple to unrelated clients.',
    ],
    trap: 'A "repository" interface that grows a method for every screen until every test needs 14 fakes.',
  },
  scenarios: [
    {
      name: 'Fat interface',
      outLabel: 'cost',
      steps: [
        { text: 'Three clients depend on one 14-method <code>OrderStore</code>.', cards: [FAT, { id: 'r', name: 'ReportJob', props: ['uses: list()'], tone: 'blue' }, { id: 'c', name: 'Checkout', props: ['uses: create()'], tone: 'blue' }, { id: 'a', name: 'AdminTool', props: ['uses: purge(), reindex()'], tone: 'blue' }] },
        { text: 'Testing the report job needs a fake with <b>14 methods</b>, though it only calls <code>list()</code>.', hl: { f: ['list()'] }, tsc: ['!14-method fake for a 1-method client'] },
        { text: 'A change to <code>purge()</code>\'s signature forces Checkout to recompile and retest, and the report job could delete data it never should.', bad: { f: ['purge()'] }, tsc: ['!14-method fake', '!ripple into checkout', '!report job can purge'] },
      ],
    },
    {
      name: 'Role interfaces',
      code: `interface OrderReader { getById(id): Promise<Order>; list(q): Promise<Order[]> }
interface OrderWriter { create(o): Promise<Id>; cancel(id): Promise<void> }
interface OrderAdmin  { purge(before: Date): Promise<number>; reindex(): Promise<void> }

class PgOrderStore implements OrderReader, OrderWriter, OrderAdmin { … }
class ReportJob { constructor(private orders: OrderReader) {} }   // can't delete anything`,
      outLabel: 'result',
      steps: [
        { text: 'Split by <b>client role</b>: reader, writer, admin.', line: '1-3', cards: [{ id: 'rd', name: 'OrderReader', props: ['getById()', 'list()'], tone: 'green' }, { id: 'wr', name: 'OrderWriter', props: ['create()', 'cancel()'], tone: 'amber' }, { id: 'ad', name: 'OrderAdmin', props: ['purge()', 'reindex()'], tone: 'red' }] },
        { text: 'One class can still implement all three. Each client asks only for its role.', line: '5-6', '+cards': [{ id: 'pg', name: 'PgOrderStore', props: ['implements all 3'], tone: 'blue', via: 'one implementation' }] },
        { text: 'Tests fake a single method, and the report job <b>can\'t</b> delete anything: least privilege by type.', on: ['rd'], tsc: ['+1-method fake', '+no ripple', '+least privilege'] },
      ],
    },
  ],
};
