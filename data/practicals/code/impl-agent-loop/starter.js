// The core loop of a tool-using LLM agent (no SDK).
// runAgent({ llm, tools, input, maxSteps = 5, approve })
//   llm(messages) → Promise of either
//       { type: 'final', text }
//       { type: 'tool_call', id, name, args }
//   tools: { [name]: { run: async (args) => result, requiresApproval?: boolean } }
//   approve(name, args) → Promise<boolean>   asked before any tool with requiresApproval
// messages start as [{ role: 'user', content: input }]. For each tool call, append
//   { role: 'assistant', toolCall: { id, name, args } }  then  { role: 'tool', id, content: JSON.stringify(result or { error }) }
// Errors are fed back to the model instead of crashing: unknown tool → { error: 'Unknown tool: X' },
// tool throws → { error: message }, approval denied → { error: 'Denied by user' }.
// Returns { text, steps, messages, stopped }  where steps = number of llm calls,
//   stopped = 'final' or 'max_steps' (text is null then).
async function runAgent({ llm, tools, input, maxSteps = 5, approve = async () => false }) {
  throw new Error('Not implemented');
}
