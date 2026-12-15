export default {
  title: 'Evaluation',
  brain: `Evals are the <b>unit tests of AI features</b>, except the answers aren't exactly the same each time, so you <b>grade</b> instead of comparing strings. You keep an <b>exam paper</b> of realistic questions with model answers (a golden set). Each time you change the prompt, the model or the retrieval, you <b>sit the exam again</b> and compare scores. Some questions are marked by code (exact field match, valid JSON). Some are marked by a <b>strict examiner model</b> with a rubric (LLM-as-judge). Real users' complaints become <b>new questions</b>.`,
  resume: `Measuring field-level accuracy against labelled loan documents is how you proved the ~40% review reduction. Interviewers increasingly ask "how do you know your AI feature works?", "how do you test LLM outputs?" and "what's LLM-as-a-judge, and can you trust it?"`,
  scene: {
    nodes: [
      { id: 'chg', icon: 'r-documents', label: 'Prompt / model change', pos: [-6.2, 0], mpos: [0, -8.8] },
      { id: 'set', text: 'Golden set\n300 labelled cases\n+ hard & adversarial', tone: 'amber', w: 2, pos: [-2.8, 0], size: 1.05, mpos: [0, -5.2] },
      { id: 'run', icon: 'bedrock', label: 'Run system on every case', pos: [0.6, 0], mpos: [0, -2.4] },
      { id: 'code', text: 'code graders\nexact match · schema · F1', tone: 'blue', w: 2, pos: [3.6, -2.2], size: 0.95, mpos: [-1.9, 0.6] },
      { id: 'judge', text: 'LLM judge + rubric\nfaithful? helpful?', tone: 'purple', w: 2, pos: [3.6, 2.2], size: 0.95, mpos: [1.9, 0.6] },
      { id: 'gate', text: 'CI gate\nvs baseline', tone: 'green', w: 1.4, pos: [6.4, 0], size: 1, mpos: [0, 3.4] },
    ],
    links: [['chg', 'set'], ['set', 'run'], ['run', 'code'], ['run', 'judge'], ['code', 'gate'], ['judge', 'gate']],
    scenarios: [
      {
        name: 'Eval gate',
        steps: [
          { text: 'A pull request changes the extraction prompt. CI loads the <b>golden set</b>: real documents with verified fields, including edge cases and past failures.', flows: [{ from: 'chg', to: 'set' }] },
          { text: 'The system runs on every case (in parallel, cached where possible).', flows: [{ from: 'set', to: 'run', kind: 'data', count: 4, gap: 0.15 }] },
          { text: '<b>Code graders</b> score what\'s objectively checkable: field match, valid schema, precision/recall. An <b>LLM judge</b> with a rubric scores open-ended qualities like faithfulness to sources.', flows: [{ from: 'run', to: 'code', kind: 'data' }, { from: 'run', to: 'judge', kind: 'data' }] },
          { text: 'Compare to baseline: amount F1 98.1 → 98.4 ✓, date F1 97.0 → 93.2 ✗. The <b>gate fails</b>; the regression is caught before production.', flows: [{ from: 'code', to: 'gate', kind: 'fail', label: 'date −3.8' }, { from: 'judge', to: 'gate', kind: 'res' }], badges: { gate: '!blocked' } },
        ],
      },
      {
        name: 'Production loop',
        steps: [
          { text: 'In production, sample traffic is scored online (judge + heuristics) and user feedback (thumbs, reviewer corrections) is collected.', flows: [{ from: 'run', to: 'judge', kind: 'log', count: 3, gap: 0.3 }] },
          { text: 'Failures are triaged and added to the golden set — the exam gets harder over time and the same bug can\'t return.', flows: [{ from: 'judge', to: 'set', kind: 'data', label: 'new cases', bend: 1.4 }] },
        ],
      },
    ],
  },
  limits: [
    ['Golden set', 'Start with 50–100 real cases; grow to hundreds; version it like code'],
    ['Code graders', 'Exact/fuzzy match, JSON validity, field precision/recall, tool-call correctness'],
    ['LLM-as-judge', 'Rubric-based grading; calibrate against human labels; watch position/verbosity bias'],
    ['RAG metrics', 'Retrieval recall@k, context precision, faithfulness/groundedness, answer relevance'],
    ['Tooling', 'Bedrock evaluations, AgentCore Evaluations, open-source (promptfoo, Ragas, DeepEval), LangSmith/Langfuse'],
  ],
  concepts: [
    { h: 'Why evals', html: '<p>LLM features are non-deterministic and sensitive to prompt/model changes; without measurement, "it seems better" decisions cause silent regressions.</p>' },
    { h: 'Building the dataset', html: '<p>Real inputs (anonymised), labelled by experts, covering common cases, edge cases, adversarial inputs and past incidents. Keep a held-out set to avoid overfitting prompts.</p>' },
    { h: 'Graders', html: '<p>Prefer deterministic checks; use LLM judges for subjective qualities with clear rubrics and few-shot graded examples; spot-check judges against humans.</p>' },
    { h: 'Offline vs online', html: '<p>Offline: CI gate on golden sets before release. Online: sampled scoring, user feedback, A/B tests and business metrics (resolution rate, review rate).</p>' },
    { h: 'Agents', html: '<p>Evaluate task success, correct tool calls and arguments, steps and cost per task, safety violations — using scenario suites and simulated users.</p>' },
  ],
  use: [
    'Before choosing a model, prompt or architecture',
    'As a CI gate on every prompt/model/retrieval change',
    'Continuously on sampled production traffic',
  ],
  avoid: [
    'Vibe checks on five examples',
    'Uncalibrated LLM judges as the only signal',
    'Evaluating on the same examples used in the prompt',
  ],
  failures: [
    { w: 'Quality drops after model upgrade', why: 'No regression suite.', fix: 'Golden-set gate in CI.' },
    { w: 'Judge says great, users say bad', why: 'Judge not calibrated; wrong rubric.', fix: 'Compare to human labels; refine rubric; add business metrics.' },
    { w: 'Overfitted prompt', why: 'Tuned on the eval cases themselves.', fix: 'Held-out test set.' },
    { w: 'Same bug returns', why: 'Incidents not captured.', fix: 'Every failure becomes a test case.' },
  ],
  qa: [
    { q: 'How do you evaluate an LLM feature?', a: '<p>Define success metrics, build a labelled golden set from real data including edge and adversarial cases, score with deterministic graders where possible and calibrated LLM judges for subjective qualities, gate changes in CI against a baseline, and monitor online with sampled scoring, user feedback and business KPIs — feeding failures back into the set.</p>' },
    { q: 'What is LLM-as-a-judge and can you trust it?', a: '<p>Using a model with a rubric to grade outputs (e.g. faithfulness, helpfulness). It scales well but has biases (position, verbosity, self-preference), so give clear rubrics and examples, use pairwise or binary judgments, and validate agreement with human labels regularly.</p>' },
    { q: 'How do you evaluate a RAG system?', a: '<p>Separately: retrieval (did the right chunks come back — recall@k, MRR, context precision) and generation (faithfulness to retrieved context, answer relevance, citation correctness), on a question set with known supporting documents.</p>' },
  ],
  pitch: `I treat evals as the unit tests of AI features. There's a versioned golden set of real cases with labelled answers, including edge cases, adversarial inputs and past failures. Objective qualities get code graders, like field-level precision and recall for the loan pipeline. Subjective ones like faithfulness get an LLM judge with a rubric, calibrated against human labels. Every prompt, model or retrieval change runs in CI against the baseline and can be blocked. In production I sample-score traffic, collect reviewer corrections, and turn every failure into a new test case.`,
  related: ['prompting', 'rag', 'llmops', 'agents'],
  connects: [
    { s: 'prompting', dir: 'in', how: 'Prompt changes gated by evals', why: 'No silent regressions.' },
    { s: 'rag', dir: 'in', how: 'Retrieval + faithfulness metrics', why: 'Diagnose which half fails.' },
    { s: 'docs', dir: 'in', how: 'Reviewer corrections → labels', why: 'Ground truth from operations.' },
    { s: 'aws/bedrock', dir: 'out', how: 'Model & KB evaluation jobs, AgentCore Evaluations', why: 'Managed eval runs.' },
    { s: 'node/errors', dir: 'out', how: 'CI pipeline gates like tests', why: 'Quality checks before deploy.' },
  ],
  viz: [
    { nodes: [['u', null, 'unit test:\nassert equals', 0, 0.8, { tone: 'grey' }], ['e', null, 'eval:\ngrade & compare', 3.2, 0.8, { tone: 'green' }]] },
    { nodes: [['c', null, 'common', 0, 0, { tone: 'blue' }], ['e', null, 'edge', 1.8, 0, { tone: 'amber' }], ['a', null, 'adversarial', 3.6, 0, { tone: 'red' }], ['p', null, 'past incidents', 1.8, 1.5, { tone: 'purple' }]] },
    { nodes: [['o', null, 'output', 0, 0.8, { tone: 'grey' }], ['c', null, 'code: exact / schema', 3, 0, { tone: 'blue' }], ['j', null, 'judge: rubric', 3, 1.6, { tone: 'purple' }]], edges: [['o', 'c', 'data'], ['o', 'j', 'data']] },
    { nodes: [['off', null, 'offline: CI gate', 0, 0.8, { tone: 'green' }], ['on', null, 'online: sampling,\nfeedback, A/B', 3.2, 0.8, { tone: 'amber' }]], edges: [['on', 'off', 'data', 'new cases', { curve: 0.4 }]] },
    { nodes: [['t', null, 'task success', 0, 0, { tone: 'green' }], ['c', null, 'tool-call accuracy', 2.8, 0, { tone: 'blue' }], ['s', null, 'steps & cost', 0, 1.5, { tone: 'amber' }], ['v', null, 'safety violations', 2.8, 1.5, { tone: 'red' }]] },
  ],
};
