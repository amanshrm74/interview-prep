export default {
  title: 'Agentic workflows',
  brain: `A <b>workflow</b> is a recipe. Your code decides the steps and calls the LLM at fixed points. An <b>agent</b> is a cook <b>given a goal and a kitchen of tools</b>. It decides the next step itself: think, use a tool, look at the result, repeat, until done or out of budget. Agents are flexible but <b>less predictable</b>, slower and costlier. The engineering is in the <b>guard rails</b>: which tools, which permissions, how many steps, when to ask a human, and how to see what it did.`,
  resume: `Agentic workflows with the OpenAI API are on your resume. Expect "what's an AI agent?", "agent or workflow, which would you use?", "how do you stop an agent going wrong?" and maybe "design a support agent for a food-delivery app that can issue refunds".`,
  scene: {
    nodes: [
      { id: 'goal', icon: 'r-user', label: 'Customer goal', pos: [-6.2, 0], mpos: [0, -8.6] },
      { id: 'loop', text: 'Agent loop\nthink → act → observe', tone: 'purple', w: 2, pos: [-2.6, 0], size: 1.15, mpos: [0, -5.4] },
      { id: 't1', text: 'getOrder()', tone: 'blue', w: 1.3, pos: [1.2, -2.8], size: 0.9, mpos: [-2.2, -2.4] },
      { id: 't2', text: 'getDeliveryEta()', tone: 'blue', w: 1.6, pos: [1.2, -0.6], size: 0.9, mpos: [0, -2.4] },
      { id: 't3', text: 'issueRefund(≤ ₹500)\nneeds approval > limit', tone: 'red', w: 2.1, pos: [1.2, 1.8], size: 0.9, mpos: [2, -0.4] },
      { id: 'mem', text: 'state / memory\nsteps so far', tone: 'grey', w: 1.6, pos: [-2.6, 2.8], size: 0.9, mpos: [-1.8, 0.4] },
      { id: 'human', icon: 'r-users', label: 'Human approval', pos: [4.8, 1.8], mpos: [1.8, 3] },
      { id: 'trace', icon: 'xray', label: 'Trace every step', pos: [4.8, -2], mpos: [-1.8, 3.4] },
    ],
    links: [['goal', 'loop'], ['loop', 't1'], ['loop', 't2'], ['loop', 't3'], ['loop', 'mem'], ['t3', 'human'], ['loop', 'trace', { dashed: true }]],
    scenarios: [
      {
        name: 'Agent loop',
        steps: [
          { text: 'The agent receives the goal, the tools it may use, and policies ("refunds up to ₹500 automatically").', flows: [{ from: 'goal', to: 'loop', label: 'goal' }] },
          { text: '<b>Think → act</b>: it calls <code>getOrder(42)</code>, observes "placed 75 min ago", then <code>getDeliveryEta(42)</code>: "35 min more".', flows: [{ from: 'loop', to: 't1' }, { from: 't1', to: 'loop', kind: 'res', at: 0.8 }, { from: 'loop', to: 't2', at: 1.4 }, { from: 't2', to: 'loop', kind: 'res', at: 2.2 }] },
          { text: 'It decides a partial refund of ₹150 fits policy and calls <code>issueRefund</code> — the tool itself <b>enforces</b> the limit and idempotency, not the prompt.', flows: [{ from: 'loop', to: 't3', label: '₹150' }, { from: 't3', to: 'loop', kind: 'res', at: 0.9 }] },
          { text: 'Every thought, tool call and result is <b>traced</b>, and the loop stops at a step/cost budget.', flows: [{ from: 'loop', to: 'trace', kind: 'log' }, { from: 'loop', to: 'mem', kind: 'data' }] },
        ],
      },
      {
        name: 'Guard rails',
        steps: [
          { text: 'A user pushes: "refund ₹3,000 and also the last five orders". The agent tries a large refund.', flows: [{ from: 'loop', to: 't3', kind: 'fail', label: '₹3,000' }] },
          { text: 'The tool refuses above the limit and creates an <b>approval request</b> — a human decides. The agent tells the user it\'s escalated.', flows: [{ from: 't3', to: 'human', kind: 'msg', label: 'needs approval' }], badges: { t3: '!over limit' } },
          { text: 'If the agent starts looping (same call repeatedly) or exceeds the budget, it stops and hands off. Least privilege + limits + human checkpoints = safe autonomy.', flows: [{ from: 'loop', to: 't2', kind: 'fail', count: 3, gap: 0.2 }], badges: { loop: '!max steps' } },
        ],
      },
    ],
  },
  limits: [
    ['Workflow vs agent', 'Workflow: code decides the path. Agent: model decides the next action'],
    ['Patterns', 'Prompt chaining, routing, parallelisation, orchestrator-workers, evaluator-optimizer, autonomous loop'],
    ['Frameworks', 'OpenAI Agents SDK, LangGraph, Strands Agents, CrewAI, LlamaIndex; or plain code'],
    ['Hosting on AWS', 'Bedrock AgentCore (GA Oct 2025): runtime, memory, gateway, identity, observability, policy, evaluations'],
    ['Budgets', 'Max steps, max tokens/cost, timeouts per run'],
  ],
  concepts: [
    { h: 'Start with workflows', html: '<p>Most production "agents" are workflows with an LLM at a few steps. Use autonomous agents only where the path truly can\'t be predicted and errors are recoverable.</p>' },
    { h: 'Tools are the security boundary', html: '<p>Each tool enforces auth, validation, limits and idempotency itself. Give the minimum tool set; separate read tools from write tools; require confirmation for irreversible actions.</p>' },
    { h: 'State & memory', html: '<p>Short-term: the conversation/scratchpad. Long-term: stored facts/preferences retrieved when relevant. Keep context lean; summarise long histories.</p>' },
    { h: 'Multi-agent', html: '<p>An orchestrator delegating to specialist sub-agents can help large tasks, but multiplies cost and failure modes; justify with evals.</p>' },
    { h: 'Observability & evals', html: '<p>Trace each step (inputs, tool calls, outputs, tokens, latency); evaluate task success, tool-call correctness and cost per task on scenario sets.</p>' },
  ],
  use: [
    'Open-ended tasks across several tools (support triage, research, ops runbooks)',
    'Where steps vary per case but actions are recoverable',
    'With human approval for high-impact actions',
  ],
  avoid: [
    'Agents for fixed, well-known processes (use a workflow)',
    'Broad write permissions or raw SQL tools',
    'Unbounded loops without budgets',
  ],
  failures: [
    { w: 'Agent loops forever', why: 'No step/cost budget; unclear stop condition.', fix: 'Max steps, loop detection, handoff.' },
    { w: 'Unauthorised action', why: 'Prompt-only permissions.', fix: 'Enforce in tools; least privilege; approvals.' },
    { w: 'Duplicate refunds on retry', why: 'Non-idempotent tools.', fix: 'Idempotency keys in write tools.' },
    { w: 'Impossible to debug', why: 'No traces.', fix: 'Step-level tracing with run ids.' },
  ],
  qa: [
    { q: 'What is an AI agent?', a: '<p>An LLM running in a loop with tools: given a goal, it decides an action, calls a tool, observes the result, and repeats until it finishes or hits limits. Unlike a fixed workflow, the model chooses the path.</p>' },
    { q: 'Agent or workflow?', a: '<p>Workflow when the steps are known — more predictable, cheaper, easier to test. Agent when the path varies per case and needs dynamic tool use. Many systems mix: a workflow with an agentic step inside.</p>' },
    { q: 'How do you make agents safe in production?', a: '<p>Least-privilege tools that enforce validation, limits and idempotency; human approval for high-impact actions; step and cost budgets; input/output guardrails; full tracing; scenario-based evals before release; and gradual rollout.</p>' },
  ],
  pitch: `I default to workflows: code decides the path, and the LLM handles the fuzzy steps. I reach for an agent loop only when the path genuinely varies and mistakes are recoverable. Safety lives in the tools, not the prompt. Each tool enforces auth, validation, limits and idempotency, so a refund tool refuses anything over its limit and asks a human. Agents get step and cost budgets and full tracing, and they're evaluated on scenario sets. On AWS, Bedrock AgentCore provides the runtime, identity, memory and observability for this.`,
  related: ['apis', 'mcp', 'guardrails', 'evals'],
  connects: [
    { s: 'apis', dir: 'in', how: 'Tool calling loop', why: 'Agents are repeated tool calls.' },
    { s: 'mcp', dir: 'in', how: 'Standard tool & data connectors', why: 'Plug tools in without custom glue.' },
    { s: 'guardrails', dir: 'out', how: 'Permissions, approvals, injection defence', why: 'Autonomy needs limits.' },
    { s: 'aws/stepfunctions', dir: 'both', how: 'Deterministic workflow around agent steps', why: 'Predictable where possible.' },
    { s: 'reliability/idempotency', dir: 'in', how: 'Write tools are idempotent', why: 'Agents retry.' },
    { s: 'aws/bedrock', dir: 'in', how: 'AgentCore runtime, memory, identity', why: 'Managed agent hosting.' },
  ],
  viz: [
    { nodes: [['w', null, 'workflow:\ncode picks steps', 0, 0.8, { tone: 'blue' }], ['a', null, 'agent:\nmodel picks steps', 3.4, 0.8, { tone: 'purple' }]], notes: [[0, 2, 'predictable'], [3.4, 2, 'flexible']] },
    { nodes: [['t', null, 'tool', 0, 0.8, { tone: 'blue' }], ['c', null, 'auth · validate ·\nlimit · idempotency', 3, 0.8, { tone: 'red' }]], edges: [['t', 'c', 'res', 'enforces']] },
    { nodes: [['s', null, 'short-term: run state', 0, 0, { tone: 'grey' }], ['l', null, 'long-term: stored facts', 0, 1.6, { tone: 'purple' }], ['ctx', null, 'lean context', 3.2, 0.8, { tone: 'green' }]], edges: [['s', 'ctx', 'data'], ['l', 'ctx', 'data', 'retrieved']] },
    { nodes: [['o', null, 'orchestrator', 0, 0.8, { tone: 'purple' }], ['a', null, 'research agent', 3, 0, { tone: 'blue' }], ['b', null, 'billing agent', 3, 1.6, { tone: 'blue' }]], edges: [['o', 'a', 'req'], ['o', 'b', 'req']] },
    { nodes: [['r', null, 'run id', 0, 0.8, { tone: 'grey' }], ['s', 'xray', 'step traces', 2.6, 0.8], ['e', null, 'task success,\ncost per task', 5.2, 0.8, { tone: 'green' }]], edges: [['r', 's', 'log'], ['s', 'e', 'log']] },
  ],
};
