export default {
  ticket: 'AI-71 · Feature',
  brief: `Support wants an assistant that can look up orders and issue refunds. Write the <b>agent loop</b> yourself (no SDK): call the model, run requested tools, feed results back, stop on a final answer. Refunds need <b>human approval</b>, and a runaway loop must not burn money.`,
  requirements: ['Return the final text and the number of model calls', 'Append the assistant tool call and the tool result messages in the given format', 'Unknown tool, tool error or denied approval → an error result fed back (no throw)', 'Ask <code>approve(name, args)</code> before tools with <code>requiresApproval</code>', 'Stop after <code>maxSteps</code> model calls with <code>stopped: "max_steps"</code>'],
  hints: ['A <code>for</code> loop over steps; <code>return</code> on a final answer.', 'Look tools up with <code>Object.hasOwn</code>, so names like "toString" are not found on the prototype.', 'Wrap <code>tool.run</code> in try/catch and serialise <code>{ error }</code>.'],
  explain: `Agents are a loop, a tool registry and guardrails. Feeding errors back lets the model recover; approvals gate side effects; a step budget (plus token and time budgets) prevents runaway costs. Log every step for evals and debugging.`,
  followups: [
    { q: 'How do you make tool calls safe?', a: 'Validate arguments with a schema, use least-privilege credentials, require approval for writes, make tools idempotent, and never let the model build raw SQL or shell commands.' },
    { q: 'How do you evaluate an agent?', a: 'A scenario test set with expected tool sequences and outcomes; measure task success, step count and cost; replay production traces.' },
    { q: 'Workflow vs agent?', a: 'If the steps are known, hard-code a workflow (cheaper, predictable); use an agent only where the path really depends on the input.' },
  ],
};
