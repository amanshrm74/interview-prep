export default {
  title: 'STAR method & story bank',
  brain: `A behavioral answer is a <b>short film with four scenes</b>: where we were (<b>Situation</b>), what I had to achieve (<b>Task</b>), what <i>I</i> did (<b>Action</b>, the longest scene), and how it ended in numbers (<b>Result</b>), plus a closing line on what you'd do again or differently (<b>Learning</b>). You don't need fifty films. You need <b>six good ones</b> you can re-cut for any question: impact, failure, conflict, ambiguity, mentoring, learning something fast.`,
  resume: `Your strongest raw material: the Lambda + SQS migration (Algoworks, 10K+ messages/day, phased cutover), the AI loan-document pipeline (~40% less manual review), the idempotent GDPR deletion pipeline (EPAM, 1M+ requests), the Redis rate limiter, the Socket.io + Redis notification engine, and on-call with DataDog/Splunk/PagerDuty. These lessons draft stories from them; replace anything in [brackets] with what really happened.`,
  limits: [
    ['Answer length', '~2 minutes spoken (S+T ≈ 20%, A ≈ 60%, R+L ≈ 20%)'],
    ['Story bank size', '6–8 stories, each mapped to several question types'],
    ['Numbers per story', 'At least one metric: %, time, volume, users, cost, incidents'],
    ['Pronoun check', '"I" for your actions; "we" only for team context'],
  ],
  concepts: [
    { h: 'Situation & Task (short)', html: '<p>One or two sentences of context: company, system, problem, stakes. Then your specific goal or responsibility. Interviewers lose interest if this takes a minute.</p>' },
    { h: 'Action (the core)', html: '<p>3–4 concrete steps <b>you</b> took, with the reasoning and trade-offs: what options you considered, why you chose one, how you brought others along, what you did when something went wrong.</p>' },
    { h: 'Result & Learning', html: '<p>Measurable outcome (before → after), business impact, and one learning that shows growth. Honest partial results are fine if the learning is strong.</p>' },
    { h: 'Story bank', html: '<p>Map each story to the questions it can answer. One migration story covers: biggest impact, technical challenge, ambiguity, risk management and influence.</p>' },
  ],
  use: ['Any "tell me about a time…" question', 'Hiring-manager and bar-raiser rounds', 'Leadership-principle interviews (Amazon style)'],
  avoid: ['Hypotheticals ("I would…") when asked for a real example', '"We did" for everything', 'Stories with no result or no numbers', 'Blaming others'],
  failures: [
    { w: 'Rambling 6-minute answer', why: 'Too much situation, no structure.', fix: 'Script the first sentence of each part; rehearse to 2 minutes.' },
    { w: 'Interviewer asks "but what did YOU do?"', why: 'Team-level narration.', fix: 'Name your decisions and actions explicitly.' },
    { w: 'Same story for every question sounds rehearsed', why: 'No re-cutting.', fix: 'Emphasise the part of the story that matches the question (conflict vs impact).' },
  ],
  qa: [
    { q: 'How do you prepare behavioral answers?', a: '<p>I keep a bank of 6–8 real stories written in STAR with numbers, map each to the common question types, and practise re-cutting them to two minutes depending on what\'s asked: the same migration story can lead with impact, with risk management, or with how I convinced the team.</p>' },
  ],
  pitch: `I answer behavioral questions with STAR plus a learning: a short situation and task, most of the time on my own actions and reasoning, then a measurable result and what I'd repeat or change. I keep a bank of six to eight real stories, such as the Lambda and SQS migration, the AI document pipeline, the GDPR deletion pipeline and an on-call incident, and re-cut each one for impact, conflict, failure or ambiguity questions.`,
  related: ['intro', 'impact', 'failure'],
};
