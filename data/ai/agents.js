export default {
  title: 'Agentic workflows',
  brain: `A <b>workflow</b> is a recipe. Your code decides the steps and calls the LLM at fixed points. An <b>agent</b> is a cook <b>given a goal and a kitchen of tools</b>. It decides the next step itself: think, use a tool, look at the result, repeat, until done or out of budget. Agents are flexible but <b>less predictable</b>, slower and costlier. The engineering is in the <b>guard rails</b>: which tools, which permissions, how many steps, when to ask a human, and how to see what it did.`,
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
};
