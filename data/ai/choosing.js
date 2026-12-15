export default {
  title: 'Prompt vs RAG vs fine-tune',
  brain: `You hire a smart generalist. There are three ways to make them useful.<br><b>Prompting</b> is a good briefing note. It's cheap and instant, and it fixes "how to do the task".<br><b>RAG</b> is giving them access to the <b>company library</b> to look things up. It fixes "what they need to <b>know</b>" and stays fresh as documents change.<br><b>Fine-tuning</b> is a training course that changes <b>habits</b>: style, format and narrow skills. It's slower and costly, and it doesn't reliably teach new facts.<br>Start with the briefing, add the library, and send them to training last.`,
  resume: `For the loan pipeline you could choose between better prompts, retrieval of lender-specific rules, or fine-tuning on labelled documents. Interviewers love "when would you fine-tune instead of using RAG?" Answer with an escalation ladder and an eval set to prove each step.`,
  scene: {
    nodes: [
      { id: 'need', text: 'Requirement:\nanswer support questions\nfrom 2,000 policy pages', tone: 'grey', w: 2.3, pos: [-5.4, 0], size: 1.05, mpos: [0, -7.6] },
      { id: 'p', text: '1. Prompt\n+ few-shot', tone: 'blue', w: 1.5, pos: [-1.6, -2.4], size: 1, mpos: [-2, -4.4] },
      { id: 'r', text: '2. RAG\nretrieve policies', tone: 'green', w: 1.6, pos: [-1.6, 0.2], size: 1, mpos: [0, -2.2] },
      { id: 'f', text: '3. Fine-tune\nstyle / narrow skill', tone: 'purple', w: 1.8, pos: [-1.6, 2.8], size: 1, mpos: [2, 0] },
      { id: 'eval', text: 'Eval set\n200 real questions', tone: 'amber', w: 1.7, pos: [2.4, 0.2], size: 1, mpos: [0, 2.8] },
      { id: 'ship', icon: 'r-users', label: 'Ship the cheapest passing option', pos: [5.6, 0.2], mpos: [0, 5.4] },
    ],
    links: [['need', 'p'], ['need', 'r'], ['need', 'f'], ['p', 'eval'], ['r', 'eval'], ['f', 'eval'], ['eval', 'ship']],
    scenarios: [
      {
        name: 'Escalation ladder',
        steps: [
          { text: 'Build an <b>eval set</b> first: real questions with expected answers. Without it, every option is opinion.', focus: ['eval'] },
          { text: '<b>Prompt only</b>: the model doesn\'t know your policies → 41% correct. Knowledge is the gap, not instructions.', flows: [{ from: 'p', to: 'eval', kind: 'fail', label: '41%' }] },
          { text: '<b>RAG</b>: retrieve the relevant policy sections into context → 89% correct, with citations, and updates are instant when policies change.', flows: [{ from: 'r', to: 'eval', kind: 'res', label: '89%' }] },
          { text: 'Remaining errors are tone and format. A small <b>fine-tune</b> (or a smaller fine-tuned model) fixes style and cuts cost per call — only now worth it.', flows: [{ from: 'f', to: 'eval', kind: 'res', label: '93%, cheaper' }, { from: 'eval', to: 'ship', kind: 'res', at: 0.9 }] },
        ],
      },
      {
        name: 'Wrong tool for the job',
        steps: [
          { text: 'A team fine-tunes a model on last quarter\'s refund policies so it "knows" them.', flows: [{ from: 'need', to: 'f', kind: 'fail', label: 'teach facts' }] },
          { text: 'Policies change next month; the model confidently answers with the old window and can\'t cite where it came from.', flows: [{ from: 'f', to: 'eval', kind: 'fail', label: 'stale, uncited' }], badges: { f: '!outdated' } },
          { text: 'Move the facts to RAG (update the document, re-index) and keep fine-tuning only for tone/format if still needed.', flows: [{ from: 'r', to: 'eval', kind: 'res', label: 'fresh + cited' }] },
        ],
      },
    ],
  },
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
  viz: [
    { nodes: [['i', null, 'instructions gap', 0, 0, { tone: 'blue' }], ['k', null, 'knowledge gap', 0, 1, { tone: 'green' }], ['b', null, 'behaviour gap', 0, 2, { tone: 'purple' }], ['pi', null, 'prompt', 3, 0, { tone: 'blue' }], ['ki', null, 'RAG / tools', 3, 1, { tone: 'green' }], ['bi', null, 'fine-tune', 3, 2, { tone: 'purple' }]], edges: [['i', 'pi', 'res'], ['k', 'ki', 'res'], ['b', 'bi', 'res']] },
    { nodes: [['w', null, 'facts in weights\nfuzzy · stale', 0, 0.8, { tone: 'red' }], ['d', null, 'facts in documents\ncited · updatable', 3.4, 0.8, { tone: 'green' }]] },
    { nodes: [['q', null, '"status of order 42?"', 0, 0.8, { tone: 'grey' }], ['t', null, 'tool → live DB', 3.2, 0.8, { tone: 'blue' }]], edges: [['q', 't', 'req']] },
    { nodes: [['a', null, 'prompt 41%', 0, 0.8, { tone: 'red' }], ['b', null, 'RAG 89%', 2.2, 0.8, { tone: 'green' }], ['c', null, '+tune 93%', 4.4, 0.8, { tone: 'purple' }]], edges: [['a', 'b', 'res'], ['b', 'c', 'res']], seq: true },
    { nodes: [['p', null, 'prompt', 0, 0.8, { tone: 'blue' }], ['r', null, 'RAG', 1.8, 0.8, { tone: 'green' }], ['t', null, 'tools', 3.6, 0.8, { tone: 'amber' }], ['s', null, 'small tuned model', 5.6, 0.8, { tone: 'purple' }]] },
  ],
};
