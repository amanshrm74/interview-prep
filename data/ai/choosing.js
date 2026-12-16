export default {
  title: 'Prompt vs RAG vs fine-tune',
  brain: `You hire a smart generalist. There are three ways to make them useful.<br><b>Prompting</b> is a good briefing note. It's cheap and instant, and it fixes "how to do the task".<br><b>RAG</b> is giving them access to the <b>company library</b> to look things up. It fixes "what they need to <b>know</b>" and stays fresh as documents change.<br><b>Fine-tuning</b> is a training course that changes <b>habits</b>: style, format and narrow skills. It's slower and costly, and it doesn't reliably teach new facts.<br>Start with the briefing, add the library, and send them to training last.`,
  resume: `For the loan pipeline you could choose between better prompts, retrieval of lender-specific rules, or fine-tuning on labelled documents. Interviewers love "when would you fine-tune instead of using RAG?" Answer with an escalation ladder and an eval set to prove each step.`,
  limits: [
    ['Prompting', 'Minutes to iterate; no training; limited by context and model ability'],
    ['RAG', 'Fresh, private, citable knowledge; needs retrieval infra and good chunking'],
    ['Fine-tuning', 'Changes behaviour/format/style; needs labelled data, training cost, re-tuning for new base models'],
    ['Distillation', 'Train a smaller model on a larger model\'s outputs to cut cost/latency'],
    ['Bedrock', 'Knowledge Bases (managed RAG) and model customisation (fine-tuning, distillation) for supported models'],
  ],
  concepts: [
    { h: 'What each fixes', html: '<p>Instructions problem → prompt. Knowledge problem (private, changing, citable facts) → RAG or tools. Behaviour problem (format, tone, narrow classification, cost) → fine-tune.</p>' },
    { h: 'Why not fine-tune facts', html: '<p>Fine-tuned "knowledge" is fuzzy, uncitable, and stale on the next update; RAG keeps facts in documents you can update and audit.</p>' },
    { h: 'Tools as an option', html: '<p>For live or structured data (order status, balances), give the model a tool/API call instead of embedding data at all.</p>' },
    { h: 'Decide with evals', html: '<p>Each rung must beat the previous on the same eval set, considering accuracy, latency and cost per request.</p>' },
    { h: 'Combine', html: '<p>Real systems often combine: good prompt + RAG + tools, and optionally a fine-tuned small model for a high-volume step like classification.</p>' },
  ],
  use: [
    'Prompting first for every new use case',
    'RAG for private/changing knowledge; tools for live data',
    'Fine-tuning for style, strict formats, narrow high-volume tasks',
  ],
  avoid: [
    'Fine-tuning to teach facts',
    'Choosing an approach without an eval set',
    'RAG for data better served by an API call',
  ],
  failures: [
    { w: 'Fine-tuned bot gives outdated policy', why: 'Facts baked into weights.', fix: 'RAG for knowledge.' },
    { w: 'Months spent on a pipeline that didn\'t help', why: 'No baseline/evals.', fix: 'Eval set first, cheapest option first.' },
    { w: 'RAG answers stale order status', why: 'Indexed volatile data.', fix: 'Tool call to the live system.' },
    { w: 'Tuned model stuck on old base', why: 'New base models need re-tuning.', fix: 'Keep data & pipeline reproducible.' },
  ],
  qa: [
    { q: 'When would you fine-tune instead of using RAG?', a: '<p>When the gap is behaviour, not knowledge: a consistent style or strict format, a narrow classification task at high volume, or distilling to a smaller cheaper model. For private or changing facts, RAG (or tools) is better — updatable, citable and auditable.</p>' },
    { q: 'How do you decide on an LLM approach for a new feature?', a: '<p>Define success with an eval set, start with prompting on a strong model, add RAG or tools if knowledge or live data is missing, then consider fine-tuning or smaller models for cost and consistency — each step justified by eval results, latency and cost.</p>' },
  ],
  pitch: `I climb a ladder and measure every rung against the same eval set. First prompting, which fixes instructions. Then RAG for private or changing knowledge, or a tool call for live data like order status. Fine-tuning comes last, for behaviour like style, strict formats or a narrow high-volume task, or to distil into a cheaper model. Facts don't belong in weights, because they can't be cited and go stale. I ship the cheapest option that passes the evals.`,
  related: ['prompting', 'rag', 'evals', 'apis'],
  connects: [
    { s: 'prompting', dir: 'in', how: 'Rung 1', why: 'Cheapest, fastest.' },
    { s: 'rag', dir: 'out', how: 'Rung 2 for knowledge', why: 'Fresh, citable facts.' },
    { s: 'apis', dir: 'out', how: 'Tools for live data', why: 'Don\'t index what you can query.' },
    { s: 'evals', dir: 'in', how: 'Decide by measurement', why: 'Objective comparison.' },
    { s: 'aws/bedrock', dir: 'out', how: 'Knowledge Bases, customisation', why: 'Managed options for both.' },
  ],
};
