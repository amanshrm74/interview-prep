// DIP: business logic owns the interfaces (ports); details plug in (adapters).
export default {
  engine: 'types',
  card: {
    emoji: '🔌',
    hook: 'A lamp depends on the socket standard, not on the power station.',
    facts: [
      'High-level policy shouldn\'t import low-level details. Both depend on an <b>abstraction owned by the policy</b> (a port).',
      'Dependency <b>injection</b>: pass implementations in (constructor) and wire them in one <b>composition root</b>.',
      'Payoff: swap vendors (S3 → GCS, OpenAI → Bedrock), and test with fakes, no network.',
    ],
    trap: 'Using a DI container is not DIP. If your use case still imports the AWS SDK, the arrow still points the wrong way.',
  },
  scenarios: [
    {
      name: 'Inverted dependencies',
      code: `// ❌ before: the use case imports details
import { TextractClient } from '@aws-sdk/client-textract';
import { Pool } from 'pg';

// ✅ after: the use case owns the ports
interface Extractor { extract(file: Buffer): Promise<Fields> }
interface InvoiceRepo { save(i: Invoice): Promise<void> }
class ProcessInvoice { constructor(private ex: Extractor, private repo: InvoiceRepo) {} }

// composition root (main.ts)
new ProcessInvoice(new TextractExtractor(client), new PgInvoiceRepo(pool));`,
      outLabel: 'arrow',
      steps: [
        { text: 'Before: the use case imports the vendor SDK and the DB driver. Business rules depend on details.', line: '2-3', cards: [{ id: 'u', name: 'ProcessInvoice', props: ['import TextractClient', 'import pg.Pool'], tone: 'red' }, { id: 'tx', name: 'AWS Textract SDK', props: [], tone: 'grey', via: 'depends on' }, { id: 'pg', name: 'pg driver', props: [], tone: 'grey' }], tsc: ['!policy → details'] },
        { text: 'After: the use case defines <b>ports</b> it needs, in its own words.', line: '6-8', cards: [{ id: 'u', name: 'ProcessInvoice', props: ['ex: Extractor', 'repo: InvoiceRepo'], tone: 'green' }, { id: 'p1', name: 'Extractor (port)', props: ['extract(file)'], tone: 'purple', via: 'owns' }, { id: 'p2', name: 'InvoiceRepo (port)', props: ['save(invoice)'], tone: 'purple' }], tsc: [] },
        { text: '<b>Adapters</b> implement the ports. The arrows now point <b>inwards</b>, to the policy.', '+cards': [{ id: 'a1', name: 'TextractExtractor', props: ['implements Extractor'], tone: 'blue', via: 'implements' }, { id: 'a2', name: 'PgInvoiceRepo', props: ['implements InvoiceRepo'], tone: 'blue' }], tsc: ['+details → policy'] },
        { text: 'A <b>composition root</b> (main.ts / handler) wires real adapters in one place.', line: '10-11', note: '^Only main.ts knows about Textract and Postgres.' },
      ],
    },
    {
      name: 'Swap & test',
      code: `// test: no AWS, no DB
const fake: Extractor = { extract: async () => ({ total: 1180, gstin: '29ABC…' }) };
const repo = new InMemoryInvoiceRepo();
await new ProcessInvoice(fake, repo).run(pdf);
expect(repo.saved[0].total).toBe(1180);

// switching LLM vendors: one new adapter
new ProcessInvoice(new BedrockExtractor(claude), repo);`,
      outLabel: 'result',
      steps: [
        { text: 'Tests plug in a fake extractor and an in-memory repo: fast, deterministic, no network.', line: '2-5', cards: [{ id: 'u', name: 'ProcessInvoice', props: ['ex: Extractor', 'repo: InvoiceRepo'], tone: 'green' }, { id: 'f1', name: 'FakeExtractor', props: ['extract() → fixed fields'], tone: 'amber', via: 'injected' }, { id: 'f2', name: 'InMemoryInvoiceRepo', props: ['saved[]'], tone: 'amber' }], tsc: ['+12 ms test run'] },
        { text: 'Switching from Textract to an LLM extractor is a <b>new adapter</b>. The use case doesn\'t change.', line: 8, cards: [{ id: 'u', name: 'ProcessInvoice', props: ['ex: Extractor', 'repo: InvoiceRepo'], tone: 'green' }, { id: 'b', name: 'BedrockExtractor', props: ['implements Extractor'], tone: 'blue', via: 'swap', tag: '+new' }], tsc: ['+0 lines changed in the use case'] },
      ],
    },
  ],
};
