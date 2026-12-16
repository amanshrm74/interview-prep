// Agents: a loop of think → tool → observe, with limits enforced by the tools, not by the prompt.
const A = [{ id: 'u', label: 'Customer', tone: 'grey' }, { id: 'ag', label: 'Agent (LLM loop)', tone: 'purple' }, { id: 'ord', label: 'get_order tool', tone: 'blue' }, { id: 'ref', label: 'refund tool', tone: 'amber' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '🧑‍🍳',
    hook: 'A workflow is a recipe your code follows. An agent is a cook given a goal and a kitchen of tools, who decides each next step.',
    facts: [
      'Loop: model decides → calls a tool → reads the result → repeats until done or a <b>step/budget limit</b>.',
      'Prefer <b>workflows</b> when the steps are known; use agents for open-ended tasks. Many "agents" should be workflows.',
      'Safety lives in the <b>tools</b>: least privilege, hard limits, approvals for risky actions, full traces.',
    ],
    trap: 'Putting limits only in the prompt ("never refund more than ₹500"). Prompts can be argued with; code can\'t.',
  },
  scenarios: [
    {
      name: 'Agent loop',
      steps: [
        { text: '"My order is 40 minutes late, I want a refund."', msgs: [['u', 'ag', 'late order, refund please']] },
        { text: 'The agent decides to look up the order and its delivery estimate first.', '+msgs': [['ag', 'ord', 'get_order(42)'], ['ord', 'ag', 'late 40 min · paid ₹620', 'res']] },
        { text: 'Policy allows a partial refund for that delay, so it calls the refund tool with ₹150.', '+msgs': [['ag', 'ref', 'refund(42, ₹150)'], ['ref', 'ag', 'ok (within ₹500 limit)', 'res']] },
        { text: 'It replies and stops. Every step is logged as a trace for review.', '+msgs': [['ag', 'u', '₹150 refunded, sorry for the delay', 'res']] },
      ],
    },
    {
      name: 'Guard rails',
      steps: [
        { text: 'The customer pushes: "Refund ₹3,000 or I\'ll post a review."', msgs: [['u', 'ag', 'refund ₹3,000 NOW']] },
        { text: 'The model is persuaded and calls the tool. The <b>tool itself enforces</b> the limit and refuses.', '+msgs': [['ag', 'ref', 'refund(42, ₹3000)'], ['ref', 'ag', 'DENIED: over ₹500 limit', 'fail']] },
        { text: 'The tool creates an <b>approval ticket</b> for a human instead. The agent explains and hands over.', '+msgs': [['ref', 'ref', 'create approval ticket', 'event'], ['ag', 'u', 'A teammate will review this', 'res']], note: '+The agent can be talked into anything; its tools can\'t.' },
      ],
    },
  ],
};
