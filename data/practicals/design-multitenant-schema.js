export default {
  ticket: 'Data model review',
  brief: `Design the Postgres schema for a <b>multi-tenant SaaS</b> invoicing product: companies (tenants) have users with roles, customers, invoices with line items, and payments. ~5,000 tenants; the largest has 2M invoices. Show tables, keys, constraints and indexes for the queries below.`,
  constraints: ['Q1: list a tenant\'s invoices by status, newest first, paginated', 'Q2: dashboard: total outstanding per customer for a tenant', 'Q3: find an invoice by its human number (INV-2026-0042) within a tenant', 'A bug must never show tenant A\'s data to tenant B', 'Invoices are legal documents: no hard deletes, keep history'],
  sections: [
    { h: 'Tables & columns', prompt: 'Tables, key columns, data types (ids, money, status, timestamps).' },
    { h: 'Keys & constraints', prompt: 'Primary keys, foreign keys, unique constraints, check constraints.' },
    { h: 'Indexes for Q1–Q3', prompt: 'Exact index definitions and why.' },
    { h: 'Tenant isolation', prompt: 'How is cross-tenant access prevented?' },
    { h: 'History, deletes, money', prompt: 'Soft delete? Audit? How are amounts and totals stored?' },
    { h: 'Scaling the biggest tenants', prompt: 'What changes at 50× the data?' },
  ],
  rubric: [
    { item: 'tenant_id on every tenant-owned table (including line items and payments)', why: 'Enables isolation and tenant-leading indexes.' },
    { item: 'Composite indexes leading with tenant_id that match each query (e.g. (tenant_id, status, created_at DESC, id))', why: 'The index order must match equality first, then the sort.' },
    { item: 'UNIQUE (tenant_id, invoice_number), not a global unique', why: 'Numbers are per tenant.' },
    { item: 'Row-Level Security policies with tenant_id = current_setting(\'app.tenant_id\') (or a mandatory scoped repository layer)', why: 'Defence in depth against a missing WHERE.' },
    { item: 'Money as BIGINT minor units (or NUMERIC) plus currency; CHECK amount >= 0', why: 'Exact arithmetic and validated data.' },
    { item: 'Status as an enum or CHECK constraint; status transitions enforced in the app or a trigger', why: 'Invalid states are impossible.' },
    { item: 'FKs with explicit ON DELETE behaviour; FK columns indexed', why: 'Unindexed FKs make deletes and joins slow and cause locking.' },
    { item: 'Soft delete / void plus an audit trail (events table or history), no hard deletes', why: 'Legal record keeping.' },
    { item: 'Totals: derived from line items, or stored and kept consistent in the same transaction', why: 'The dashboard needs fast totals without drift.' },
    { item: 'Q2 served by a partial index on unpaid invoices, or a maintained aggregate', why: 'Aggregating 2M rows on every dashboard load is slow.' },
    { item: 'Ids: UUIDv7 / ULID (sortable) or bigint, and no tenant-guessable sequential ids in URLs', why: 'Index locality and no enumeration.' },
    { item: 'Scaling: partition by tenant (hash) or move big tenants to their own shard/DB; read replicas for reports', why: 'Noisy neighbours.' },
  ],
  reference: `<pre>CREATE TABLE invoices (
  tenant_id   uuid    NOT NULL REFERENCES tenants(id),
  id          uuid    NOT NULL DEFAULT uuidv7(),          -- or bigint identity
  number      text    NOT NULL,                           -- INV-2026-0042
  customer_id uuid    NOT NULL,
  status      text    NOT NULL CHECK (status IN ('draft','sent','paid','void')),
  currency    char(3) NOT NULL,
  total       bigint  NOT NULL CHECK (total &gt;= 0),         -- minor units, kept in sync with lines in one tx
  amount_paid bigint  NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  voided_at   timestamptz,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, number),                                         -- Q3
  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)   -- can't point at another tenant's customer
);
CREATE INDEX inv_list ON invoices (tenant_id, status, created_at DESC, id DESC);          -- Q1
CREATE INDEX inv_outstanding ON invoices (tenant_id, customer_id) INCLUDE (total, amount_paid)
  WHERE status = 'sent';                                                                  -- Q2

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::uuid);   -- SET LOCAL app.tenant_id per transaction</pre>
<p>Line items and payments carry <code>tenant_id</code> too, with composite FKs <code>(tenant_id, invoice_id)</code>. Voiding sets <code>status='void'</code> + <code>voided_at</code>; an <code>invoice_events</code> table records who changed what. The app connects as a role without BYPASSRLS. For the biggest tenants: hash-partition by tenant_id, or move a whale tenant to a dedicated database behind a tenant → DB routing table.</p>`,
  followups: [
    { q: 'Shared schema vs schema-per-tenant vs DB-per-tenant?', a: 'Shared: cheapest, needs RLS discipline. Schema per tenant: migrations × N. DB per tenant: strongest isolation, highest cost. Common answer: shared, plus dedicated DBs for whales.' },
    { q: 'How does RLS interact with connection pooling?', a: 'Use SET LOCAL inside each transaction (PgBouncer transaction mode); never a session-level SET that leaks to the next client.' },
    { q: 'How would you generate invoice numbers without gaps or races?', a: 'A per-tenant counter row updated with UPDATE … RETURNING inside the transaction (row lock), not a global sequence.' },
  ],
};
