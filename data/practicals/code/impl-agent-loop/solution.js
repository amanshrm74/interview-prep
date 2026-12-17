async function runAgent({ llm, tools, input, maxSteps = 5, approve = async () => false }) {
  const messages = [{ role: 'user', content: input }];
  for (let steps = 1; steps <= maxSteps; steps++) {
    const out = await llm(messages);
    if (out.type === 'final') return { text: out.text, steps, messages, stopped: 'final' };

    const { id, name, args } = out;
    messages.push({ role: 'assistant', toolCall: { id, name, args } });
    let result;
    const tool = Object.hasOwn(tools, name) ? tools[name] : null;
    if (!tool) result = { error: `Unknown tool: ${name}` };
    else if (tool.requiresApproval && !(await approve(name, args))) result = { error: 'Denied by user' };
    else {
      try { result = await tool.run(args); }
      catch (e) { result = { error: e?.message ?? String(e) }; } // let the model recover or apologise
    }
    messages.push({ role: 'tool', id, content: JSON.stringify(result ?? null) });
  }
  return { text: null, steps: maxSteps, messages, stopped: 'max_steps' }; // hard budget: no infinite loops / bills
}
