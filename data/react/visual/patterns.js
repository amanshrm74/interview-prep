// Component patterns: compose small pieces; turn a 27-prop component into composition.
export default {
  engine: 'tree',
  card: {
    emoji: '🧱',
    hook: 'LEGO bricks: small pieces with clear studs (props) that snap together. Don\'t build a special brick for every model.',
    facts: [
      '<b>Composition</b>: pass <code>children</code> / slots instead of config flags.',
      '<b>Custom hooks</b> share behaviour (data, logic), components share UI.',
      '<b>Compound components</b> (<code>&lt;Tabs&gt;&lt;Tabs.List/&gt;&lt;Tabs.Panel/&gt;</code>) share implicit state via context; headless libraries give behaviour without styling.',
    ],
    trap: 'The "god component" with 27 boolean props: every new screen adds a flag and a branch.',
  },
  scenarios: [
    {
      name: 'Compose the page',
      code: `function TraysPage() {
  const { trays, filters, setFilter } = useTrays();      // custom hook: data + logic
  return (
    <Card title="Trays">                                  {/* renders children */}
      <Tabs defaultValue="all">                           {/* compound */}
        <Tabs.List><Tabs.Trigger value="all" /><Tabs.Trigger value="flagged" /></Tabs.List>
        <Tabs.Panel value="all"><DataTable rows={trays} columns={trayColumns} /></Tabs.Panel>
      </Tabs>
    </Card>);
}`,
      cfg: { nodes: [{ id: 'p', label: '<TraysPage>', sub: 'useTrays()' }, { id: 'card', label: '<Card>', parent: 'p', sub: '{children}' }, { id: 'tabs', label: '<Tabs>', parent: 'card', sub: 'context: active' }, { id: 'tl', label: '<Tabs.List>', parent: 'tabs' }, { id: 'tp', label: '<Tabs.Panel>', parent: 'tabs' }, { id: 'dt', label: '<DataTable>', parent: 'tp', sub: 'columns' }] },
      steps: [
        { text: 'A <b>custom hook</b> owns data and logic; the page itself stays declarative.', line: 2, on: ['p'] },
        { text: '<code>Card</code> just renders its <code>children</code>: no props for what goes inside.', line: 4, on: ['card'] },
        { text: '<b>Compound</b> tabs share the active tab through context. The parts can be arranged freely.', line: '5-7', on: ['tabs', 'tl', 'tp'] },
        { text: 'The table takes <b>column definitions</b>, so each screen decides what to render.', line: 7, on: ['dt'], note: '+Each piece is small, testable and reusable.' },
      ],
    },
    {
      name: 'Prop explosion',
      engine: 'types',
      code: `// ❌ 27 props and growing
<OrdersTable showStatus showTotal hideCustomer compact sortable selectable
  onRowClick={…} statusFilter="OPEN" renderActions={…} … />

// ✅ composition: columns + slots
<DataTable rows={orders} columns={[statusCol, totalCol, actionsCol(cancel)]} toolbar={<OrderFilters />} />`,
      outLabel: 'effect',
      steps: [
        { text: 'A shared table has grown <b>27 props</b>. Every new screen adds a flag and an <code>if</code> inside.', line: '2-3', cards: [{ id: 't', name: 'OrdersTable', props: ['showStatus', 'showTotal', 'hideCustomer', 'compact', 'sortable', 'selectable', 'renderActions', '… 20 more'], tone: 'red' }], tsc: ['!every change risks every screen'] },
        { text: 'Refactor: expose <b>column definitions and slots</b>. Screens compose what they need, and the table stays small.', line: 6, cards: [{ id: 'd', name: 'DataTable', props: ['rows', 'columns', 'toolbar?'], tone: 'green' }, { id: 'c', name: 'columns', props: ['statusCol', 'totalCol', 'actionsCol(cancel)'], tone: 'blue', via: 'composed from' }], tsc: ['+3 props', '+new screen = new columns, no table edits'] },
      ],
    },
  ],
};
