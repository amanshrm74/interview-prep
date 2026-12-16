export default {
  title: 'Mentoring & influence',
  brain: `Senior engineers lead <b>without the title</b>. You raise the level of the people and code around you: you mentor someone until they're independent, you set a standard others adopt (reviews, testing, on-call runbooks), and you change a decision through influence, not authority. The proof is what happens <b>when you're not in the room</b>.`,
  resume: `Possible sources: [onboarding/mentoring a junior engineer at EPAM or Algoworks], [introducing consistent Express error-handling middleware and review checklists at Sapient], [writing runbooks and dashboards for on-call], [the Lambda + SQS pattern becoming the team's template]. Use what really happened.`,
  limits: [
    ['Questions it answers', 'Mentored someone · led without authority · improved team practices · drove adoption'],
    ['Evidence', 'What the other person/team could do afterwards without you'],
  ],
  concepts: [
    { h: 'Mentoring', html: '<p>Understand their goal, give them real ownership with a safety net, pair early and step back gradually, give specific feedback, and celebrate their win, not yours.</p>' },
    { h: 'Influence', html: '<p>Start with the problem people feel, propose a small low-risk change, show results, document it, and make the good path the easy path (templates, linters, CI checks).</p>' },
  ],
  use: ['"Tell me about mentoring someone"', '"How do you influence without authority?"', '"How did you improve your team\'s practices?"'],
  avoid: ['Taking credit for the mentee\'s success', 'Mandating changes without buy-in', 'Vague "I help everyone" answers'],
  failures: [{ w: 'Sounds like micromanagement', why: 'You fixed their work instead of teaching.', fix: 'Show how you gradually handed over ownership.' }],
  qa: [
    { q: 'Tell me about mentoring someone. (draft template)', a: '<p><b>S</b>: A [junior engineer] joined [team] and had never worked with [AWS event-driven systems]. <b>T</b>: I offered to help them become independent on [our SQS consumers]. <b>A</b>: We agreed a goal, I gave them a real ticket with a clear scope, paired on the first design, then moved to reviewing their PRs with specific feedback (idempotency, DLQs, logging). I had them write the runbook and present it to the team. <b>R</b>: Within [N weeks] they owned [the consumer] and handled an on-call issue on it alone. <b>L</b>: Ownership plus a safety net teaches faster than explanations.</p>' },
  ],
  pitch: `I lead by raising the level of the people and systems around me. When mentoring, I agree a goal, give real ownership with a safety net, pair early, then step back into reviews with specific feedback, and let them present the result. For team practices I start with a pain people feel, pilot a small change, show the result, and bake it into templates and CI so the good path is the easy one.`,
  related: ['star', 'conflict', 'devops/git'],
};
