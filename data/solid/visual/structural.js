// Structural patterns: plugs and wrappers around objects.
export default {
  engine: 'types',
  card: {
    emoji: '🎁',
    hook: 'Adapter = travel plug converter. Facade = hotel concierge. Decorator = gift wrapping. Proxy = a receptionist who decides whether you get in.',
    facts: [
      '<b>Adapter</b> converts a vendor\'s interface into yours (keeps vendor types out of the core).',
      '<b>Decorator</b> adds behaviour (retry, cache, logging) around the same interface; <b>Proxy</b> controls access (lazy load, auth, circuit breaker).',
      '<b>Facade</b> gives a simple front to a complex subsystem.',
    ],
    trap: 'Decorator vs Proxy: same shape (same interface, wraps an object), different intent: add behaviour vs control access.',
  },
  scenarios: [
    {
      name: 'Adapter',
      code: `// vendor returns Blocks[]: { BlockType: 'KEY_VALUE_SET', Relationships: … }
interface FieldExtractor { extract(doc: Buffer): Promise<InvoiceFields> }

class TextractAdapter implements FieldExtractor {
  async extract(doc) {
    const { Blocks } = await textract.analyzeDocument({ Document: { Bytes: doc }, FeatureTypes: ['FORMS'] });
    return toInvoiceFields(Blocks);   // translate vendor shape → our shape
  }
}`,
      steps: [
        { text: 'The OCR vendor returns its own shape: <code>Blocks</code>, relationships, confidence scores.', cards: [{ id: 'v', name: 'Textract response', props: ['Blocks[]', 'BlockType', 'Relationships', 'Confidence'], tone: 'grey' }] },
        { text: 'The <b>adapter</b> implements your interface and translates. The core only ever sees <code>InvoiceFields</code>.', line: '4-8', '+cards': [{ id: 'a', name: 'TextractAdapter', props: ['implements FieldExtractor', 'toInvoiceFields(Blocks)'], tone: 'purple', via: 'translated by' }, { id: 'f', name: 'InvoiceFields', props: ['gstin', 'total', 'invoiceDate'], tone: 'green', via: 'produces' }], on: ['a'] },
      ],
    },
    {
      name: 'Decorator & Proxy',
      code: `const extractor: FieldExtractor =
  new CircuitBreakerProxy(              // proxy: fail fast when the vendor is down
    new CachingExtractor(               // decorator: cache by file hash
      new RetryingExtractor(            // decorator: retry 3× with backoff
        new TextractAdapter())));`,
      steps: [
        { text: 'Wrap the adapter in <b>decorators</b>: retry, then caching. Each has the same <code>FieldExtractor</code> interface.', line: '3-5', cards: [{ id: 'a', name: 'TextractAdapter', props: ['extract()'], tone: 'blue' }, { id: 'r', name: 'RetryingExtractor', props: ['extract() → retry 3×'], tone: 'purple', via: 'wrapped by' }, { id: 'c', name: 'CachingExtractor', props: ['extract() → cache by hash'], tone: 'purple', via: 'wrapped by' }] },
        { text: 'A <b>proxy</b> controls access: when the vendor is down, the circuit breaker fails fast instead of waiting on timeouts.', line: 2, '+cards': [{ id: 'p', name: 'CircuitBreakerProxy', props: ['open? → fail fast', 'closed → pass through'], tone: 'pink', via: 'guarded by' }], on: ['p'], note: '^Callers can\'t tell the difference: same interface all the way down.' },
      ],
    },
    {
      name: 'Facade',
      code: `class DocumentService {                       // one simple front door
  async upload(file, meta) {
    const key = await s3.putObject(…);          // 1. store
    await db.insert('documents', { key, … });   // 2. record
    await queue.send({ key });                  // 3. trigger OCR
    return { id, status: 'PROCESSING' };
  }
}`,
      steps: [
        { text: 'Uploading a document really means S3, a DB row, a queue message and status tracking.', cards: [{ id: 's3', name: 'S3', props: ['putObject'], tone: 'grey' }, { id: 'db', name: 'Postgres', props: ['insert documents'], tone: 'grey' }, { id: 'q', name: 'SQS', props: ['send'], tone: 'grey' }] },
        { text: 'The <b>facade</b> hides the steps behind one method. Controllers call <code>documents.upload()</code> and nothing else.', line: '1-6', cards: [{ id: 'f', name: 'DocumentService (facade)', props: ['upload(file, meta)'], tone: 'green' }, { id: 'sub', name: 'S3 · Postgres · SQS', props: ['3 steps hidden'], tone: 'grey', via: 'coordinates' }], on: ['f'] },
      ],
    },
  ],
};
