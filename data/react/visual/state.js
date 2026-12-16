// State management: where each piece of state lives, and the context re-render trap.
const N = [
  { id: 'app', label: '<App>', sub: 'QueryClient · Theme ctx' }, { id: 'hdr', label: '<Header>', parent: 'app' }, { id: 'badge', label: '<CartBadge>', parent: 'hdr', sub: 'useCart(s => s.count)' },
  { id: 'page', label: '<OrdersPage>', parent: 'app', sub: 'useQuery(orders)' }, { id: 'search', label: '<SearchBox>', parent: 'page', sub: 'useState(text)' }, { id: 'table', label: '<OrdersTable>', parent: 'page' }, { id: 'menu', label: '<MenuItem>', parent: 'page', sub: 'addToCart()' },
];
export default {
  engine: 'tree',
  cfg: { nodes: N },
  card: {
    emoji: '🏠',
    hook: 'Stuff in a house: your toothbrush stays in your room (local), the TV remote sits in the living room (lifted), the address is on the door (context), the shared fridge has rules (a store).',
    facts: [
      'Start <b>local</b>; lift to the nearest common parent when two components need it.',
      '<b>Server data</b> isn\'t app state: keep it in a query cache (TanStack Query), not Redux.',
      '<b>Context</b> for rarely-changing values (theme, user); a <b>store</b> with selectors (Zustand, Redux Toolkit) for shared, frequently-changing client state.',
    ],
    trap: 'One giant context with fast-changing values: every consumer re-renders on every change.',
  },
  scenarios: [
    {
      name: 'Where state lives',
      steps: [
        { text: 'Typing in the search box is <b>local state</b>: only <code>SearchBox</code> re-renders.', render: ['search'], side: { title: 'state lives in', items: ['^search text → useState'] } },
        { text: 'Theme and the signed-in user come from <b>context</b> at the top: they rarely change.', render: [], on: ['app'], side: { title: 'state lives in', items: ['^search text → useState', '*theme, user → Context'] } },
        { text: 'Adding to cart updates a <b>store</b>. Only <code>CartBadge</code>, subscribed with a selector, re-renders, even though it\'s far away in the tree.', render: ['badge'], on: ['menu'], side: { title: 'state lives in', items: ['^search text → useState', '*theme, user → Context', '~cart → Zustand store'] } },
        { text: 'Orders come from the server, through the <b>query cache</b>, not from a global store.', render: ['table'], on: ['page'], side: { title: 'state lives in', items: ['^search text → useState', '*theme, user → Context', '~cart → Zustand store', '+orders → TanStack Query'] } },
      ],
    },
    {
      name: 'Context re-render trap',
      steps: [
        { text: 'Someone puts the <b>cart and live order updates</b> into one big context at the top.', on: ['app'], badges: { app: '!AppContext {cart, liveOrders, theme…}' } },
        { text: 'A live update arrives every second, so <b>every consumer re-renders</b>, including ones that only needed the theme.', render: ['hdr', 'badge', 'page', 'search', 'table', 'menu'], badges: { app: '!value changed' } },
        { text: 'Fix: split contexts, or move fast-changing data to a store with <b>selectors</b>. Now only the component that uses the value re-renders.', render: ['table'], badges: {}, note: '+Context is a delivery mechanism, not a performance tool.' },
      ],
    },
  ],
};
